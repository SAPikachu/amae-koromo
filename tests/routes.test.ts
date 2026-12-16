import { expect, test } from "vitest";
import type { PlayerModel } from "../src/components/gameRecords/model";
import { generatePath, generatePlayerPathById, parseRecordPath } from "../src/components/gameRecords/routeUtils";

const player: PlayerModel = {
  type: "player",
  playerId: "1234",
  selectedModes: [16, 12],
  searchText: "東/南 50%",
  startDate: "2025-10-12",
  endDate: "2025-10-14",
  rank: null,
  kontenOnly: false,
  limit: null,
};

test("player filters round trip independently of nested tabs", () => {
  const base = generatePath(player);
  expect(base).toBe("/player/1234/16.12/-%E6%9D%B1%2F%E5%8D%97%2050%25/2025-10-12/2025-10-14");
  expect(parseRecordPath(base + "/extended")).toEqual({
    view: "player",
    base,
    params: { id: "1234", mode: "16.12", search: "-東/南 50%", startDate: "2025-10-12", endDate: "2025-10-14" },
  });
  expect(generatePlayerPathById(1234)).toBe("/player/1234");
  expect(parseRecordPath("/player/1234/extended")?.params).toMatchObject({ id: "1234" });
});

test("limited games omit dates without mutating the model", () => {
  const model = Object.freeze({ ...player, searchText: "", limit: 100, rank: 3, kontenOnly: true });
  expect(generatePath(model)).toBe("/player/1234/16.12?rank=3&kontenOnly=1&limit=100");
});

test("a custom time is encoded in milliseconds", () => {
  const startDate = new Date(2025, 9, 12, 15, 30);
  const base = generatePath({ ...player, searchText: "", startDate });
  expect(parseRecordPath(base)?.params).toMatchObject({
    startDate: String(startDate.getTime()),
    endDate: "2025-10-14",
  });
});

test("listings support an optional mode and escaped search", () => {
  expect(parseRecordPath("/")).toEqual({ view: "listing", params: {} });
  const listing = { type: undefined, date: "2025-10-12", selectedMode: null, searchText: "A&B" };
  expect(generatePath(listing)).toBe("/2025-10-12/A%26B");
  expect(parseRecordPath("/2025-10-12/16/A%26B/")).toMatchObject({
    view: "listing",
    params: { date: listing.date, mode: "16", search: listing.searchText },
  });
  expect(generatePath({ ...listing, date: "2018-01-01" })).toBe("/");
});

test.each(["/player/", "/2025-10-12/16/%ZZ", "/other"])("ignores invalid path %s", (path) => {
  expect(parseRecordPath(path)).toBeNull();
});
