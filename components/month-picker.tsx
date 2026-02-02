import { Select, SelectItem } from "@heroui/select";

import { getMonthId } from "@/lib/month";

type MonthPickerProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  isDisabled?: boolean;
};

const months = [
  { value: "01", label: "Jan" },
  { value: "02", label: "Fev" },
  { value: "03", label: "Mar" },
  { value: "04", label: "Abr" },
  { value: "05", label: "Mai" },
  { value: "06", label: "Jun" },
  { value: "07", label: "Jul" },
  { value: "08", label: "Ago" },
  { value: "09", label: "Set" },
  { value: "10", label: "Out" },
  { value: "11", label: "Nov" },
  { value: "12", label: "Dez" },
];

export const MonthPicker = ({
  label,
  value,
  onValueChange,
  className,
  isDisabled,
}: MonthPickerProps) => {
  const fallback = getMonthId();
  const [yearValue, monthValue] = (value || fallback).split("-");
  const safeYear = yearValue || fallback.split("-")[0];
  const safeMonth = monthValue || fallback.split("-")[1];

  const currentYear = new Date().getFullYear();
  const selectedYear = Number(safeYear) || currentYear;
  const startYear = Math.min(currentYear - 5, selectedYear);
  const endYear = Math.max(currentYear + 5, selectedYear);
  const years = Array.from({ length: endYear - startYear + 1 }, (_, index) =>
    String(startYear + index),
  );

  const containerClassName = className
    ? `flex flex-col gap-2 ${className}`
    : "flex flex-col gap-2";

  return (
    <div className={containerClassName}>
      <Select
        isDisabled={isDisabled}
        className="min-w-[160px]"
        label={label}
        selectedKeys={new Set([safeMonth])}
        onSelectionChange={(keys) => {
          const [nextMonth] = Array.from(keys);

          if (!nextMonth) {
            return;
          }

          onValueChange(`${safeYear}-${String(nextMonth)}`);
        }}
      >
        {months.map((month) => (
          <SelectItem key={month.value}>{month.label}</SelectItem>
        ))}
      </Select>
      <Select
        isDisabled={isDisabled}
        className="min-w-[160px]"
        label="Ano"
        selectedKeys={new Set([safeYear])}
        onSelectionChange={(keys) => {
          const [nextYear] = Array.from(keys);

          if (!nextYear) {
            return;
          }

          onValueChange(`${String(nextYear)}-${safeMonth}`);
        }}
      >
        {years.map((year) => (
          <SelectItem key={year}>{year}</SelectItem>
        ))}
      </Select>
    </div>
  );
};
