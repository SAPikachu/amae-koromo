import dayjs from "dayjs";
import { beforeEach, expect, test, vi } from "vitest";
import { apiCacheablePost, apiGet } from "../src/data/source/api";
import {
  getCareerRanking,
  getGlobalHistogram,
  getGlobalStatistics,
  getGlobalStatisticsSnapshot,
  getGlobalStatisticsYear,
  getRankRateBySeat,
} from "../src/data/source/misc";
import {
  FilteredPlayerDataLoader,
  FixedNumberPlayerDataLoader,
  ListingDataLoader,
  PlayerDataLoader,
  RecentHighlightDataLoader,
} from "../src/data/source/records/loader";
import { CareerRankingType, GameMode } from "../src/data/types";

vi.mock("../src/i18n", () => ({ default: { t: vi.fn(), getFixedT: vi.fn() } }));
vi.mock("../src/utils/conf", () => ({ default: { availableModes: [16, 12] } }));
vi.mock("../src/data/source/api", () => ({ apiGet: vi.fn(), apiCacheablePost: vi.fn() }));

type ResponseData = Record<string, unknown> | unknown[];
const get = vi.mocked(apiGet<ResponseData>);
const post = vi.mocked(apiCacheablePost<ResponseData>);
beforeEach(() => vi.resetAllMocks());

const modes = [GameMode.王座, GameMode.玉];
const stats = { count: 2, rank_rates: [], played_modes: ["12", 99999, 16, "99999", "16x", 0] };

test("player metadata validates both the selected and cross-mode responses without changing cached data", async () => {
  get
    .mockResolvedValueOnce({ ...stats, played_modes: ["16", 99999] })
    .mockResolvedValueOnce({ count: 2 })
    .mockResolvedValueOnce(Object.freeze(stats));
  const loader = new PlayerDataLoader("1", undefined, undefined, [GameMode.王座]);
  const metadata = await loader.getMetadata();
  expect(metadata.played_modes).toEqual([16]);
  expect(metadata.cross_stats?.played_modes).toEqual(modes);
  expect(stats.played_modes).toEqual(["12", 99999, 16, "99999", "16x", 0]);
});

test("filtered player stats exclude unknown records from the query and validate returned modes", async () => {
  const games = [
    { modeId: 16, uuid: "known", startTime: 10, endTime: 11, players: [] },
    { modeId: 99999, uuid: "new", startTime: 20, endTime: 21, players: [] },
  ];
  post.mockResolvedValueOnce(stats).mockResolvedValueOnce({ count: 2 });
  const loader = new FilteredPlayerDataLoader("1", async () => games, [...modes]);
  expect(await loader.getMetadata()).toMatchObject({ played_modes: modes, cross_stats: { played_modes: modes } });
  expect(post).toHaveBeenCalledWith("player_stats/1", { keys: [10], modes });
  expect(await loader.getNextChunk()).toEqual([games[0]]);
});

test("career rankings validate played modes without dropping players", async () => {
  get.mockResolvedValueOnce([{ ...stats, id: 1, cross_stats: { played_modes: [99999] } }]);
  expect(await getCareerRanking(CareerRankingType.Rank1)).toMatchObject([
    { id: 1, played_modes: modes, cross_stats: { played_modes: [] } },
  ]);
});

test("global statistics keep complete mode combinations and their last-modified timestamp", async () => {
  const lastModified = dayjs("2024-01-01");
  const data = Object.defineProperty(
    { 0: {}, 16: {}, 99999: {}, "12.16": {}, "12.99999": {}, "16x": {} },
    "_lastModified",
    { value: lastModified },
  );
  get.mockResolvedValue(data);
  for (const load of [
    getGlobalStatistics,
    getGlobalStatisticsYear,
    (ids: GameMode[]) => getGlobalStatisticsSnapshot(lastModified, ids),
  ]) {
    const result = await load(modes);
    expect(Object.keys(result)).toEqual(["0", "16", "12.16"]);
    expect(result._lastModified).toBe(lastModified);
  }
});

test("histograms only keep supported top-level modes", async () => {
  const group = { 0: {}, 10501: {} };
  get.mockResolvedValueOnce({ 24: group, 99999: group, "12.16": group, "16x": group });
  expect(await getGlobalHistogram()).toEqual({ 24: group });
});

test("seat statistics ignore unknown modes before calculating seat counts and preserve contest totals", async () => {
  get.mockResolvedValueOnce([
    [[99999, 4, 3], 100],
    [[0, 1, 0], 100],
    [[null, 1, 0], 2],
    [[null, 1, 1], 6],
    [[null, 3, 2], 8],
  ]);
  const rates = await getRankRateBySeat();
  expect(Object.keys(rates)).toEqual(["0"]);
  expect(rates[0]?.numGames).toBe(8);
  expect(rates[0]?.[1]).toEqual([0.25, 0.75, 0]);
});

const date = dayjs("2024-01-01");
const start = date.unix();

test.each(["listing", "player"])(
  "%s pagination advances past unknown pages and trailing unknown games",
  async (view) => {
    const loader =
      view === "listing"
        ? new ListingDataLoader(date, GameMode.玉)
        : new PlayerDataLoader("1", date, date.add(1, "day"), modes);
    get
      .mockResolvedValueOnce([{ startTime: start + 300, modeId: 99999 }])
      .mockResolvedValueOnce([
        { startTime: start + 250, modeId: "12" },
        { startTime: start + 200, modeId: "99999" },
      ])
      .mockResolvedValueOnce([{ startTime: start + 100, modeId: 16 }]);
    expect(await loader.getNextChunk()).toEqual([{ startTime: start + 250, modeId: 12 }]);
    expect(await loader.getNextChunk()).toEqual([{ startTime: start + 100, modeId: 16 }]);
    expect(get.mock.calls[1][0]).toContain(`/${(start + 300) * 1000 - 1}/`);
    expect(get.mock.calls[2][0]).toContain(`/${(start + 200) * 1000 - 1}/`);
  },
);

test("fixed-size player history counts supported records towards the limit", async () => {
  get
    .mockResolvedValueOnce({ cursor: 0 })
    .mockResolvedValueOnce([
      { startTime: start + 300, modeId: 16 },
      { startTime: start + 200, modeId: 99999 },
    ])
    .mockResolvedValueOnce([{ startTime: start + 100, modeId: 12 }])
    .mockResolvedValueOnce(stats)
    .mockResolvedValueOnce({ count: 2 });
  const loader = new FixedNumberPlayerDataLoader("1", 2, modes);
  expect((await loader.getMetadata()).played_modes).toEqual(modes);
  expect((await loader.getNextChunk()).map((record) => record.modeId)).toEqual(modes);
});

test.each([true, false])("highlights filter records after resolving game IDs (inline: %s)", async (inline) => {
  const games = [
    { _id: "a", uuid: "a", modeId: 99999, startTime: 4 },
    { _id: "b", uuid: "b", modeId: 16, startTime: 1 },
    { _id: "c", uuid: "c", modeId: null, startTime: 2 },
    { _id: "d", uuid: "d", modeId: 0, startTime: 3 },
  ];
  if (!inline) get.mockResolvedValueOnce(games.map(({ _id }) => ({ _id })));
  get.mockResolvedValueOnce(games);
  const loader = new RecentHighlightDataLoader(undefined);
  expect(await loader.getMetadata()).toEqual({ count: 3 });
  expect((await loader.getNextChunk()).map((record) => record.uuid)).toEqual(["d", "c", "b"]);
});
