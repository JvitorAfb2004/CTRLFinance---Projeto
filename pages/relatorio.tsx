import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Button } from "@heroui/button";
import { Chip } from "@heroui/chip";
import { Divider } from "@heroui/divider";
import { DatePicker } from "@heroui/date-picker";
import { Tabs, Tab } from "@heroui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/table";
import { Skeleton } from "@heroui/skeleton";
import { Alert } from "@heroui/alert";
import { parseDate } from "@internationalized/date";

import DefaultLayout from "@/layouts/default";
import { AuthGuard } from "@/components/auth-guard";
import { MonthPicker } from "@/components/month-picker";
import { PieChart } from "@/components/pie-chart";
import { useAuth } from "@/contexts/auth-context";
import { useManagement } from "@/contexts/management-context";
import { db } from "@/lib/firebase";
import { formatCurrency } from "@/lib/format";
import {
  getDateForMonthDay,
  getDayFromDate,
  getMonthEnd,
  getMonthId,
  getMonthIdFromDate,
  getMonthStart,
  getMonthsBetween,
} from "@/lib/month";
import { CardInstallment, Expense, Income } from "@/types/finance";

type Mode = "month" | "range";

const normalizeDateString = (value: string) => {
  if (!value) {
    return "";
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) {
    const [, partA, partB, year] = match;
    const first = Number(partA);
    const second = Number(partB);
    const isMonthFirst = first <= 12 && second > 12;
    const isDayFirst = first > 12 && second <= 12;
    const month = isMonthFirst ? partA : partB;
    const day = isMonthFirst ? partB : partA;

    if (isDayFirst) {
      return `${year}-${partB}-${partA}`;
    }

    return `${year}-${month}-${day}`;
  }
  return value;
};

const safeParseDate = (value: string) => {
  const normalized = normalizeDateString(value);
  if (!normalized) {
    return null;
  }
  try {
    return parseDate(normalized);
  } catch (err) {
    return null;
  }
};

const groupByCategory = (
  items: Array<{ category?: string | null; value: number }>,
) => {
  const map = items.reduce<Record<string, number>>((acc, item) => {
    const key = item.category?.trim() || "Sem categoria";

    acc[key] = (acc[key] || 0) + item.value;

    return acc;
  }, {});

  return Object.entries(map)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
};

const expandFixed = <T extends Income | Expense>(
  fixedItems: T[],
  months: string[],
  overrideMap: Map<string, T>,
) => {
  const result: T[] = [];

  fixedItems.forEach((item) => {
    const start = item.fixedStartMonth || item.referenceMonth;
    months
      .filter((month) => month >= start)
      .forEach((month) => {
        const key = `${item.id}:${month}`;
        if (overrideMap.has(key)) {
          return;
        }
        const dueDay = item.dueDay ?? getDayFromDate(item.dueDate) ?? 1;
        const dueDate = getDateForMonthDay(month, dueDay);
        result.push({
          ...item,
          referenceMonth: month,
          dueDate,
        });
      });
  });

  return result;
};

export default function RelatorioPage() {
  const { user } = useAuth();
  const { unlockedManagementId } = useManagement();
  const [mode, setMode] = useState<Mode>("month");
  const [month, setMonth] = useState(getMonthId());
  const [startDate, setStartDate] = useState(getMonthStart(getMonthId()));
  const [endDate, setEndDate] = useState(getMonthEnd(getMonthId()));
  const normalizedStartDate = useMemo(
    () => normalizeDateString(startDate),
    [startDate],
  );
  const normalizedEndDate = useMemo(
    () => normalizeDateString(endDate),
    [endDate],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [incomes, setIncomes] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [installments, setInstallments] = useState<CardInstallment[]>([]);

  const handleGenerate = useCallback(async () => {
    if (!user || !unlockedManagementId) {
      return;
    }

    setError("");

    if (mode === "range" && (!normalizedStartDate || !normalizedEndDate)) {
      setError("Informe data inicial e final.");

      return;
    }

    if (mode === "range" && normalizedStartDate > normalizedEndDate) {
      setError("A data inicial deve ser menor que a final.");

      return;
    }

    setLoading(true);

    try {
      const baseIncomesQuery = query(
        collection(db, "incomes"),
        where("userId", "==", user.uid),
        where("managementAccountId", "==", unlockedManagementId),
      );
      const baseExpensesQuery = query(
        collection(db, "expenses"),
        where("userId", "==", user.uid),
        where("managementAccountId", "==", unlockedManagementId),
      );
      const baseInstallmentsQuery = query(
        collection(db, "cardInstallments"),
        where("userId", "==", user.uid),
        where("managementAccountId", "==", unlockedManagementId),
      );

      const incomesQuery =
        mode === "month"
          ? query(baseIncomesQuery, where("referenceMonth", "==", month))
          : baseIncomesQuery;

      const expensesQuery =
        mode === "month"
          ? query(baseExpensesQuery, where("referenceMonth", "==", month))
          : baseExpensesQuery;

      const startMonth =
        mode === "month" ? month : getMonthIdFromDate(normalizedStartDate);
      const endMonth =
        mode === "month" ? month : getMonthIdFromDate(normalizedEndDate);
      const months = getMonthsBetween(startMonth, endMonth);

      const installmentsQuery =
        mode === "month"
          ? query(baseInstallmentsQuery, where("referenceMonth", "==", month))
          : baseInstallmentsQuery;

      const fixedIncomesQuery = query(
        collection(db, "incomes"),
        where("userId", "==", user.uid),
        where("managementAccountId", "==", unlockedManagementId),
        where("isFixed", "==", true),
      );
      const fixedExpensesQuery = query(
        collection(db, "expenses"),
        where("userId", "==", user.uid),
        where("managementAccountId", "==", unlockedManagementId),
        where("isFixed", "==", true),
      );

      const [
        incomeSnap,
        expenseSnap,
        installmentSnap,
        fixedIncomeSnap,
        fixedExpenseSnap,
      ] = await Promise.all([
        getDocs(incomesQuery),
        getDocs(expensesQuery),
        getDocs(installmentsQuery),
        getDocs(fixedIncomesQuery),
        getDocs(fixedExpensesQuery),
      ]);

      const nextIncomes = incomeSnap.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<Income, "id">),
        id: docSnap.id,
      }));
      const nextExpenses = expenseSnap.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<Expense, "id">),
        id: docSnap.id,
      }));
      const nextInstallments = installmentSnap.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<CardInstallment, "id">),
        id: docSnap.id,
      }));
      const fixedIncomes = fixedIncomeSnap.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<Income, "id">),
        id: docSnap.id,
      }));
      const fixedExpenses = fixedExpenseSnap.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<Expense, "id">),
        id: docSnap.id,
      }));

      const filteredIncomes =
        mode === "range"
          ? nextIncomes.filter(
              (item) =>
                item.dueDate >= normalizedStartDate &&
                item.dueDate <= normalizedEndDate,
            )
          : nextIncomes;
      const filteredExpenses =
        mode === "range"
          ? nextExpenses.filter(
              (item) =>
                item.dueDate >= normalizedStartDate &&
                item.dueDate <= normalizedEndDate,
            )
          : nextExpenses;
      const filteredInstallments =
        mode === "range"
          ? nextInstallments.filter(
              (item) =>
                item.referenceMonth >= startMonth &&
                item.referenceMonth <= endMonth,
            )
          : nextInstallments;

      const incomeOverrides = new Map<string, Income>();
      const expenseOverrides = new Map<string, Expense>();

      filteredIncomes.forEach((item) => {
        if (item.fixedParentId) {
          incomeOverrides.set(`${item.fixedParentId}:${item.referenceMonth}`, item);
        }
      });
      filteredExpenses.forEach((item) => {
        if (item.fixedParentId) {
          expenseOverrides.set(
            `${item.fixedParentId}:${item.referenceMonth}`,
            item,
          );
        }
      });

      const expandedIncomes = expandFixed(fixedIncomes, months, incomeOverrides);
      const expandedExpenses = expandFixed(fixedExpenses, months, expenseOverrides);

      const mergedIncomes = [
        ...filteredIncomes.filter((item) => !item.isFixed),
        ...expandedIncomes,
      ];
      const mergedExpenses = [
        ...filteredExpenses.filter((item) => !item.isFixed),
        ...expandedExpenses,
      ];

      mergedIncomes.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      mergedExpenses.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      filteredInstallments.sort((a, b) =>
        a.referenceMonth.localeCompare(b.referenceMonth),
      );

      setIncomes(mergedIncomes);
      setExpenses(mergedExpenses);
      setInstallments(filteredInstallments);
    } catch (err) {
      setError("Não foi possível gerar o relatório.");
    } finally {
      setLoading(false);
    }
  }, [user, unlockedManagementId, mode, month, normalizedStartDate, normalizedEndDate]);

  useEffect(() => {
    if (user && unlockedManagementId) {
      handleGenerate();
    }
  }, [user, unlockedManagementId, handleGenerate]);

  const totals = useMemo(() => {
    const incomePlanned = incomes.reduce(
      (acc, item) => acc + (item.amountPlanned || 0),
      0,
    );
    const incomeReceived = incomes.reduce(
      (acc, item) => acc + (item.amountReceived || 0),
      0,
    );
    const expensePlanned = expenses.reduce(
      (acc, item) => acc + (item.amountPlanned || 0),
      0,
    );
    const expensePaid = expenses.reduce(
      (acc, item) => acc + (item.amountPaid || 0),
      0,
    );
    const cardDue = installments.reduce(
      (acc, item) => acc + (item.amount || 0),
      0,
    );
    const cardPaid = installments
      .filter((item) => item.status === "PAID")
      .reduce((acc, item) => acc + (item.amount || 0), 0);

    return {
      incomePlanned,
      incomeReceived,
      expensePlanned,
      expensePaid,
      cardDue,
      cardPaid,
      balancePlanned: incomePlanned - (expensePlanned + cardDue),
      balanceReal: incomeReceived - (expensePaid + cardPaid),
    };
  }, [expenses, incomes, installments]);

  const incomeByCategory = useMemo(
    () =>
      groupByCategory(
        incomes.map((item) => ({
          category: item.category,
          value: item.amountPlanned || 0,
        })),
      ),
    [incomes],
  );

  const expenseByCategory = useMemo(
    () =>
      groupByCategory(
        expenses.map((item) => ({
          category: item.category,
          value: item.amountPlanned || 0,
        })),
      ),
    [expenses],
  );

  const rangeStartMonth =
    mode === "month" ? month : getMonthIdFromDate(normalizedStartDate);
  const rangeEndMonth =
    mode === "month" ? month : getMonthIdFromDate(normalizedEndDate);
  const months = getMonthsBetween(rangeStartMonth, rangeEndMonth);

  const monthlyTotals = months.map((monthId) => {
    const income = incomes
      .filter((item) => item.referenceMonth === monthId)
      .reduce((acc, item) => acc + (item.amountPlanned || 0), 0);
    const expense = expenses
      .filter((item) => item.referenceMonth === monthId)
      .reduce((acc, item) => acc + (item.amountPlanned || 0), 0);
    const card = installments
      .filter((item) => item.referenceMonth === monthId)
      .reduce((acc, item) => acc + (item.amount || 0), 0);
    const balance = income - (expense + card);

    return { month: monthId, income, expense, card, balance };
  });

  const maxBalance = Math.max(
    ...monthlyTotals.map((item) => Math.abs(item.balance)),
    1,
  );

  const latestMonth = monthlyTotals[monthlyTotals.length - 1];
  const previousMonth = monthlyTotals[monthlyTotals.length - 2];
  const balanceDelta =
    latestMonth && previousMonth
      ? latestMonth.balance - previousMonth.balance
      : null;
  const deltaPercent =
    balanceDelta !== null && previousMonth && previousMonth.balance !== 0
      ? (balanceDelta / Math.abs(previousMonth.balance)) * 100
      : null;

  const pieSegments = [
    { label: "Entradas", value: totals.incomePlanned, color: "#10b981" },
    { label: "Saídas", value: totals.expensePlanned, color: "#f43f5e" },
    { label: "Cartão", value: totals.cardDue, color: "#f59e0b" },
  ];

  return (
    <DefaultLayout>
      <AuthGuard>
        <section className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black tracking-tight md:text-4xl">
                Relatório completo
              </h1>
            </div>
            <Button
              className="bg-foreground text-background"
              radius="full"
              onPress={handleGenerate}
            >
              Gerar relatório
            </Button>
          </div>

          {!unlockedManagementId ? (
            <Alert color="warning">
              Selecione e desbloqueie uma conta de gestão para gerar o relatório.
            </Alert>
          ) : null}

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-sm font-semibold text-default-500">
                Intervalo
              </span>
              <Tabs
                aria-label="Filtro"
                classNames={{
                  tabList: "bg-default-100",
                  cursor: "bg-foreground",
                  tab: "text-default-500 data-[selected=true]:text-white",
                  tabContent: "group-data-[selected=true]:text-white",
                }}
                selectedKey={mode}
                variant="solid"
                onSelectionChange={(key) => {
                  const nextMode = key as Mode;

                  setMode(nextMode);
                  if (nextMode === "month") {
                    setStartDate(getMonthStart(month));
                    setEndDate(getMonthEnd(month));
                  }
                }}
              >
                <Tab key="month" title="Mês" />
                <Tab key="range" title="Período" />
              </Tabs>
            </CardHeader>
            <CardBody className="grid gap-4 md:grid-cols-3">
              {mode === "month" ? (
                <MonthPicker
                  label="Mês"
                  value={month}
                  onValueChange={(value) => {
                    setMonth(value);
                    setStartDate(getMonthStart(value));
                    setEndDate(getMonthEnd(value));
                  }}
                />
              ) : (
                <>
                  <DatePicker
                    label="Data inicial"
                    value={safeParseDate(normalizedStartDate)}
                    onChange={(value) =>
                      setStartDate(
                        value ? normalizeDateString(value.toString()) : "",
                      )
                    }
                  />
                  <DatePicker
                    label="Data final"
                    value={safeParseDate(normalizedEndDate)}
                    onChange={(value) =>
                      setEndDate(
                        value ? normalizeDateString(value.toString()) : "",
                      )
                    }
                  />
                </>
              )}
              {error ? (
                <div className="md:col-span-3">
                  <Alert color="danger">{error}</Alert>
                </div>
              ) : null}
              <div className="md:col-span-3 text-xs text-default-500">
                Cartões são calculados pelo mês de referência da parcela.
              </div>
            </CardBody>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Entradas
              </CardHeader>
              <CardBody className="gap-3">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-6 w-3/4 rounded-full" />
                    <Skeleton className="h-6 w-2/3 rounded-full" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Previsto</span>
                      <span className="text-xl font-semibold text-emerald-600">
                        {formatCurrency(totals.incomePlanned)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Recebido</span>
                      <span className="text-xl font-semibold text-emerald-600">
                        {formatCurrency(totals.incomeReceived)}
                      </span>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Saídas
              </CardHeader>
              <CardBody className="gap-3">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-6 w-3/4 rounded-full" />
                    <Skeleton className="h-6 w-2/3 rounded-full" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Previsto</span>
                      <span className="text-xl font-semibold text-rose-600">
                        {formatCurrency(totals.expensePlanned)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Pago</span>
                      <span className="text-xl font-semibold text-rose-600">
                        {formatCurrency(totals.expensePaid)}
                      </span>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Cartão
              </CardHeader>
              <CardBody className="gap-3">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-6 w-3/4 rounded-full" />
                    <Skeleton className="h-6 w-2/3 rounded-full" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Total</span>
                      <span className="text-xl font-semibold text-rose-600">
                        {formatCurrency(totals.cardDue)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Pago</span>
                      <span className="text-xl font-semibold text-rose-600">
                        {formatCurrency(totals.cardPaid)}
                      </span>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>
          </div>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="text-sm font-semibold text-default-500">
              Distribuição do período
            </CardHeader>
            <CardBody className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-24 w-full rounded-2xl" />
                  <Skeleton className="h-4 w-1/2 rounded-full" />
                </div>
              ) : (
                <>
                  <PieChart segments={pieSegments} />
                  <div className="grid gap-2 text-xs text-default-500">
                    {pieSegments.map((segment) => (
                      <div
                        key={segment.label}
                        className="flex items-center justify-between gap-6"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: segment.color }}
                          />
                          <span>{segment.label}</span>
                        </div>
                        <span className="font-semibold text-foreground">
                          {formatCurrency(segment.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardBody>
          </Card>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="text-sm font-semibold text-default-500">
              Saldo do período
            </CardHeader>
            <CardBody className="gap-4">
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-6 w-3/4 rounded-full" />
                  <Skeleton className="h-6 w-2/3 rounded-full" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-default-500">Previsto</span>
                    <span
                      className={`text-2xl font-semibold ${
                        totals.balancePlanned >= 0
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {formatCurrency(totals.balancePlanned)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-default-500">Realizado</span>
                    <span
                      className={`text-2xl font-semibold ${
                        totals.balanceReal >= 0
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {formatCurrency(totals.balanceReal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-default-500">Comparativo mensal</span>
                    {balanceDelta === null ? (
                      <span className="text-default-400">Sem mês anterior</span>
                    ) : (
                      <span
                        className={`font-semibold ${
                          balanceDelta >= 0
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {balanceDelta >= 0 ? "▲" : "▼"}{" "}
                        {formatCurrency(balanceDelta)}
                        {deltaPercent !== null ? (
                          <span className="ml-2 text-xs text-default-500">
                            {deltaPercent > 0 ? "+" : ""}
                            {deltaPercent.toFixed(1)}%
                          </span>
                        ) : null}
                      </span>
                    )}
                  </div>
                </>
              )}
            </CardBody>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center justify-between">
                <span className="text-sm font-semibold text-default-500">
                  Entradas por categoria (previsto)
                </span>
                <Chip variant="flat">{incomeByCategory.length}</Chip>
              </CardHeader>
              <CardBody className="gap-3">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-5 w-full rounded-full" />
                    <Skeleton className="h-5 w-4/5 rounded-full" />
                  </div>
                ) : incomeByCategory.length === 0 ? (
                  <span className="text-sm text-default-500">
                    Nenhuma entrada no período.
                  </span>
                ) : (
                  incomeByCategory.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm">{item.category}</span>
                      <span className="text-sm font-semibold text-emerald-600">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center justify-between">
                <span className="text-sm font-semibold text-default-500">
                  Saídas por categoria (previsto)
                </span>
                <Chip variant="flat">{expenseByCategory.length}</Chip>
              </CardHeader>
              <CardBody className="gap-3">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-5 w-full rounded-full" />
                    <Skeleton className="h-5 w-4/5 rounded-full" />
                  </div>
                ) : expenseByCategory.length === 0 ? (
                  <span className="text-sm text-default-500">
                    Nenhuma saída no período.
                  </span>
                ) : (
                  expenseByCategory.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm">{item.category}</span>
                      <span className="text-sm font-semibold text-rose-600">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="text-sm font-semibold text-default-500">
              Comparativo mensal
            </CardHeader>
            <CardBody className="gap-3">
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-8 w-full rounded-full" />
                  <Skeleton className="h-8 w-5/6 rounded-full" />
                  <Skeleton className="h-8 w-2/3 rounded-full" />
                </div>
              ) : months.length === 0 ? (
                <span className="text-sm text-default-500">
                  Sem meses no intervalo.
                </span>
              ) : (
                <div className="grid gap-4">
                  {monthlyTotals.map((item) => {
                    const width = `${Math.round(
                      (Math.abs(item.balance) / maxBalance) * 100,
                    )}%`;

                    return (
                      <div key={item.month} className="grid gap-2">
                        <div className="flex items-center justify-between text-xs text-default-500">
                          <span>{item.month}</span>
                          <span className="flex items-center gap-2">
                            <span
                              className={
                                item.balance >= 0
                                  ? "text-emerald-600"
                                  : "text-rose-600"
                              }
                            >
                              {item.balance >= 0 ? "▲" : "▼"}
                            </span>
                            <span>{formatCurrency(item.balance)}</span>
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-default-100">
                          <div
                            className={`h-3 rounded-full ${
                              item.balance >= 0
                                ? "bg-emerald-600"
                                : "bg-rose-600"
                            }`}
                            style={{ width }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          <Divider />

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="flex items-center justify-between">
              <span className="text-sm font-semibold text-default-500">
                Entradas
              </span>
              <Chip variant="flat">{incomes.length}</Chip>
            </CardHeader>
            <CardBody>
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-6 w-full rounded-full" />
                  <Skeleton className="h-6 w-5/6 rounded-full" />
                </div>
              ) : (
                <Table removeWrapper aria-label="Entradas no período">
                  <TableHeader>
                    <TableColumn>Descrição</TableColumn>
                    <TableColumn>Categoria</TableColumn>
                    <TableColumn>Previsto</TableColumn>
                    <TableColumn>Recebido</TableColumn>
                    <TableColumn>Data</TableColumn>
                  </TableHeader>
                  <TableBody
                    emptyContent="Sem entradas no período."
                    items={incomes}
                  >
                    {(item) => (
                      <TableRow key={`${item.id}-${item.referenceMonth}`}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell>{item.category || "-"}</TableCell>
                        <TableCell className="text-emerald-600">
                          {formatCurrency(item.amountPlanned)}
                        </TableCell>
                        <TableCell className="text-emerald-600">
                          {formatCurrency(item.amountReceived)}
                        </TableCell>
                        <TableCell>{item.dueDate}</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardBody>
          </Card>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="flex items-center justify-between">
              <span className="text-sm font-semibold text-default-500">
                Saídas
              </span>
              <Chip variant="flat">{expenses.length}</Chip>
            </CardHeader>
            <CardBody>
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-6 w-full rounded-full" />
                  <Skeleton className="h-6 w-5/6 rounded-full" />
                </div>
              ) : (
                <Table removeWrapper aria-label="Saídas no período">
                  <TableHeader>
                    <TableColumn>Descrição</TableColumn>
                    <TableColumn>Categoria</TableColumn>
                    <TableColumn>Previsto</TableColumn>
                    <TableColumn>Pago</TableColumn>
                    <TableColumn>Data</TableColumn>
                  </TableHeader>
                  <TableBody
                    emptyContent="Sem saídas no período."
                    items={expenses}
                  >
                    {(item) => (
                      <TableRow key={`${item.id}-${item.referenceMonth}`}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell>{item.category || "-"}</TableCell>
                        <TableCell className="text-rose-600">
                          {formatCurrency(item.amountPlanned)}
                        </TableCell>
                        <TableCell className="text-rose-600">
                          {formatCurrency(item.amountPaid)}
                        </TableCell>
                        <TableCell>{item.dueDate}</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardBody>
          </Card>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="flex items-center justify-between">
              <span className="text-sm font-semibold text-default-500">
                Cartão (parcelas)
              </span>
              <Chip variant="flat">{installments.length}</Chip>
            </CardHeader>
            <CardBody>
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-6 w-full rounded-full" />
                  <Skeleton className="h-6 w-5/6 rounded-full" />
                </div>
              ) : (
                <Table removeWrapper aria-label="Parcelas no período">
                  <TableHeader>
                    <TableColumn>Referência</TableColumn>
                    <TableColumn>Parcela</TableColumn>
                    <TableColumn>Status</TableColumn>
                    <TableColumn>Valor</TableColumn>
                  </TableHeader>
                  <TableBody
                    emptyContent="Sem parcelas no período."
                    items={installments}
                  >
                    {(item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.referenceMonth}</TableCell>
                        <TableCell>
                          {item.installmentNumber}/{item.installmentsTotal}
                        </TableCell>
                        <TableCell>
                          {item.status === "PAID" ? "Pago" : "Pendente"}
                        </TableCell>
                        <TableCell className="text-rose-600">
                          {formatCurrency(item.amount)}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardBody>
          </Card>
        </section>
      </AuthGuard>
    </DefaultLayout>
  );
}
