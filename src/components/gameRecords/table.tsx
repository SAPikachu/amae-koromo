import React, { useCallback, useEffect, useMemo } from "react";
import { ColumnProps, Table } from "react-virtualized";
import clsx from "clsx";

import { useDataAdapter } from "./dataAdapterProvider";
import { triggerRelayout, useIsMobile } from "../../utils/index";
import Loading from "../misc/loading";
import { useTranslation } from "react-i18next";
import { TableColumnDef } from "./columns";
import Box from "@mui/material/Box";
import { styled, useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";

export { Column } from "react-virtualized";

const StyledTableContainer = styled(Box)(({ theme }) => ({
  ...theme.typography.body2,

  [theme.breakpoints.down("sm")]: {
    ".MuiBox-root, .MuiTypography-root, .ReactVirtualized__Table__rowColumn, .ReactVirtualized__Table__headerColumn": {
      fontSize: "0.85rem",
      margin: "0 2px",
    },
  },
}));

export default function GameRecordTable({ columns }: { columns: TableColumnDef[] }) {
  useTranslation();
  const data = useDataAdapter();
  const [container, setContainer] = React.useState<HTMLDivElement | null>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(container);
    return () => observer.disconnect();
  }, [container]);
  const rowGetter = useCallback(({ index }: { index: number }) => data.getItem(index), [data]);
  const getRowClassName = useCallback(
    ({ index }: { index: number }) =>
      index >= 0 ? clsx({ loading: !data.isItemLoaded(index), even: (index & 1) === 0 }) : "",
    [data]
  );
  const noRowsRenderer = useCallback(() => (data.hasCount() ? null : <Loading />), [data]);
  const unfilteredCount = data.getUnfilteredCount();
  const shouldTriggerLayout = !!unfilteredCount;
  const isMobile = useIsMobile();
  const theme = useTheme();
  const isMd = useMediaQuery(theme.breakpoints.up("md"));
  useEffect(() => {
    triggerRelayout();
  }, [shouldTriggerLayout]);
  const memoColumns = useMemo(
    () =>
      columns
        .map((x) => x())
        .filter((x) => x)
        .map((x) => {
          if (!isMobile) {
            return x;
          }
          const props = x && (x.props as unknown as ColumnProps);
          if (!props) {
            return x;
          }
          if (props.columnData?.mobileProps) {
            return React.cloneElement(x, { ...props, ...props.columnData?.mobileProps });
          }
          return x;
        }),
    [columns, isMobile]
  );
  if (data.hasCount() && !data.getCount()) {
    return <></>;
  }
  return (
    <StyledTableContainer ref={setContainer}>
      {width > 0 && (
        <Table
          scrollElement="window"
          rowCount={data.getCount()}
          rowGetter={rowGetter}
          rowHeight={isMd ? 70 : !isMobile ? 140 : 100}
          headerHeight={50}
          width={width}
          rowClassName={getRowClassName}
          noRowsRenderer={noRowsRenderer}
        >
          {memoColumns}
        </Table>
      )}
    </StyledTableContainer>
  );
}
