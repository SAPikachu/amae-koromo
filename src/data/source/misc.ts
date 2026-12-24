import dayjs from "dayjs";

import { apiGet } from "./api";
import { isGameMode, parseModeId, type GameMode, type ModeMap } from "../types/gameMode";
import type { PlayerMetadataLite, PlayerExtendedStats, RankRates } from "../types/metadata";
import type { CareerRankingItem, CareerRankingType, DeltaRankingResponse, RankingTimeSpan } from "../types/ranking";
import type { GlobalStatistics, FanStats, GlobalHistogram, LevelStatistics, RankRateBySeat } from "../types/statistics";
import { normalizePlayerMetadata, type RawPlayerMetadata } from "./playerMetadata";

export type PlayerSearchResult = Pick<PlayerMetadataLite, "id" | "nickname" | "level"> & {
  latest_timestamp: number;
};
export async function searchPlayer(prefix: string, limit = 20): Promise<PlayerSearchResult[]> {
  prefix = prefix.trim();
  if (!prefix) {
    return [];
  }
  const result = await apiGet<PlayerSearchResult[]>(
    `search_player/${encodeURIComponent(prefix)}?limit=${limit}&tag=all`
  );
  return result || [];
}

export async function getExtendedStats(
  playerId: number,
  startDate?: dayjs.ConfigType,
  endDate?: dayjs.ConfigType,
  mode = ""
): Promise<PlayerExtendedStats> {
  let datePath = "";
  if (startDate) {
    datePath += `/${dayjs(startDate).valueOf()}`;
    if (endDate) {
      datePath += `/${dayjs(endDate).valueOf()}`;
    }
  }
  return await apiGet<PlayerExtendedStats>(`player_extended_stats/${playerId}${datePath}?mode=${mode}`);
}

async function loadModeMap<T>(path: string): Promise<ModeMap<T>> {
  const data = await apiGet<Record<string, T>>(path);
  const result: ModeMap<T> = {};
  for (const key of Object.keys(data)) {
    const mode = parseModeId(key);
    if (mode !== undefined) result[mode] = data[key];
  }
  return result;
}

export async function getDeltaRanking(timespan: RankingTimeSpan): Promise<DeltaRankingResponse> {
  return loadModeMap(`player_delta_ranking/${timespan}`);
}

export async function getCareerRanking(
  type: CareerRankingType,
  modeId?: string,
  minGames?: number
): Promise<CareerRankingItem[]> {
  minGames = minGames || 300;
  const suffix = minGames === 300 ? "" : `_${minGames}`;
  const rows = await apiGet<RawPlayerMetadata<CareerRankingItem>[]>(
    `career_ranking/${type + suffix}?mode=${modeId || ""}`
  );
  return rows.map(normalizePlayerMetadata);
}

async function loadGlobalStatistics(path: string): Promise<GlobalStatistics> {
  const data = await apiGet<GlobalStatistics>(path);
  // A combined bucket cannot be attributed to just its supported modes.
  const result: GlobalStatistics = {};
  for (const key of Object.keys(data)) {
    if (key === "0" || key.split(".").every((part) => isGameMode(parseModeId(part)))) {
      result[key] = data[key];
    }
  }
  if (data._lastModified) Object.defineProperty(result, "_lastModified", { value: data._lastModified });
  return result;
}

export async function getGlobalStatistics(modes: GameMode[]): Promise<GlobalStatistics> {
  return loadGlobalStatistics(`global_statistics_2?mode=${modes.join(".")}`);
}
export async function getGlobalStatisticsYear(modes: GameMode[]): Promise<GlobalStatistics> {
  return loadGlobalStatistics(`global_statistics_year?mode=${modes.join(".")}`);
}
export async function getGlobalStatisticsSnapshot(
  date: dayjs.ConfigType,
  modes: GameMode[]
): Promise<GlobalStatistics> {
  return loadGlobalStatistics(`global_statistics_snapshot/${dayjs(date).format("YYYY-MM-DD")}?mode=${modes.join(".")}`);
}
export async function getLevelStatistics(): Promise<LevelStatistics> {
  return await apiGet<LevelStatistics>("level_statistics").then((data) => {
    data.sort((a, b) => a[1] - b[1]);
    return data;
  });
}
export async function getGlobalHistogram(): Promise<GlobalHistogram> {
  return loadModeMap("global_histogram");
}
export async function getFanStats(): Promise<FanStats> {
  return loadModeMap("fan_stats");
}

export async function getRankRateBySeat(): Promise<RankRateBySeat> {
  type RawRow = [[number | string | null, number, number], number];
  const data = await apiGet<RawRow[]>("rank_rate_by_seat");
  // Contest games use null for the overall bucket and also return a duplicate zero bucket.
  const contest = data.some(([[mode]]) => mode === null);
  const counts: ModeMap<number[]> = {};
  const rows = [];
  let maxRank = 0;
  for (const [[rawMode, rank, seat], count] of data) {
    const mode = rawMode === null ? 0 : parseModeId(rawMode);
    if (mode === undefined || (contest && mode === 0 && rawMode !== null)) continue;
    const totals = (counts[mode] ??= []);
    totals[rank] = (totals[rank] ?? 0) + count;
    maxRank = Math.max(maxRank, rank);
    rows.push({ mode, rank, seat, count, totals });
  }
  const result: RankRateBySeat = {};
  for (const { mode, rank, seat, count, totals } of rows) {
    const rates = (result[mode] ??= Object.assign(new Array<RankRates>(), { numGames: totals[rank] }));
    rates[rank] ??= maxRank === 3 ? [0, 0, 0] : [0, 0, 0, 0];
    rates[rank][seat] = count / totals[rank];
  }
  return result;
}
