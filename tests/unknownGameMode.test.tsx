import { renderToStaticMarkup } from "react-dom/server";
import type { TableCellProps } from "react-virtualized";
import { describe, expect, test, vi } from "vitest";
import { COLUMN_GAMEMODE } from "../src/components/gameRecords/columns";
import { DataAdapter, useDataAdapter, type IDataAdapter } from "../src/components/gameRecords/dataAdapterProvider";
import PlayerDetails from "../src/components/playerDetails/playerDetails";
import RecentRankChart from "../src/components/playerDetails/charts/recentRank";
import { SameMatchRateTable } from "../src/components/playerDetails/sameMatchRate";
import DeltaRanking from "../src/components/ranking/deltaRanking";
import FanStatsView from "../src/components/statistics/fanStats";
import { apiGet } from "../src/data/source/api";
import { getDeltaRanking, getFanStats } from "../src/data/source/misc";
import { ListingDataLoader, PlayerDataLoader } from "../src/data/source/records/loader";
import { DataProvider } from "../src/data/source/records/provider";
import { GameMode, RankingTimeSpan, type PlayerMetadata } from "../src/data/types";
import { useAsyncFactory } from "../src/utils/async";

vi.mock("../src/i18n", () => {
  const t = (key: string) => key;
  return { default: { t, getFixedT: () => t } };
});
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }), Trans: () => null }));
vi.mock("../src/utils/conf", () => ({ default: { availableModes: [16, 12], table: { showGameMode: true } } }));
vi.mock("../src/data/source/api", () => ({ apiGet: vi.fn() }));
vi.mock("../src/utils/async", () => ({ useAsyncFactory: vi.fn() }));
vi.mock(import("../src/components/gameRecords/dataAdapterProvider"), async (importOriginal) => ({
  ...(await importOriginal()),
  useDataAdapter: vi.fn(),
}));
vi.mock("../src/components/gameRecords/model", () => ({
  useModel: () => [{ type: "player", playerId: "1", selectedModes: [] }, vi.fn()],
}));
vi.mock("../src/components/playerDetails/dateRangeSetting", () => ({ default: () => null }));
vi.mock("../src/components/playerDetails/extraSettings", () => ({ default: () => null }));
vi.mock("../src/components/playerDetails/star/starButton", () => ({ default: () => null }));

function game(modeId: number) {
  return {
    uuid: String(modeId),
    modeId,
    startTime: 1700000000,
    endTime: 1700001000,
    players: [1, 2, 3, 4].map((accountId) => ({
      accountId,
      nickname: `Player ${accountId}`,
      level: 10501,
      score: (5 - accountId) * 10000,
    })),
  };
}

function respond(value: Record<string, unknown> | unknown[]) {
  vi.mocked(apiGet<typeof value>).mockResolvedValueOnce(value);
}

function testModeResponses(modes: number[]) {
  const games = modes.map(game);
  async function loadPlayerGames(): Promise<IDataAdapter> {
    respond(games);
    const loader = new PlayerDataLoader("1", undefined, undefined, knownModes);
    const records = await loader.getNextChunk();
    expect(records.map((record) => record.modeId)).toEqual(knownModes);
    return {
      getCount: () => records.length,
      getUnfilteredCount: () => records.length,
      hasCount: () => true,
      getMetadata: () => null,
      getItem: (i) => records[i],
      isItemLoaded: (i) => i < records.length,
    };
  }

  test("/ranking/delta renders known mode filters alongside the aggregate ranking", async () => {
    const rows = { top: [], bottom: [], num_games: [] };
    respond(Object.fromEntries([0, ...modes].map((id) => [id, rows])));
    const data = await getDeltaRanking(RankingTimeSpan.FourWeeks);
    expect(data).toEqual({ 0: rows, 12: rows, 16: rows });
    vi.mocked(useAsyncFactory).mockReturnValueOnce(data);
    expect(renderToStaticMarkup(<DeltaRanking />)).toContain("王座");
  });

  test("/statistics/fan-stats renders known mode statistics", async () => {
    const stats = { count: 1, entries: [{ label: "立直", count: 1 }] };
    respond(Object.fromEntries(modes.map((id) => [id, stats])));
    const data = await getFanStats();
    expect(data).toEqual({ 12: stats, 16: stats });
    vi.mocked(useAsyncFactory).mockReturnValueOnce(data);
    expect(renderToStaticMarkup(<FanStatsView />)).toContain("王座");
  });

  test("/player/:id renders the selector from played_modes", async () => {
    respond({ id: 1, count: games.length, played_modes: modes.map(String) });
    const provider = DataProvider.createPlayer("1", null, null, null, []);
    await provider.getCount();
    const adapter = new DataAdapter(provider);
    expect(adapter.getMetadata<PlayerMetadata>()).toMatchObject({
      played_modes: knownModes,
      cross_stats: { played_modes: knownModes },
    });
    vi.mocked(useDataAdapter).mockReturnValueOnce(adapter);
    expect(renderToStaticMarkup(<PlayerDetails />)).toContain("王座");
  });

  test("listing and player tables render the game mode column", async () => {
    respond(games);
    const records = await new ListingDataLoader("2023-11-14", GameMode.王座).getNextChunk();
    const column = COLUMN_GAMEMODE();
    if (!column) throw new Error("Missing game mode column");
    const labels = records.map((rowData) =>
      column.props.cellRenderer!({ rowData, cellData: rowData.modeId } as TableCellProps),
    );
    expect(labels).toEqual(["王座", "玉"]);
  });

  test("/player/:id renders recent ranks when records lack grading scores", async () => {
    const adapter = await loadPlayerGames();
    expect(() => renderToStaticMarkup(<RecentRankChart dataAdapter={adapter} playerId={1} />)).not.toThrow();
  });

  test("/player/:id/same-match renders opponents", async () => {
    vi.mocked(useDataAdapter).mockReturnValueOnce(await loadPlayerGames());
    expect(renderToStaticMarkup(<SameMatchRateTable currentAccountId={1} />)).toContain("Player 2");
  });
}

const knownModes = [GameMode.王座, GameMode.玉];
describe("known game modes only", () => testModeResponses(knownModes));
describe("server adds an unknown game mode", () => testModeResponses([...knownModes, 99999]));

test("/ranking/delta can render an empty response after filtering", async () => {
  respond({ 99999: { top: [], bottom: [], num_games: [] } });
  const data = await getDeltaRanking(RankingTimeSpan.FourWeeks);
  expect(data).toEqual({});
  vi.mocked(useAsyncFactory).mockReturnValueOnce(data);
  expect(renderToStaticMarkup(<DeltaRanking />)).toContain("苦主榜");
});
