import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { PlayerMetadata, getRankLabelByIndex } from "../../../data/types";
import { formatPercent } from "../../../utils";
import Conf from "../../../utils/conf";
import SimplePieChart from "../../charts/simplePieChart";

const RankRateChart = React.memo(function ({ metadata, aspect = 1 }: { metadata: PlayerMetadata; aspect?: number }) {
  const { i18n } = useTranslation();
  const isDesktop = useMediaQuery(useTheme().breakpoints.up("md"));
  const ranks = useMemo(
    () =>
      metadata.rank_rates.map((rate, index) => ({
        value: rate,
        outerLabel: rate > 0 ? getRankLabelByIndex(index) : "",
        innerLabel: rate > 0 ? formatPercent(rate) : "",
        count: Math.round(rate * metadata.count),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [metadata, i18n.language]
  );
  const startAngle = ranks.filter((x) => x.value > 0).length < 4 ? 45 : 0;
  return (
    <SimplePieChart
      aspect={aspect}
      chartMargin={{ left: 20, right: 20 }}
      items={ranks}
      colors={Conf.rankColors}
      startAngle={startAngle}
      hoverInnerLabel={({ innerLabel, count }) => {
        if (!innerLabel) return "";
        return isDesktop ? `${innerLabel}\n[${count}]` : `[${count}]`;
      }}
    />
  );
});
export default RankRateChart;
