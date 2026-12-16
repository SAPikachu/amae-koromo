import { Route, Routes as RouterRoutes } from "react-router";
import Loadable from "../misc/customizedLoadable";
import GameRecords from "../gameRecords";
import { PageCategory } from "../misc/tracker";
import Conf from "../../utils/conf";

const Ranking = Loadable({
  loader: () => import("../ranking"),
});
const Statistics = Loadable({
  loader: () => import("../statistics"),
});
const RecentHighlight = Loadable({
  loader: () => import("../recentHighlight"),
});
const ContestTools = Loadable({
  loader: () => import("../contestTools"),
});
export function Routes() {
  return (
    <RouterRoutes>
      <Route
        path="/ranking/*"
        element={
          <>
            <PageCategory category="Ranking" />
            <Ranking />
          </>
        }
      />
      <Route
        path="/statistics/*"
        element={
          <>
            <PageCategory category="Statistics" />
            <Statistics />
          </>
        }
      />
      <Route
        path="/highlight/*"
        element={
          <>
            <PageCategory category="RecentHighlight" />
            <RecentHighlight />
          </>
        }
      />
      {Conf.features.contestTools ? <Route path="/contest-tools/*" element={<ContestTools />} /> : null}
      <Route path="/*" element={<GameRecords />} />
    </RouterRoutes>
  );
}
