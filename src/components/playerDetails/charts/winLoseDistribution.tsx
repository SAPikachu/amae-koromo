import { PlayerExtendedStats, PlayerMetadata } from "../../../data/types";
import SimplePieChart, { PieChartItem } from "../../charts/simplePieChart";
import { formatPercent, sum } from "../../../utils";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";

function buildItems(counts: number[], labels: string[]): PieChartItem[] {
  const items = counts.map((value, index) => ({ value, outerLabel: labels[index] })).filter((item) => item.value > 0);
  const total = sum(items.map((item) => item.value));
  return items.map((item) => ({ ...item, innerLabel: formatPercent(item.value / total) }));
}

const WinLoseDistribution = React.memo(function ({ stats }: { stats: PlayerExtendedStats; metadata: PlayerMetadata }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const charts = useMemo(() => {
    // A single deal-in can have multiple winners, so count hands separately.
    const dealIns = Math.round(stats.count * stats.放铳率);
    const riichi = Math.round(dealIns * (stats.放铳时立直率 || 0));
    const open = Math.round(dealIns * (stats.放铳时副露率 || 0));
    const winLabels = ["立直", "副露", "默听"];
    return [
      { title: "和牌时", items: buildItems([stats.立直和了, stats.副露和了, stats.默听和了], winLabels) },
      { title: "放铳时", items: buildItems([riichi, open, dealIns - riichi - open], ["立直", "副露", "门清"]) },
      { title: "放铳至", items: buildItems([stats.放铳至立直, stats.放铳至副露, stats.放铳至默听], winLabels) },
    ];
  }, [stats]);
  return (
    <Box
      sx={{
        display: "grid",
        width: "100%",
        gridTemplateColumns: ["1fr", "1fr", "1fr 1fr", "1fr 1fr 1fr"],
        gridColumnGap: theme.spacing(2),
        "& > .MuiBox-root": {
          maxWidth: 480,
          width: "100%",
          justifySelf: "center",
          overflow: "hidden",
        },
      }}
    >
      {charts.map(({ title, items }) => (
        <Box key={title}>
          <Typography sx={{ textAlign: "center" }} variant="subtitle1">
            {t(title)}
          </Typography>
          <SimplePieChart
            aspect={4 / 3}
            items={items}
            startAngle={-45}
            innerLabelFontSize="0.85rem"
            outerLabelOffset={10}
            outerLabel={(x) => t(x.outerLabel || "")}
            hoverInnerLabel={({ value }) => `[${value}]`}
          />
        </Box>
      ))}
    </Box>
  );
});
export default WinLoseDistribution;
