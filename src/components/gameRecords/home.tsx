import { useTranslation } from "react-i18next";

import { FilterPanel } from "./filterPanel";
import { PlayerSearch } from "./playerSearch";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Loadable from "../misc/customizedLoadable";
import { useModel } from "./model";
import Conf from "../../utils/conf";

const GameRecordTableHomeView = Loadable({
  loader: () => import("./tableViews").then((x) => ({ default: x.GameRecordTableHomeView })),
});

export default function Home() {
  const { t } = useTranslation("form");
  const [model] = useModel();
  return (
    <>
      <Typography sx={{ mb: 3, textAlign: "center" }} variant="h4">
        {t("查找玩家")}
      </Typography>
      <Box sx={{ mb: 5 }}>
        <PlayerSearch />
      </Box>
      <Typography sx={{ mb: 3, textAlign: "center" }} variant="h4">
        {t("对局浏览")}
      </Typography>
      <Box sx={{ mb: 5 }}>
        <FilterPanel />
      </Box>
      {(model.type === undefined && model.selectedMode) || Conf.availableModes.length <= 1 ? (
        <GameRecordTableHomeView />
      ) : null}
    </>
  );
}
