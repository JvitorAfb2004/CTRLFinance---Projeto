type InstallmentResult = {
  referenceMonth: string;
  installmentNumber: number;
  installmentsTotal: number;
  amount: number;
};

const toMonthId = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

export const addMonths = (monthId: string, offset: number) => {
  const [year, month] = monthId.split("-").map(Number);

  if (!year || !month) {
    return monthId;
  }

  const date = new Date(year, month - 1 + offset, 1);

  return toMonthId(date);
};

export const buildInstallments = (
  totalAmount: number,
  installments: number,
  firstReferenceMonth: string,
) => {
  const totalInCents = Math.round(totalAmount * 100);
  const base = Math.floor(totalInCents / installments);
  const remainder = totalInCents - base * installments;
  const result: InstallmentResult[] = [];

  for (let index = 0; index < installments; index += 1) {
    const cents = base + (index === installments - 1 ? remainder : 0);
    const amount = Number((cents / 100).toFixed(2));

    result.push({
      referenceMonth: addMonths(firstReferenceMonth, index),
      installmentNumber: index + 1,
      installmentsTotal: installments,
      amount,
    });
  }

  return result;
};
