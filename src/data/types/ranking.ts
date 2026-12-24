import type { ModeMap } from "./gameMode";
import { LevelWithDelta } from "./level";
import { PlayerMetadata } from "./metadata";

export enum RankingTimeSpan {
  OneDay = "1d",
  ThreeDays = "3d",
  OneWeek = "1w",
  FourWeeks = "4w",
}
export type DeltaRankingItem = {
  id: number;
  nickname: string;
  level: LevelWithDelta;
  delta: number;
};
export type DeltaRankingResponse = ModeMap<{
  top: DeltaRankingItem[];
  bottom: DeltaRankingItem[];
  num_games: DeltaRankingItem[];
}>;
export interface CareerRankingItem extends PlayerMetadata {
  rank_key: number;
  ranking_level: LevelWithDelta;
  count: number;
}
export enum CareerRankingType {
  Rank1 = "rank1",
  Rank12 = "rank12",
  Rank123 = "rank123",
  Rank3 = "rank3",
  Rank4 = "rank4",
  AvgRank = "avg_rank",
  MaxLevelGlobal = "max_level_global",
  NumGames = "num_games",
  StableLevel = "stable_level",
  PointEfficiency = "point_efficiency",
  Win = "win",
  Lose = "lose",
  WinLoseDiff = "win_lose_diff",
  WinRev = "win_rev",
  LoseRev = "lose_rev",
  ExpectedGamePoint0 = "expected_game_point_0",
  ExpectedGamePoint1 = "expected_game_point_1",
  ExpectedGamePoint2 = "expected_game_point_2",
  ExpectedGamePoint3 = "expected_game_point_3",
  里宝率 = "里宝率",
  被炸率 = "被炸率",
  一发率 = "一发率",
  里宝率Rev = "里宝率_rev",
  被炸率Rev = "被炸率_rev",
  一发率Rev = "一发率_rev",
  平均打点 = "平均打点",
  平均铳点 = "平均铳点",
  打点效率 = "打点效率",
  净打点效率 = "净打点效率",
  铳点损失 = "铳点损失",
  局收支 = "局收支",
}
