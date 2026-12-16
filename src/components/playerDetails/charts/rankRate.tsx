import React from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, LabelList, Curve } from "recharts";

import { PlayerMetadata, getRankLabelByIndex } from "../../../data/types";
import { useMemo } from "react";
import { formatPercent } from "../../../utils/index";
import Conf from "../../../utils/conf";
import { useTranslation } from "react-i18next";

const CELLS = Conf.rankColors.map((color) => <Cell fill={color} key={color} />);

const RankRateChart = React.memo(function ({ metadata, aspect = 1 }: { metadata: PlayerMetadata; aspect?: number }) {
  const { i18n } = useTranslation();
  const ranks = useMemo(
    () => metadata.rank_rates.map((x, index) => ({ label: getRankLabelByIndex(index), rate: x })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [metadata, i18n.language]
  );
  const startAngle = ranks.filter((x) => x.rate > 0).length < 4 ? 45 : 0;
  return (
    <ResponsiveContainer width="100%" aspect={aspect}>
      <PieChart margin={{ left: 20, right: 20 }}>
        <Pie
          isAnimationActive={false}
          data={ranks}
          label={({ payload }) => (payload.rate > 0 ? payload.label : null)}
          labelLine={({ payload, points, stroke }) =>
            payload.rate > 0 ? (
              <Curve points={points} stroke={stroke} fill="none" type="linear" className="recharts-pie-label-line" />
            ) : (
              <></>
            )
          }
          nameKey="label"
          dataKey="rate"
          startAngle={startAngle}
          endAngle={startAngle + 360}
        >
          {CELLS}
          <LabelList dataKey="rate" formatter={formatPercent} position="inside" fill="#fff" stroke="#fff" />
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
});
export default RankRateChart;
