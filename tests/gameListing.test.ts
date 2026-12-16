import { expect, test, vi } from "vitest";
import { DataAdapter } from "../src/components/gameRecords/dataAdapterProvider";
import { apiGet } from "../src/data/source/api";
import { DataProvider } from "../src/data/source/records/provider";

vi.mock("../src/i18n", () => ({ default: { t: vi.fn(), getFixedT: vi.fn() } }));
vi.mock("../src/utils/conf", () => ({
  default: { availableModes: [16, 12, 8] },
}));
vi.mock("../src/data/source/api", () => ({ apiGet: vi.fn() }));

test("scrolling through loaded games updates the table count after each preload", async () => {
  const date = new Date(2024, 0, 1);
  const games = Array.from({ length: 225 }, (_, i) => ({
    uuid: String(i),
    startTime: date.getTime() / 1000 + 1000 - i,
  }));
  vi.mocked(apiGet<typeof games>)
    .mockResolvedValueOnce(games.slice(0, 100))
    .mockResolvedValueOnce(games.slice(100, 200))
    .mockResolvedValueOnce(games.slice(200))
    .mockResolvedValueOnce([]);

  const provider = DataProvider.createListing(date, 12);
  await provider.getCount();
  await provider.getItem(0);

  // The table only reads the count again when the adapter signals an update.
  for (const [index, expectedCount] of [
    [50, 300],
    [150, 325],
    [200, 225],
  ]) {
    const adapter = new DataAdapter(provider);
    const update = vi.fn();
    adapter.setUpdateHook(update);
    expect(adapter.getItem(index)).toEqual(games[index]);
    await vi.waitFor(() => expect(update).toHaveBeenCalledWith(false));
    expect(adapter.getCount()).toBe(expectedCount);
  }
  expect(apiGet).toHaveBeenCalledTimes(4);
});
