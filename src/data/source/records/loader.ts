import dayjs from "dayjs";

import type { GameRecord, GameRecordWithEvent } from "../../types/record";
import { Metadata, PlayerMetadata, PlayerExtendedStats, MODE_BASE_POINT } from "../../types/metadata";
import { apiCacheablePost, apiGet } from "../api";
import { GameMode, isGameMode, parseModeId } from "../../types/gameMode";
import { makeCrossStats, normalizePlayerMetadata, RawPlayerMetadata } from "../playerMetadata";
import Conf from "../../../utils/conf";

const CHUNK_SIZE = 100;

type RawGameRecord = Omit<GameRecord, "modeId"> & { modeId?: unknown };
type RawHighlight = RawGameRecord & Pick<GameRecordWithEvent, "event">;

function hasKnownMode(record: RawGameRecord): record is GameRecord {
  return record.modeId == null || record.modeId === 0 || isGameMode(record.modeId);
}

function filterGames(records: RawGameRecord[]): GameRecord[] {
  const games: GameRecord[] = [];
  for (const record of records) {
    if (hasKnownMode(record)) {
      games.push(record);
    } else if (typeof record.modeId === "string") {
      const modeId = parseModeId(record.modeId);
      if (modeId !== undefined) games.push({ ...record, modeId });
    }
  }
  return games;
}

// An empty chunk signals end of data to the provider. Advance past unsupported
// pages using the last raw timestamp, even when no rows survive filtering.
async function loadGamePage(cursor: dayjs.Dayjs, start: dayjs.Dayjs, path: (cursor: number) => string) {
  while (cursor.isAfter(start)) {
    const raw = await apiGet<RawGameRecord[]>(path(cursor.valueOf()));
    if (!raw.length) break;
    const next = dayjs(raw[raw.length - 1].startTime * 1000 - 1);
    cursor = next.isBefore(cursor) ? next : start;
    const games = filterGames(raw);
    if (games.length) return { cursor, games };
  }
  return { cursor: start, games: [] };
}

export interface DataLoader<T extends Metadata, TRecord = GameRecord> {
  getMetadata(): Promise<T>;
  getNextChunk(): Promise<TRecord[]>;
  getEstimatedChunkSize(): number;
}

export class DummyDataLoader implements DataLoader<Metadata> {
  getMetadata(): Promise<Metadata> {
    return Promise.resolve({ count: 0 });
  }
  getNextChunk(): Promise<GameRecord[]> {
    return Promise.resolve([]);
  }
  getEstimatedChunkSize(): number {
    return 0;
  }
}

export class RecentHighlightDataLoader implements DataLoader<Metadata> {
  _data: Promise<GameRecord[]>;
  _index: number;
  constructor(mode: GameMode | undefined, numItems = 100) {
    this._index = 0;
    this._data = apiGet<RawHighlight[]>(`recent_highlight_games?limit=${numItems}&mode=${mode || ""}`)
      .then((data) => {
        if (data.every((x) => x.uuid)) {
          return data;
        }
        return apiGet<RawGameRecord[]>(`games_by_id/${data.map((x) => x._id).join(",")}`).then((records) => {
          const recordMap: Record<string, RawGameRecord> = {};
          records.forEach((x) => (recordMap[x._id || ""] = x));
          return data.map((x) => ({ ...x, ...recordMap[x._id || ""] }));
        });
      })
      .then((data) => filterGames(data).sort((a, b) => b.startTime - a.startTime))
      .catch((e) => {
        if (e.status === 404) {
          return [];
        }
        return Promise.reject(e);
      });
  }
  getEstimatedChunkSize() {
    return CHUNK_SIZE;
  }
  async getMetadata(): Promise<Metadata> {
    return this._data.then((x) => ({ count: x.length }));
  }
  async getNextChunk(): Promise<GameRecord[]> {
    const index = this._index;
    this._index += CHUNK_SIZE;
    return this._data.then((data) => data.slice(index, index + CHUNK_SIZE));
  }
}

export class ListingDataLoader implements DataLoader<Metadata> {
  _date: dayjs.Dayjs;
  _cursor: dayjs.Dayjs;
  _modeString: string;
  constructor(date: dayjs.ConfigType, mode: GameMode | null) {
    this._date = dayjs(date).startOf("day");
    const cursor = Math.floor(new Date().getTime() / 120000) * 120000;
    this._cursor = dayjs(Math.min(this._date.clone().add(1, "day").valueOf() - 1, cursor));
    this._modeString = mode && mode.toString() !== "0" ? mode.toString() : "";
  }
  getEstimatedChunkSize() {
    return CHUNK_SIZE;
  }
  shouldReturnEmptyResult() {
    return !this._modeString && Conf.availableModes.length > 1;
  }
  async getMetadata(): Promise<Metadata> {
    if (this.shouldReturnEmptyResult()) {
      return { count: 0 };
    }
    return { count: +Infinity };
  }
  async getNextChunk(): Promise<GameRecord[]> {
    if (this.shouldReturnEmptyResult()) return [];
    const page = await loadGamePage(
      this._cursor,
      this._date,
      (cursor) =>
        `games/${cursor}/${this._date.valueOf()}?limit=${CHUNK_SIZE}&descending=true&mode=${this._modeString}`,
    );
    this._cursor = page.cursor;
    return page.games;
  }
}

function processExtendedStats(stats: PlayerMetadata): (value: PlayerExtendedStats) => PlayerExtendedStats {
  return (extendedStats) => {
    const gameBasePoint = MODE_BASE_POINT[Conf.availableModes[0]];
    if (gameBasePoint) {
      extendedStats.局收支 =
        ((stats.rank_rates.reduce((acc, x, index) => acc + x * stats.rank_avg_score[index], 0) - gameBasePoint) *
          stats.count) /
        extendedStats.count;
    }
    stats.extended_stats = extendedStats;
    return extendedStats;
  };
}

export class PlayerDataLoader implements DataLoader<PlayerMetadata> {
  _playerId: string;
  _startDate: dayjs.Dayjs;
  _endDate: dayjs.Dayjs;
  _cursor: dayjs.Dayjs;
  _mode: GameMode[];
  _initialParams: string;
  _tag: string;
  constructor(playerId: string, startDate?: dayjs.Dayjs, endDate?: dayjs.Dayjs, mode: GameMode[] = []) {
    this._playerId = playerId;
    this._startDate = startDate || dayjs("2010-01-01T00:00:00.000Z");
    this._endDate = endDate || dayjs().endOf("minute");
    this._cursor = this._endDate;
    this._mode = mode;
    this._initialParams = this._getParams();
    this._tag = "";
  }
  _getDatePath(): string {
    let result = `/${this._startDate.valueOf()}`;
    if (this._cursor) {
      result += `/${this._cursor.valueOf()}`;
    }
    return result;
  }
  _getParams(mode = this._mode): string {
    return `${this._playerId}${this._getDatePath()}?mode=${(mode.length ? mode : Conf.availableModes).join(".")}`;
  }
  getEstimatedChunkSize() {
    return CHUNK_SIZE;
  }
  async getMetadata(): Promise<PlayerMetadata> {
    if (this._endDate.isBefore(this._startDate)) {
      return Promise.reject(new Error("Invalid date range"));
    }
    const timeTag = Math.floor(new Date().getTime() / 1000 / 60 / 60);
    const stats: PlayerMetadata = normalizePlayerMetadata(
      await apiGet<RawPlayerMetadata>(`player_stats/${this._initialParams}&tag=${timeTag}`),
    );
    if (this._mode.length || !Conf.availableModes.length) {
      stats.extended_stats = apiGet<PlayerExtendedStats>(
        `player_extended_stats/${this._initialParams}&tag=${timeTag}`,
      ).then(processExtendedStats(stats));
      stats.extended_stats.catch((e) => {
        console.error("Failed to get extended stats:", e);
      });
    }
    if (!this._mode.length && Conf.availableModes.length) {
      stats.count = 0;
    }
    let crossStats = stats;
    if (this._mode.length && !Conf.availableModes.every((x) => this._mode.includes(x))) {
      crossStats = normalizePlayerMetadata(
        await apiGet<RawPlayerMetadata>(`player_stats/${this._getParams([])}&tag=${timeTag}`),
      );
    }
    stats.cross_stats = makeCrossStats(crossStats);
    this._tag = stats.count.toString();
    return stats;
  }
  async getNextChunk(): Promise<GameRecord[]> {
    if (!this._mode.length && Conf.availableModes.length) return [];
    const page = await loadGamePage(this._cursor, this._startDate, (cursor) => {
      const tag = cursor === this._cursor.valueOf() ? this._tag : "";
      const limit = CHUNK_SIZE + ((parseInt(tag, 10) || 0) % CHUNK_SIZE);
      return `player_records/${this._playerId}/${cursor}/${this._startDate.valueOf()}?limit=${limit}&mode=${this._mode.join(".")}&descending=true&tag=${tag}`;
    });
    this._cursor = page.cursor;
    this._tag = "";
    return page.games;
  }
}
export class FilteredPlayerDataLoader implements DataLoader<PlayerMetadata> {
  private _recordPromise?: Promise<GameRecord[]>;
  private _chunkReturned = false;
  constructor(
    private _playerId: string,
    private _loadRecord: () => Promise<RawGameRecord[]>,
    private _mode: GameMode[],
  ) {
    if (!_mode.length) {
      throw new Error("No mode");
    }
    _mode.sort((a, b) => Conf.availableModes.indexOf(a) - Conf.availableModes.indexOf(b));
  }
  getEstimatedChunkSize() {
    return CHUNK_SIZE;
  }
  private getRecords(): Promise<GameRecord[]> {
    return (this._recordPromise ??= this._loadRecord().then(filterGames));
  }
  async getMetadata(): Promise<PlayerMetadata> {
    const records = await this.getRecords();
    if (!records.length) {
      throw new Error("No records");
    }
    const keys = records.map((x) => x.startTime);
    keys.sort((a, b) => b - a);
    const stats: PlayerMetadata = normalizePlayerMetadata(
      await apiCacheablePost<RawPlayerMetadata>(`player_stats/${this._playerId}`, { keys, modes: this._mode }),
    );
    if (this._mode.length || !Conf.availableModes.length) {
      stats.extended_stats = apiCacheablePost<PlayerExtendedStats>(`player_extended_stats/${this._playerId}`, {
        keys,
        modes: this._mode,
      }).then(processExtendedStats(stats));
      stats.extended_stats.catch((e) => {
        console.error("Failed to get extended stats:", e);
      });
    }
    stats.cross_stats = makeCrossStats(stats);
    return stats;
  }
  async getNextChunk(): Promise<GameRecord[]> {
    if (this._chunkReturned) {
      return [];
    }
    const chunk = await this.getRecords();
    this._chunkReturned = true;
    return chunk;
  }
}
export class FixedNumberPlayerDataLoader extends PlayerDataLoader {
  _limit: number;
  _data: GameRecord[];
  _withNativeCursor: boolean | undefined;
  constructor(playerId: string, limit: number, mode: GameMode[]) {
    super(playerId, undefined, dayjs().endOf("hour"), mode);
    if (!mode.length) {
      if (Conf.availableModes.length <= 1) {
        mode = Conf.availableModes;
        this._mode = mode;
      } else {
        throw new Error("No mode specified");
      }
    }
    this._limit = limit;
    this._data = [];
  }
  async getMetadata(): Promise<PlayerMetadata> {
    if (this._withNativeCursor) {
      return super.getMetadata();
    }
    if (this._withNativeCursor === undefined) {
      this._withNativeCursor = false;
      const nativeCursor = await apiGet<{ cursor: number }>(
        `find_cursor/${this._playerId}?limit=${this._limit}&mode=${this._mode}&tag=X`,
      ).catch((e) => {
        if (e.status === 404) {
          return null;
        }
        console.error("Failed to get native cursor:", e);
        return null;
      });
      if (nativeCursor?.cursor) {
        this._startDate = dayjs(nativeCursor.cursor);
        this._initialParams = this._getParams();
        this._withNativeCursor = true;
        return super.getMetadata();
      }
    }
    let chunk: GameRecord[] = [];
    let cursor = this._endDate;
    while (chunk.length < this._limit) {
      const page = await loadGamePage(
        cursor,
        this._startDate,
        (time) =>
          `player_records/${this._playerId}/${time}/${this._startDate.valueOf()}?limit=${CHUNK_SIZE}&mode=${this._mode.join(".")}&descending=true`,
      );
      if (!page.games.length) break;
      chunk.push(...page.games);
      cursor = page.cursor;
    }
    if (!chunk.length) {
      throw new Error("No data");
    }
    chunk = chunk.slice(0, this._limit);
    this._data = chunk;
    this._startDate = dayjs(chunk[chunk.length - 1].startTime * 1000);
    this._initialParams = this._getParams();
    return super.getMetadata().then((x) => {
      this._cursor = this._startDate;
      return x;
    });
  }
  async getNextChunk(): Promise<GameRecord[]> {
    if (this._withNativeCursor) {
      return super.getNextChunk();
    }
    const chunk = this._data;
    this._data = [];
    return chunk;
  }
}
