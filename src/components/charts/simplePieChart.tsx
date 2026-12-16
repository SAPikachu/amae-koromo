import clsx from "clsx";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Curve,
  LabelList,
  LabelProps,
  Margin,
  ResponsiveContainerProps,
  PieProps,
} from "recharts";
import { useEffect, useMemo, useState } from "react";

const DEFAULT_COLORS = ["#003f5c", "#7a5195", "#ef5675", "#ffa600"];

const getDeltaAngle = (startAngle: number, endAngle: number) => {
  const sign = Math.sign(endAngle - startAngle);
  const deltaAngle = Math.min(Math.abs(endAngle - startAngle), 360);

  return sign * deltaAngle;
};

const RADIAN = Math.PI / 180;

const polarToCartesian = (cx: number, cy: number, radius: number, angle: number) => ({
  x: cx + Math.cos(-RADIAN * angle) * radius,
  y: cy + Math.sin(-RADIAN * angle) * radius,
});

const renderCustomizedLabelFactory =
  ({ lineHeight = 24, innerLabelFontSize = "1rem" }) =>
  (props: LabelProps) => {
    const { value } = props;
    if (!value) {
      return null;
    }
    const lines = value.toString().trim().split("\n");
    if (!props.viewBox || !("cx" in props.viewBox)) return null;
    const { cx, cy, outerRadius, startAngle, endAngle } = props.viewBox;
    const labelAngle = startAngle + getDeltaAngle(startAngle, endAngle) / 2;
    const { x, y } = polarToCartesian(cx, cy, outerRadius / 2, labelAngle);
    const yStart = y - (lines.length - 1) * (lineHeight / 2);
    return (
      <g>
        {lines.map((text, index) => (
          <text
            key={index}
            x={x}
            y={yStart + index * lineHeight}
            stroke="#fff"
            strokeWidth="0.5"
            fill="#fff"
            fontSize={innerLabelFontSize}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {text}
          </text>
        ))}
      </g>
    );
  };

export type PieChartItem = {
  value: number;
  innerLabel?: string;
  outerLabel?: string;
};

function defaultInnerLabel<T extends PieChartItem>(item: T) {
  return item.innerLabel || "";
}
function defaultOuterLabel<T extends PieChartItem>(item: T) {
  return item.outerLabel || "";
}

export default function SimplePieChart<T extends PieChartItem>({
  items,
  innerLabel = defaultInnerLabel,
  hoverInnerLabel,
  outerLabel = defaultOuterLabel,
  outerLabelOffset = 0,
  innerLabelLineHeight = 24,
  startAngle = 0,
  colors = DEFAULT_COLORS,
  innerLabelFontSize = "1rem",
  aspect = 1,
  chartMargin,
  pieProps = {},
  onSelect = undefined,
  ...props
}: {
  items: T[];
  innerLabel?: (item: T) => string;
  hoverInnerLabel?: (item: T) => string;
  outerLabel?: (item: T) => string;
  outerLabelOffset?: number;
  innerLabelLineHeight?: number;
  startAngle?: number;
  colors?: string[];
  innerLabelFontSize?: string;
  aspect?: number;
  chartMargin?: Partial<Margin>;
  pieProps?: Partial<PieProps>;
  onSelect?: ((item: T | null) => void) | undefined;
} & Partial<Omit<ResponsiveContainerProps, "onSelect">>) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selection, setSelection] = useState<T | null>(null);
  const activeIndex = selection && items.includes(selection) ? items.indexOf(selection) : null;
  useEffect(() => {
    if (!onSelect) {
      return;
    }
    onSelect(activeIndex === null ? null : items[activeIndex]);
  }, [onSelect, activeIndex, items]);
  const cells = useMemo(
    () =>
      items.map((_, index) => (
        <Cell
          className={clsx({ selectable: !!onSelect, active: activeIndex === index })}
          fill={colors[index % colors.length]}
          fillOpacity={1}
          key={`cell-${index}`}
          onClick={onSelect ? () => setSelection(index === activeIndex ? null : items[index]) : undefined}
        />
      )),
    [items, colors, activeIndex, onSelect]
  );
  const renderCustomizedLabel = useMemo(
    () => renderCustomizedLabelFactory({ lineHeight: innerLabelLineHeight, innerLabelFontSize }),
    [innerLabelLineHeight, innerLabelFontSize]
  );
  const offset = outerLabelOffset || 20;
  const labelPoint = (entry: { cx: number; cy: number; outerRadius: number; midAngle?: number }) =>
    polarToCartesian(entry.cx, entry.cy, entry.outerRadius + offset, entry.midAngle ?? 0);
  return (
    <ResponsiveContainer width="100%" aspect={aspect} {...props}>
      <PieChart
        margin={chartMargin}
        className={onSelect ? "selectable" + (activeIndex !== null ? " with-active" : "") : ""}
      >
        <Pie
          isAnimationActive={false}
          data={items}
          nameKey="outerLabel"
          dataKey="value"
          onMouseEnter={hoverInnerLabel ? (_, index) => setHoveredIndex(index) : undefined}
          onMouseLeave={hoverInnerLabel ? () => setHoveredIndex(null) : undefined}
          label={({ payload, textAnchor, fill, ...entry }) => {
            const label = outerLabel(payload);
            if (!label) return null;
            return (
              <text {...labelPoint(entry)} textAnchor={textAnchor} fill={fill} className="recharts-pie-label-text">
                {label}
              </text>
            );
          }}
          labelLine={(entry) =>
            entry.payload.outerLabel ? (
              <Curve
                points={[entry.points[0], labelPoint(entry)]}
                stroke={entry.stroke}
                fill="none"
                type="linear"
                className="recharts-pie-label-line"
              />
            ) : (
              <></>
            )
          }
          startAngle={startAngle}
          endAngle={startAngle + 360}
          {...pieProps}
        >
          {cells}
          <LabelList
            valueAccessor={({ payload }, index) =>
              index === hoveredIndex && hoverInnerLabel ? hoverInnerLabel(payload) : innerLabel(payload)
            }
            position="inside"
            content={renderCustomizedLabel}
            {...{ fill: "#fff" }}
          />
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}
