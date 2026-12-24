import { AccountZone, ModeMap } from ".";
import { WithLastModified } from "../source/api";
import { PlayerMetadataLite2, PlayerExtendedStats, RankRates } from "./metadata";
export type RankRateBySeat = ModeMap<RankRates[] & { numGames: number }>;
export type GlobalStatistics = WithLastModified & {
  [modeId: string]: {
    [levelId: string]: {
      num_players: number;
      basic: PlayerMetadataLite2;
      extended: PlayerExtendedStats;
    };
  };
};
export type LevelStatisticsItem = [AccountZone, number, number];
export type LevelStatistics = LevelStatisticsItem[];
export type HistogramData = {
  min: number;
  max: number;
  bins: number[];
};
export type HistogramGroup = {
  mean: number;
  histogramFull?: HistogramData;
  histogramClamped?: HistogramData;
};

export type GlobalHistogram = ModeMap<{
  [levelId: string]: {
    [name in keyof PlayerExtendedStats]: HistogramGroup;
  };
}>;
export type FanStatEntry = {
  label: string;
  count: number;
};
export type FanStats = ModeMap<{
  count: number;
  entries: FanStatEntry[];
}>;
