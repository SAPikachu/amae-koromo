import type { parseRecordPath } from "./routeUtils";
import dayjs from "dayjs";

import { useLocation, Navigate } from "react-router";
import { Model, useOnRouteModelUpdated } from "./model";
import { useEffect } from "react";
import { scrollToTop, triggerRelayout } from "../../utils/index";
import Conf from "../../utils/conf";
import { parseCombinedMode } from "../../data/types";

type ListingRouteParams = {
  date?: string;
  mode?: string;
  search?: string;
};

type PlayerRouteParams = {
  id: string;
  startDate?: string;
  endDate?: string;
  mode?: string;
  search?: string;
  rank?: string;
  kontenOnly?: string;
  limit?: string;
};

function parseOptionalDate<T>(
  s: string | null | undefined,
  defaultValue: T,
  postprocess: (date: dayjs.Dayjs, precise: boolean) => dayjs.Dayjs = (date) => date
): dayjs.Dayjs | T {
  if (!s) {
    return defaultValue;
  }
  const isPrecise = /^\d{6,}$/.test(s);
  const ret = isPrecise ? dayjs(parseInt(s, 10)) : dayjs(s);
  if (!ret.isValid()) {
    return defaultValue;
  }
  return postprocess(ret, isPrecise);
}

const ModelBuilders = {
  player(params: PlayerRouteParams): Model | string {
    if (params.rank) {
      const rank = parseInt(params.rank);
      if (!rank || rank < 1 || rank > Conf.rankColors.length) {
        delete params.rank;
      }
    }
    const selectedModes = parseCombinedMode(params.mode || "");
    if (!selectedModes.length && Conf.availableModes.length > 1) {
      delete params.limit;
    }
    if (params.limit) {
      delete params.startDate;
      delete params.endDate;
    }
    return {
      type: "player",
      playerId: params.id,
      startDate: parseOptionalDate(params.startDate, null),
      endDate: parseOptionalDate(params.endDate, null, (d, isPrecise) => (isPrecise ? d : d.endOf("day"))),
      selectedModes,
      searchText: params.search ? params.search.slice(1) : "",
      rank: parseInt(params.rank || "") || null,
      kontenOnly: !!params.kontenOnly,
      limit: parseInt(params.limit || "", 10) || null,
    };
  },
  listing(params: ListingRouteParams): Model | string {
    const date = parseOptionalDate(params.date, null);
    if (date && !date.isValid()) {
      return "/";
    }
    return {
      type: undefined,
      date: date ? date.startOf("day").valueOf() : null,
      selectedMode: parseCombinedMode(params.mode || "")[0] || null,
      searchText: params.search || "",
    };
  },
};

export function RouteSync(route: NonNullable<ReturnType<typeof parseRecordPath>>) {
  useEffect(() => {
    triggerRelayout();
    scrollToTop();
    return scrollToTop;
  }, []);
  const onRouteModelUpdated = useOnRouteModelUpdated();
  const query = new URLSearchParams(useLocation().search);
  const modelResult =
    route.view === "player"
      ? ModelBuilders.player({
          ...route.params,
          rank: query.get("rank") || undefined,
          kontenOnly: query.get("kontenOnly") || undefined,
          limit: query.get("limit") || undefined,
        })
      : ModelBuilders.listing(route.params);
  useEffect(() => {
    if (typeof modelResult !== "string") {
      onRouteModelUpdated(modelResult);
    }
  }, [modelResult, onRouteModelUpdated]);
  if (typeof modelResult === "string") {
    return <Navigate replace to={modelResult} />;
  }
  return <></>;
}
