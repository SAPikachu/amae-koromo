import Star from "@mui/icons-material/Star";
import StarBorder from "@mui/icons-material/StarBorder";
import Button from "@mui/material/Button";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PlayerMetadata } from "../../../data/types";
import { useStarPlayer } from "./starPlayerProvider";

const StarButton = React.memo(function ({ metadata }: { metadata: PlayerMetadata }) {
  const { t } = useTranslation();
  const { isPlayerStarred, starPlayer, unstarPlayer } = useStarPlayer();
  const isStarred = isPlayerStarred(metadata);
  useEffect(() => {
    if (isStarred) starPlayer(metadata);
  }, [metadata, isStarred, starPlayer]);
  return isStarred ? (
    <Button startIcon={<Star />} disableElevation variant="outlined" onClick={() => unstarPlayer(metadata)}>
      {t("已收藏")}
    </Button>
  ) : (
    <Button startIcon={<StarBorder />} onClick={() => starPlayer(metadata)}>
      {t("收藏")}
    </Button>
  );
});
export default StarButton;
