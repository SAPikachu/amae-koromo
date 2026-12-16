import { useCallback } from "react";
import { useModel } from "../gameRecords/model";
import { ModeSelector } from "../gameRecords/modeSelector";
import { GameMode } from "../../data/types";
import { savePlayerPreference } from "../../utils/preference";
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import ExtraSettings from "./extraSettings";
import DateRangeSetting from "./dateRangeSetting";
import Conf from "../../utils/conf";

const SettingContainer = styled(Box)(({ theme }) => ({
  display: "flex",
  [theme.breakpoints.down("md")]: {
    alignItems: "center",
    flexDirection: "column",
  },
  [theme.breakpoints.up("md")]: {
    justifyContent: "space-between",
    alignItems: "center",
  },

  "& > .MuiFormControl-root": {
    display: "flex",
  },
}));

export default function PlayerDetailsSettings({ showLevel = false, availableModes = [] as GameMode[] }) {
  const [model, updateModel] = useModel();
  const setSelectedMode = useCallback(
    (mode: GameMode[]) => {
      if (mode.length && model.type === "player") {
        savePlayerPreference("modePreference", model.playerId, mode);
      }
      updateModel({ type: "player", selectedModes: mode });
    },
    [model, updateModel]
  );
  if (model.type !== "player") {
    return null;
  }
  return (
    <SettingContainer
      sx={{
        mt: 3,
        visibility: model.selectedModes.length >= 1 || Conf.availableModes.length <= 1 ? "visible" : "hidden",
      }}
    >
      <DateRangeSetting
        start={model.startDate || null}
        end={model.endDate || null}
        limit={model.limit || null}
        isThrone={model.selectedModes?.some((x) =>
          [GameMode.王座, GameMode.王东, GameMode.三王座, GameMode.三王东].includes(x)
        )}
        onSelectDate={(start, end) =>
          updateModel({
            type: "player",
            playerId: model.playerId,
            startDate: start,
            endDate: end,
            limit: null,
          })
        }
        onSelectLimit={(limit) =>
          updateModel({
            type: "player",
            playerId: model.playerId,
            startDate: null,
            endDate: null,
            limit,
          })
        }
      />
      {showLevel && availableModes.length > 0 && (
        <ModeSelector
          type="checkbox"
          mode={model.selectedModes}
          onChange={setSelectedMode}
          availableModes={availableModes}
          i18nNamespace="gameModeShort"
        />
      )}
      <ExtraSettings />
    </SettingContainer>
  );
}
