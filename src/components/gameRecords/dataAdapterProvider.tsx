import { useState, useEffect, useMemo, useCallback, useContext } from "react";
import React, { ReactNode } from "react";
import dayjs from "dayjs";

import { DataProvider, DUMMY_DATA_PROVIDER, FilterPredicate } from "../../data/source/records/provider";
import { useModel, Model } from "./model";
import { Metadata, GameRecord, Level } from "../../data/types";
import { generatePath } from "./routeUtils";
import { networkError } from "../../utils/notify";
import { ApiError } from "../../data/source/api";
import { useExtraFilterPredicate } from "./extraFilterPredicate";
import Conf from "../../utils/conf";

interface ItemLoadingPlaceholder {
  loading: boolean;
}

const loadingPlaceholder = { loading: true };

export interface IDataAdapter {
  getCount(): number;
  hasCount(): boolean;
  getUnfilteredCount(): number;
  getMetadata<T extends Metadata>(): T | null;
  getItem(index: number): GameRecord | ItemLoadingPlaceholder;
  isItemLoaded(index: number): boolean;
}

class DummyDataAdapter implements IDataAdapter {
  getCount(): number {
    return 0;
  }
  hasCount(): boolean {
    return true;
  }
  getUnfilteredCount(): number {
    return 0;
  }
  getMetadata<T extends Metadata>(): T | null {
    return null;
  }
  getItem(): GameRecord | ItemLoadingPlaceholder {
    return loadingPlaceholder;
  }
  isItemLoaded(): boolean {
    return false;
  }
}

export const DUMMY_DATA_ADAPTER = new DummyDataAdapter() as IDataAdapter;

const noop = () => {};

export class DataAdapter implements IDataAdapter {
  _provider: DataProvider;
  _onDataUpdate: (error: Error | ApiError | false) => void;
  _triggeredRequest: boolean;

  constructor(provider: DataProvider, onDataUpdate = noop) {
    this._provider = provider;
    this._onDataUpdate = onDataUpdate;
    this._triggeredRequest = false;
  }
  _installHook<T>(promise: Promise<T>) {
    if (this._triggeredRequest) {
      return;
    }
    this._triggeredRequest = true;
    promise.then(() => this._callHook(false)).catch((reason) => this._callHook(reason));
  }
  _callHook(error: Error | ApiError | false) {
    setTimeout(() => {
      this._onDataUpdate(error);
      this._onDataUpdate = noop;
    }, 0);
  }
  getCount(): number {
    try {
      const maybeCount = this._provider.getCountMaybeSync();
      if (maybeCount instanceof Promise) {
        this._installHook(maybeCount);
        return 0;
      }
      return maybeCount;
    } catch (e) {
      this._callHook(e);
      return 0;
    }
  }
  hasCount(): boolean {
    try {
      return !(this._provider.getCountMaybeSync() instanceof Promise);
    } catch (e) {
      this._callHook(e);
      return false;
    }
  }
  getUnfilteredCount(): number {
    try {
      return this._provider.getUnfilteredCountSync() || 0;
    } catch (e) {
      this._callHook(e);
      return 0;
    }
  }
  getMetadata<T extends Metadata>(): T | null {
    try {
      return this._provider.getMetadataSync() as T | null;
    } catch (e) {
      this._callHook(e);
      return null;
    }
  }
  getItem(index: number): GameRecord | ItemLoadingPlaceholder {
    if (index >= this.getCount()) {
      return loadingPlaceholder;
    }
    if (this._provider.isItemLoaded(index)) {
      // Listings grow their estimated row count even when the next page
      // finishes before the table requests any of its rows.
      if (!this._triggeredRequest) {
        const preload = this._provider.preloadAfter(index);
        if (preload) this._installHook(preload);
      }
      return this._provider.getItem(index) as GameRecord;
    }
    if (!this._triggeredRequest) {
      this._installHook(this._provider.getItem(index) as Promise<GameRecord>);
    }
    return loadingPlaceholder;
  }
  isItemLoaded(index: number): boolean {
    if (index < 0) {
      return false;
    }
    return this._provider.isItemLoaded(index);
  }
  setUpdateHook(hook: (error: Error | ApiError | false) => void) {
    this._onDataUpdate = hook;
    // Player links without a mode need the metadata update even if the
    // table hasn't measured its width and requested a row count yet.
    this.getCount();
  }
  cancelUpdateHook() {
    this._onDataUpdate = noop;
  }
}

const DataAdapterContext = React.createContext(DUMMY_DATA_ADAPTER);

export const useDataAdapter = () => useContext(DataAdapterContext);
export const DataAdapterConsumer = DataAdapterContext.Consumer;

function getProviderKey(model: Model): string {
  if (model.type === undefined) {
    return `${dayjs(model.date || dayjs())
      .startOf("day")
      .valueOf()
      .toString()}_${model.selectedMode}_${model.searchText}`;
  } else if (model.type === "player") {
    return generatePath(model);
  }
  throw new Error("Unknown model type");
}

function createProvider(model: Model): DataProvider {
  if (model.type === undefined) {
    return DataProvider.createListing(model.date || dayjs().startOf("day"), model.selectedMode || null);
  }
  if (model.type === "player") {
    return DataProvider.createPlayer(model.playerId, model.startDate, model.endDate, model.limit, model.selectedModes);
  }
  throw new Error("Not implemented");
}

function usePredicate(model: Model): FilterPredicate {
  const extraPredicate = useExtraFilterPredicate();
  const searchText = (model.searchText || "").trim().toLowerCase() || "";
  const needPredicate =
    searchText || ("rank" in model && model.rank) || ("kontenOnly" in model && model.kontenOnly) || extraPredicate;
  return useMemo<FilterPredicate>(
    () =>
      needPredicate
        ? (game) => {
            if (!game.players.some((player) => player.nickname.toLowerCase().indexOf(searchText) > -1)) {
              return false;
            }
            if ("rank" in model) {
              if (model.rank && GameRecord.getRankIndexByPlayer(game, model.playerId) !== model.rank - 1) {
                return false;
              }
              if (model.kontenOnly && !game.players.every((x) => new Level(x.level).isKonten())) {
                return false;
              }
            }
            if (extraPredicate && !extraPredicate(game)) {
              return false;
            }
            return true;
          }
        : null,
    [needPredicate, searchText, model, extraPredicate]
  );
}

function useDataAdapterCommon(dataProvider: DataProvider, onError: (error: Error | ApiError | false) => void) {
  // Each adapter listens for one pending page. Swap it when that page
  // arrives or when navigation changes the underlying provider.
  const [dataAdapter, setDataAdapter] = useState(() => new DataAdapter(dataProvider));
  if (dataAdapter._provider !== dataProvider) {
    setDataAdapter(new DataAdapter(dataProvider));
  }
  const onErrorOnce = useMemo(() => {
    let called = false;
    return (error: Error | ApiError | false) => {
      if (!called) {
        called = true;
        onError(error);
      }
    };
  }, [onError]);
  useEffect(() => {
    dataAdapter.setUpdateHook((error) => {
      if (error) onErrorOnce(error);
      else setDataAdapter(new DataAdapter(dataProvider));
    });
    return () => dataAdapter.cancelUpdateHook();
  }, [dataProvider, dataAdapter, onErrorOnce]);
  return {
    dataAdapter,
  };
}

export function DataAdapterProvider({ children }: { children: ReactNode }) {
  const [model, updateModel] = useModel();
  const [dataProviders] = useState(() => new Map<string, DataProvider>());
  const searchPredicate = usePredicate(model);
  const dataProviderVanilla = useMemo(() => {
    if (model.type === undefined && !model.selectedMode && Conf.availableModes.length > 1) {
      return DUMMY_DATA_PROVIDER;
    }
    const key = getProviderKey(model);
    if (!dataProviders.has(key)) {
      dataProviders.set(key, createProvider(model));
    }
    return dataProviders.get(key)!;
  }, [model, dataProviders]);
  useEffect(() => dataProviderVanilla.setFilterPredicate(searchPredicate), [dataProviderVanilla, searchPredicate]);
  const dataProvider = useMemo(() => {
    if (!searchPredicate) {
      return dataProviderVanilla;
    }
    if (model.type !== "player") {
      return dataProviderVanilla;
    }
    if (!model.selectedModes?.length) {
      return dataProviderVanilla;
    }
    return DataProvider.createFilteredPlayer(
      model.playerId,
      async () => {
        await dataProviderVanilla.getCount();
        const ret = [];
        for (let i = 0; ; i++) {
          const item = await dataProviderVanilla.getItem(i);
          if (!item) {
            break;
          }
          ret.push(item);
        }
        return ret;
      },
      model.selectedModes
    );
  }, [searchPredicate, model, dataProviderVanilla]);
  const onError = useCallback(
    (e: Error | false) => {
      if (e && "status" in e && e.status === 404) {
        if (model.type === "player") {
          if (model.startDate || model.endDate || model.limit) {
            if (dataProviders.size > 1) {
              // User changing settings, allow to continue
              networkError();
              return;
            }
            updateModel({
              type: "player",
              playerId: model.playerId,
              limit: null,
              startDate: null,
              endDate: null,
            });
            return;
          } else if (model.selectedModes.length) {
            updateModel({
              type: "player",
              playerId: model.playerId,
              selectedModes: [],
              limit: null,
              startDate: null,
              endDate: null,
            });
            return;
          }
          updateModel({ type: undefined, selectedMode: null });
          return;
        }
      }
      networkError();
      // updateModel(Model.removeExtraParams(model));
    },
    [model, updateModel, dataProviders]
  );
  const { dataAdapter } = useDataAdapterCommon(dataProvider, onError);
  return <DataAdapterContext.Provider value={dataAdapter}>{children}</DataAdapterContext.Provider>;
}

export function DataAdapterProviderCustom({ provider, children }: { provider: DataProvider; children: ReactNode }) {
  const { dataAdapter } = useDataAdapterCommon(provider, noop);
  return <DataAdapterContext.Provider value={dataAdapter}>{children}</DataAdapterContext.Provider>;
}
