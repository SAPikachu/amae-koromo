import i18n from "../../i18n";

const t = i18n.getFixedT(null, "gameModeShort");

export enum GameMode {
  天 = 502,
  王座 = 16,
  玉 = 12,
  金 = 9,
  天东 = 501,
  王东 = 15,
  玉东 = 11,
  金东 = 8,
  三金 = 22,
  三玉 = 24,
  三王座 = 26,
  三天 = 504,
  三金东 = 21,
  三玉东 = 23,
  三王东 = 25,
  三天东 = 503,
}

// Zero denotes an aggregate, never a selectable game mode.
export type ModeMap<T> = Partial<Record<GameMode | 0, T>>;

export function modeEntries<T>(data: ModeMap<T>): [GameMode | 0, T][] {
  return Object.entries(data).map(([key, value]) => [Number(key), value]);
}

export function isGameMode(value: unknown): value is GameMode {
  return typeof value === "number" && typeof GameMode[value] === "string";
}

export function parseModeId(value: unknown): GameMode | 0 | undefined {
  const id = typeof value === "string" && /^(0|[1-9]\d*)$/.test(value) ? Number(value) : value;
  return id === 0 || isGameMode(id) ? id : undefined;
}

export function modeLabelNonTranslated(mode: GameMode | 0) {
  if (!mode) {
    return "全部";
  }
  return GameMode[mode].replace(/^三/, "");
}
export function modeLabel(mode: GameMode) {
  return t(modeLabelNonTranslated(mode));
}
export function parseCombinedMode(modeString?: string): GameMode[] {
  return (modeString || "")
    .split(".")
    .map((x) => parseModeId(x.trim()))
    .filter(isGameMode);
}
