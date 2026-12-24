import { isGameMode, parseModeId } from "../types/gameMode";
import type { PlayerMetadata } from "../types/metadata";
import Conf from "../../utils/conf";

type CrossStats = NonNullable<PlayerMetadata["cross_stats"]>;
type RawModes<T> = Omit<T, "played_modes"> & { played_modes?: unknown[] };
export type RawPlayerMetadata<T extends PlayerMetadata = PlayerMetadata> = RawModes<Omit<T, "cross_stats">> & {
  cross_stats?: RawModes<CrossStats>;
};

function playedModes(ids: unknown[]) {
  return ids
    .map(parseModeId)
    .filter(isGameMode)
    .sort((a, b) => Conf.availableModes.indexOf(a) - Conf.availableModes.indexOf(b));
}

export function normalizePlayerMetadata<T extends RawPlayerMetadata>({ played_modes, cross_stats, ...stats }: T) {
  return {
    ...stats,
    played_modes: played_modes && playedModes(played_modes),
    cross_stats: cross_stats && { ...cross_stats, played_modes: playedModes(cross_stats.played_modes ?? []) },
  };
}

export function makeCrossStats({ id, level, max_level, nickname, count, played_modes }: PlayerMetadata): CrossStats {
  return { id, level, max_level, nickname, count, played_modes: played_modes ?? [] };
}
