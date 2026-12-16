import { lazy, Suspense, useCallback, useEffect, useState } from "react";

import { useTranslation } from "react-i18next";

import { useModel } from "./model";
import dayjs from "dayjs";
import { ModeSelector } from "./modeSelector";
import Conf from "../../utils/conf";
import { GameMode } from "../../data/types";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";

const DEFAULT_DATE = dayjs().startOf("day");
const DatePicker = lazy(() => import("../form/datePicker").then(({ DatePicker }) => ({ default: DatePicker })));

function ListingDatePicker({ date, onChange }: { date: dayjs.Dayjs; onChange: (date: dayjs.Dayjs) => void }) {
  const { t } = useTranslation("form");
  const [loaded, setLoaded] = useState(document.readyState === "complete");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onLoad = () => setLoaded(true);
    if (document.readyState === "complete") return onLoad();
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);

  // Preserve the field's size and honor clicks while the calendar chunk is in flight.
  const placeholder = (
    <TextField
      fullWidth
      label={t("日期")}
      value={date.format("YYYY-MM-DD")}
      slotProps={{ htmlInput: { readOnly: true, "aria-haspopup": "dialog" } }}
      onClick={() => setOpen(true)}
      onKeyDown={(event) => {
        if (["Enter", " ", "ArrowDown"].includes(event.key)) {
          event.preventDefault();
          setOpen(true);
        }
      }}
    />
  );
  if (!loaded && !open) return placeholder;
  return (
    <Suspense fallback={placeholder}>
      <DatePicker
        fullWidth
        label="日期"
        min={Conf.dateMin}
        date={date}
        onChange={onChange}
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
      />
    </Suspense>
  );
}

export function FilterPanel() {
  const [model, updateModel] = useModel();
  const setMode = useCallback((mode: GameMode[]) => updateModel({ selectedMode: mode[0] || null }), [updateModel]);
  const setDate = useCallback(
    (date: dayjs.ConfigType) => updateModel({ date: date ? dayjs(date).startOf("day") : date }),
    [updateModel]
  );
  if (model.type !== undefined) {
    return null;
  }
  return (
    <>
      <ListingDatePicker date={model.date ? dayjs(model.date) : DEFAULT_DATE} onChange={setDate} />
      {Conf.availableModes.length > 1 && (
        <Box sx={{ mt: 1 }}>
          <ModeSelector mode={model.selectedMode ? [model.selectedMode] : []} onChange={setMode} />
        </Box>
      )}
    </>
  );
}
