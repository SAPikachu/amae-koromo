import PieChartRounded from "@mui/icons-material/PieChartRounded";
import ReadMore from "@mui/icons-material/ReadMore";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import type { TypographyProps } from "@mui/material";
import React from "react";
import { useTranslation } from "react-i18next";

import { GameRecord, PlayerRecord, getLevelTag } from "../../data/types";
import Conf from "../../utils/conf";
import { useGameLinkActions } from "./gameLinkActions";
import { generatePlayerPathById } from "./routeUtils";

export const Player = React.memo(function ({
  player,
  game,
  hideDetailIcon,
  showAiReviewIcon,
  maskedGameLink,
  color,
  sx,
  ...props
}: {
  player: PlayerRecord;
  game: GameRecord;
  hideDetailIcon?: boolean;
  showAiReviewIcon?: boolean;
  maskedGameLink?: boolean;
} & TypographyProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { open } = useGameLinkActions();
  const { nickname, level, score, accountId } = player;
  const isTop = GameRecord.getRankIndexByPlayer(game, player) === 0;
  return (
    <Typography
      sx={[
        {
          color: color || theme.palette.info.main,
          fontWeight: isTop ? "bold" : "normal",
          display: "inline-flex",
          alignItems: "center",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      variant="body2"
      component="span"
      {...props}
    >
      <Link
        sx={{ display: "block" }}
        href={maskedGameLink || !game.uuid || game._masked ? "#" : GameRecord.getRecordLink(game, player)}
        onClick={(e) => {
          e.preventDefault();
          open(player, game);
        }}
        title={t("查看牌谱")}
        target="_blank"
        rel="noopener noreferrer"
        color="inherit"
      >
        [{getLevelTag(level)}] {nickname} {score !== undefined && `[${score}]`}
      </Link>
      {!hideDetailIcon && (
        <Link
          sx={{ display: "block" }}
          className="detail-link"
          title={t("玩家详细")}
          href={generatePlayerPathById(accountId)}
          color="inherit"
        >
          <ReadMore fontSize="small" sx={{ ml: 1, display: "block" }} />
        </Link>
      )}
      {Conf.features.aiReview && game.uuid && showAiReviewIcon && (
        <Link
          sx={{ display: "block" }}
          className="detail-link"
          title={t("AI 检讨")}
          target="_blank"
          rel="noopener noreferrer"
          href={`${t("https://mjai.ekyu.moe/zh-cn.html")}?url=${encodeURIComponent(
            GameRecord.getRecordLink(game, player)
          )}`}
          color="inherit"
        >
          <PieChartRounded fontSize="small" sx={{ ml: 1, display: "block" }} />
        </Link>
      )}
    </Typography>
  );
});
