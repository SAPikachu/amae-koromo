import { Navigate, useLocation } from "react-router";

import { RouteSync } from "./routeSync";
import Loadable from "../misc/customizedLoadable";
import { PageCategory } from "../misc/tracker";
import Home from "./home";
import { ExtraFilterPredicateProvider } from "./extraFilterPredicate";
import { DataAdapterProvider } from "./dataAdapterProvider";
import { parseRecordPath } from "./routeUtils";
import { ViewBase } from "../routing";

const PlayerDetails = Loadable({
  loader: () => import("../playerDetails/playerDetails"),
});
const GameRecordTablePlayerView = Loadable({
  loader: () => import("./tableViews").then((x) => ({ default: x.GameRecordTablePlayerView })),
});

export default function Routes() {
  const route = parseRecordPath(useLocation().pathname);
  if (!route) return <Navigate replace to="/" />;
  if (route.view === "player") {
    return (
      <ViewBase.Provider value={route.base}>
        <RouteSync {...route} />
        <PageCategory category="Player" />
        <ExtraFilterPredicateProvider>
          <DataAdapterProvider>
            <PlayerDetails />
            <GameRecordTablePlayerView />
          </DataAdapterProvider>
        </ExtraFilterPredicateProvider>
      </ViewBase.Provider>
    );
  }
  return (
    <>
      <RouteSync {...route} />
      <PageCategory category="Listing" />
      <DataAdapterProvider>
        <Home />
      </DataAdapterProvider>
    </>
  );
}
