import dayjs from "dayjs";
import { ReactNode } from "react";
import { DatePicker as MuiDatePicker, type DatePickerProps } from "@mui/x-date-pickers/DatePicker";
import { usePickerContext } from "@mui/x-date-pickers/hooks";
import { useTranslation } from "react-i18next";

function Trigger() {
  const { triggerRef, setOpen, label } = usePickerContext();
  return (
    <span ref={triggerRef} onClick={() => setOpen(true)} style={{ display: "flex", alignItems: "center" }}>
      {label}
    </span>
  );
}

export function DatePicker({
  date = dayjs(),
  onChange,
  min = 0,
  max = dayjs(),
  label = "",
  fullWidth = false,
  size = "medium",
  trigger,
  ...openProps
}: {
  date?: dayjs.ConfigType;
  onChange: (date: dayjs.Dayjs) => void;
  min?: dayjs.ConfigType;
  max?: dayjs.ConfigType;
  label?: string;
  fullWidth?: boolean;
  size?: "medium" | "small";
  trigger?: ReactNode;
} & Pick<DatePickerProps, "open" | "onOpen" | "onClose">) {
  const { t } = useTranslation("form");
  return (
    <MuiDatePicker
      {...openProps}
      closeOnSelect
      label={trigger || t(label)}
      value={dayjs(date)}
      onChange={(value, context) => {
        if (value && !context.validationError) onChange(value);
      }}
      slots={trigger ? { field: Trigger } : undefined}
      slotProps={{
        textField: {
          fullWidth,
          size,
          sx: {
            width: fullWidth ? "100%" : 298,
            maxWidth: "100%",
            "& .MuiPickersOutlinedInput-root": { backgroundColor: "rgba(255, 255, 255, 0.5)" },
          },
        },
        toolbar: { hidden: true },
        calendarHeader: { format: "YYYY - MM" },
      }}
      minDate={dayjs(min)}
      maxDate={dayjs(max)}
    />
  );
}
