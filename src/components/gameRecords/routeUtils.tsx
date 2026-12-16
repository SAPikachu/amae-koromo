import type { Model } from "./model";
import dayjs from "dayjs";

// Router paths no longer accept regex-constrained optional segments. Match
// the data filters first, leaving the remaining suffix for nested player tabs.
const playerPath =
  /^\/player\/(?<id>[^/]+)(?:\/(?<mode>[0-9.]+)(?=\/|$))?(?:\/(?<search>-[^/]+))?(?:\/(?<startDate>\d{4}-\d{2}-\d{2}|\d{6,})(?=\/|$))?(?:\/(?<endDate>\d{4}-\d{2}-\d{2}|\d{6,})(?=\/|$))?/i;
const listingPath = /^\/(?<date>\d{4}-\d{2}-\d{2})(?:\/(?<mode>\d+))?(?:\/(?<search>[^/]+))?\/?$/;

export function parseRecordPath(pathname: string) {
  try {
    const player = playerPath.exec(pathname);
    const match = player || listingPath.exec(pathname);
    if (!match && pathname !== "/") return null;
    const params = Object.fromEntries(
      Object.entries(match?.groups || {}).map(([key, value]) => [key, value && decodeURIComponent(value)])
    );
    if (player) return { view: "player" as const, base: player[0], params: { ...params, id: params.id } };
    return { view: "listing" as const, params };
  } catch {
    return null;
  }
}

function path(...parts: (string | number | undefined)[]) {
  return (
    "/" +
    parts
      .filter(Boolean)
      .map((part) => encodeURIComponent(String(part)))
      .join("/")
  );
}

function dateToStringSafe(value: dayjs.ConfigType | null | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  const dateObj = dayjs(value);
  if (!dateObj.isValid() || dateObj.year() < 2019 || dateObj.year() > 9999) {
    return undefined;
  }
  if (
    dateObj.valueOf() - dateObj.startOf("day").valueOf() > 0 &&
    dateObj.endOf("day").valueOf() - dateObj.valueOf() > 60000
  ) {
    return dateObj.valueOf().toString();
  }
  return dateObj.format("YYYY-MM-DD");
}

export function generatePath(model: Model): string {
  if (model.type === "player") {
    let result = path(
      "player",
      model.playerId,
      model.selectedModes.join("."),
      model.searchText && "-" + model.searchText,
      model.limit ? undefined : dateToStringSafe(model.startDate),
      model.limit ? undefined : dateToStringSafe(model.endDate)
    );
    const params = new URLSearchParams("");
    if (model.rank) {
      params.set("rank", model.rank.toString());
    }
    if (model.kontenOnly) {
      params.set("kontenOnly", "1");
    }
    if (model.limit) {
      params.set("limit", model.limit.toString());
    }
    const paramString = params.toString();
    if (paramString) {
      result += "?" + paramString;
    }
    return result;
  }
  if (!model.selectedMode && !model.searchText && !model.date) {
    return "/";
  }
  const dateString = dateToStringSafe(model.date || dayjs().startOf("day"));
  if (!dateString) {
    return "/";
  }
  return path(dateString, model.selectedMode || undefined, model.searchText);
}
export function generatePlayerPathById(playerId: number | string): string {
  return generatePath({
    type: "player",
    playerId: playerId.toString(),
    startDate: null,
    endDate: null,
    selectedModes: [],
    searchText: "",
    rank: null,
    kontenOnly: false,
    limit: null,
  });
}
