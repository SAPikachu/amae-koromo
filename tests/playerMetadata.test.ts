import { expect, test, vi } from "vitest";
import { DataAdapter } from "../src/components/gameRecords/dataAdapterProvider";
import { DataProvider } from "../src/data/source/records/provider";
import type { PlayerMetadata } from "../src/data/types";

vi.mock("../src/i18n", () => ({ default: { t: vi.fn(), getFixedT: vi.fn() } }));
vi.mock("../src/utils/conf", () => ({ default: { availableModes: [16, 12, 8] } }));
vi.mock("../src/data/source/api", () => ({
  apiGet: async () => ({ id: 101236987, count: 2938, played_modes: [16, 12, 8] }),
}));

test("a player link without a mode gets the available modes before the table requests rows", async () => {
  const provider = DataProvider.createPlayer("101236987", null, null, null, []);
  const adapter = new DataAdapter(provider);
  const update = vi.fn();
  adapter.setUpdateHook(update);

  // A bare player URL initially loads metadata only, so the table may never render rows.
  expect(adapter.getMetadata()).toBeNull();
  expect(adapter.hasCount()).toBe(false);
  await vi.waitFor(() => expect(update).toHaveBeenCalledWith(false));
  expect(adapter.getMetadata<PlayerMetadata>()?.cross_stats?.played_modes).toEqual([16, 12, 8]);
});
