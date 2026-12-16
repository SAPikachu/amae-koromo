import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { tooltipClasses } from "@mui/material/Tooltip";
import { styled, useTheme } from "@mui/material/styles";
import type { TooltipProps, TypographyProps } from "@mui/material";
import useMediaQuery from "@mui/material/useMediaQuery";
import React, { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export const StatTooltip = styled(({ className, ...props }: TooltipProps) => {
  const theme = useTheme();
  const matches = useMediaQuery(theme.breakpoints.up("md"));
  return <Tooltip placement={matches ? "bottom" : "bottom-end"} {...props} classes={{ popper: className }} />;
})(({ theme }) => ({
  [`& .${tooltipClasses.tooltip}.${tooltipClasses.tooltip}.${tooltipClasses.tooltip}.${tooltipClasses.tooltip}`]: {
    textAlign: "center",
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(1),

    "&, & *": {
      userSelect: "none",
    },
  },
}));

export const StatList = styled(Box)(({ theme }) => ({
  display: "grid",
  justifyContent: "space-between",
  gridGap: theme.spacing(1.5),
  gridTemplateColumns: "1fr",
  "&, & *": {
    userSelect: "none",
  },
  [theme.breakpoints.down("sm")]: {
    gridGap: theme.spacing(0.5),
    "& > div": {
      borderBottom: `1px dashed ${theme.palette.grey[500]}`,
      paddingBottom: theme.spacing(0.5),
    },
  },
  "&:not(.mobile-1col)": {
    [theme.breakpoints.down("sm") + " and (min-width: 410px)"]: {
      gridTemplateColumns: "repeat(2, min-content)",

      ".lang-en &, .lang-ko &": {
        gridTemplateColumns: "1fr",
      },
    },
    [theme.breakpoints.down("sm") + " and (min-width: 440px)"]: {
      ".lang-ko &": {
        gridTemplateColumns: "repeat(2, min-content)",
      },
    },
    [theme.breakpoints.down("sm") + " and (min-width: 480px)"]: {
      ".lang-en &": {
        gridTemplateColumns: "repeat(2, min-content)",
      },
    },
  },
  [theme.breakpoints.up("sm")]: {
    gridTemplateColumns: "repeat(2, min-content)",
  },
  "@media (min-width: 767px)": {
    gridTemplateColumns: "repeat(3, min-content)",
    ".lang-en &, .lang-ko &": {
      gridTemplateColumns: "repeat(2, min-content)",
    },
  },
  [theme.breakpoints.up("lg")]: {
    ".lang-en &, .lang-ko &": {
      gridTemplateColumns: "repeat(3, min-content)",
    },
  },
}));

const StatItem = React.memo(function ({
  label,
  description = "",
  i18nNamespace,
  children,
  valueProps = {},
  extraTip,
}: {
  label: string;
  description?: ReactNode;
  i18nNamespace?: string[];
  children: React.ReactNode;
  valueProps?: TypographyProps;
  extraTip?: ReactNode;
}) {
  const { t } = useTranslation(i18nNamespace);
  const translatedTip =
    (description ? (typeof description === "string" ? t(description).toString() : description) : "") || "";
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
      <Typography sx={{ lineHeight: "1.25", mr: [1, 2], textOverflow: "initial" }} variant="subtitle2" noWrap>
        {t(label)}
      </Typography>
      <StatTooltip
        title={
          !translatedTip && !extraTip ? (
            ""
          ) : (
            <Box sx={{ padding: 1 }}>
              {translatedTip && typeof translatedTip === "string" ? (
                <Box sx={{ whiteSpace: "pre-wrap" }}>{translatedTip}</Box>
              ) : (
                translatedTip
              )}
              {extraTip}
            </Box>
          )
        }
        arrow
      >
        <Typography
          variant="body2"
          noWrap
          {...valueProps}
          sx={[
            { lineHeight: "1.25", textAlign: "right" },
            ...(Array.isArray(valueProps.sx) ? valueProps.sx : [valueProps.sx]),
          ]}
        >
          {children}
        </Typography>
      </StatTooltip>
    </Box>
  );
});
export default StatItem;
