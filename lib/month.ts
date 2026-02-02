export const getMonthId = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

export const getMonthIdFromDate = (date: string) => date.slice(0, 7);

export const getDefaultDateForMonth = (monthId: string) => {
  const [year, month] = monthId.split("-");

  if (!year || !month) {
    return "";
  }

  return `${year}-${month}-01`;
};

export const getMonthStart = (monthId: string) => `${monthId}-01`;

export const getMonthEnd = (monthId: string) => {
  const [year, month] = monthId.split("-").map(Number);

  if (!year || !month) {
    return "";
  }

  const lastDay = new Date(year, month, 0).getDate();

  return `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(
    2,
    "0",
  )}`;
};

export const getDateForMonthDay = (monthId: string, day: number) => {
  const [year, month] = monthId.split("-").map(Number);

  if (!year || !month || !day) {
    return "";
  }

  const lastDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(day, 1), lastDay);

  return `${year}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(
    2,
    "0",
  )}`;
};

export const getDayFromDate = (date: string) => {
  const parts = date.split("-");

  if (parts.length !== 3) {
    return null;
  }

  const day = Number(parts[2]);

  return Number.isNaN(day) ? null : day;
};

export const getMonthsBetween = (startMonth: string, endMonth: string) => {
  const [startYear, startMonthIndex] = startMonth.split("-").map(Number);
  const [endYear, endMonthIndex] = endMonth.split("-").map(Number);

  if (!startYear || !startMonthIndex || !endYear || !endMonthIndex) {
    return [];
  }

  const result: string[] = [];
  const current = new Date(startYear, startMonthIndex - 1, 1);
  const end = new Date(endYear, endMonthIndex - 1, 1);

  while (current <= end) {
    result.push(getMonthId(current));
    current.setMonth(current.getMonth() + 1);
  }

  return result;
};
