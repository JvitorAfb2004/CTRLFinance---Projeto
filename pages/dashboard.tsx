import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Chip } from "@heroui/chip";
import { Divider } from "@heroui/divider";
import { Skeleton } from "@heroui/skeleton";
import { Alert } from "@heroui/alert";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/modal";
import { Button } from "@heroui/button";
import { Switch } from "@heroui/switch";

import DefaultLayout from "@/layouts/default";
import { AuthGuard } from "@/components/auth-guard";
import { MonthPicker } from "@/components/month-picker";
import { PieChart } from "@/components/pie-chart";
import { useAuth } from "@/contexts/auth-context";
import { useManagement } from "@/contexts/management-context";
import { db } from "@/lib/firebase";
import { formatCurrency } from "@/lib/format";
import { getDateForMonthDay, getDayFromDate, getMonthId } from "@/lib/month";
import { CardInstallment, Expense, Income } from "@/types/finance";

const buildLinePath = (values: number[], width: number, height: number) => {
  if (values.length === 0) {
    return "";
  }

  const max = Math.max(...values, 0);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = width / Math.max(values.length - 1, 1);

  return values
    .map((value, index) => {
      const x = index * step;
      const y = height - ((value - min) / range) * height;

      return `${index === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");
};

const buildFixedInstances = <T extends Income | Expense>(
  fixedItems: T[],
  month: string,
  overrideMap: Map<string, T>,
) => {
  return fixedItems
    .filter((item) => {
      const start = item.fixedStartMonth || item.referenceMonth;
      return start <= month;
    })
    .filter((item) => !overrideMap.has(item.id))
    .map((item) => {
      const dueDay =
        item.dueDay ?? getDayFromDate(item.dueDate) ?? 1;
      const dueDate = getDateForMonthDay(month, dueDay);

      return {
        ...item,
        referenceMonth: month,
        dueDate,
      };
    });
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { unlockedManagementId, requiresUnlock } = useManagement();
  const [month, setMonth] = useState(getMonthId());
  const [showTutorial, setShowTutorial] = useState(false);
  const [skipTutorial, setSkipTutorial] = useState(false);
  const [monthIncomes, setMonthIncomes] = useState<Income[]>([]);
  const [monthExpenses, setMonthExpenses] = useState<Expense[]>([]);
  const [fixedIncomes, setFixedIncomes] = useState<Income[]>([]);
  const [fixedExpenses, setFixedExpenses] = useState<Expense[]>([]);
  const [installments, setInstallments] = useState<CardInstallment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setShowTutorial(false);
      setSkipTutorial(false);
      return;
    }

    if (!unlockedManagementId || requiresUnlock) {
      setShowTutorial(false);
      return;
    }

    const key = `ctrlfinance:tutorialHidden:${user.uid}`;
    const hidden = window.localStorage.getItem(key) === "1";

    if (!hidden) {
      setShowTutorial(true);
    }
  }, [user, unlockedManagementId, requiresUnlock]);

  useEffect(() => {
    if (showTutorial) {
      setSkipTutorial(false);
    }
  }, [showTutorial]);

  useEffect(() => {
    if (!user || !unlockedManagementId) {
      setMonthIncomes([]);
      setMonthExpenses([]);
      setFixedIncomes([]);
      setFixedExpenses([]);
      setInstallments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const incomesQuery = query(
      collection(db, "incomes"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
      where("referenceMonth", "==", month),
    );
    const expensesQuery = query(
      collection(db, "expenses"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
      where("referenceMonth", "==", month),
    );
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
    const installmentsQuery = query(
      collection(db, "cardInstallments"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
      where("referenceMonth", "==", month),
    );

    const unsubscribeIncomes = onSnapshot(incomesQuery, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<Income, "id">;

        return { ...data, id: docSnap.id };
      });

      setMonthIncomes(nextItems);
    });

    const unsubscribeExpenses = onSnapshot(expensesQuery, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<Expense, "id">;

        return { ...data, id: docSnap.id };
      });

      setMonthExpenses(nextItems);
    });

    const unsubscribeFixedIncomes = onSnapshot(fixedIncomesQuery, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<Income, "id">;

        return { ...data, id: docSnap.id };
      });

      setFixedIncomes(nextItems);
    });

    const unsubscribeFixedExpenses = onSnapshot(
      fixedExpensesQuery,
      (snapshot) => {
        const nextItems = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as Omit<Expense, "id">;

          return { ...data, id: docSnap.id };
        });

        setFixedExpenses(nextItems);
      },
    );

    const unsubscribeInstallments = onSnapshot(
      installmentsQuery,
      (snapshot) => {
        const nextItems = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as Omit<CardInstallment, "id">;

          return { ...data, id: docSnap.id };
        });

        setInstallments(nextItems);
      },
    );

    const timeout = setTimeout(() => setLoading(false), 300);

    return () => {
      unsubscribeIncomes();
      unsubscribeExpenses();
      unsubscribeFixedIncomes();
      unsubscribeFixedExpenses();
      unsubscribeInstallments();
      clearTimeout(timeout);
    };
  }, [user, unlockedManagementId, month]);

  const incomeOverrides = useMemo(() => {
    const map = new Map<string, Income>();

    monthIncomes.forEach((item) => {
      if (item.fixedParentId) {
        map.set(item.fixedParentId, item);
      }
    });

    return map;
  }, [monthIncomes]);

  const expenseOverrides = useMemo(() => {
    const map = new Map<string, Expense>();

    monthExpenses.forEach((item) => {
      if (item.fixedParentId) {
        map.set(item.fixedParentId, item);
      }
    });

    return map;
  }, [monthExpenses]);

  const incomes = useMemo(() => {
    const regular = monthIncomes.filter((item) => !item.isFixed);
    const fixed = buildFixedInstances(fixedIncomes, month, incomeOverrides);

    return [...regular, ...fixed];
  }, [monthIncomes, fixedIncomes, incomeOverrides, month]);

  const expenses = useMemo(() => {
    const regular = monthExpenses.filter((item) => !item.isFixed);
    const fixed = buildFixedInstances(fixedExpenses, month, expenseOverrides);

    return [...regular, ...fixed];
  }, [monthExpenses, fixedExpenses, expenseOverrides, month]);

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
  }, [incomes, expenses, installments]);

  const pendingIncomes = incomes.filter((item) => item.status !== "RECEIVED");
  const pendingExpenses = expenses.filter((item) => item.status !== "PAID");

  const barData = [
    { label: "Entradas", value: totals.incomePlanned },
    { label: "Saídas", value: totals.expensePlanned },
    { label: "Cartão", value: totals.cardDue },
  ];
  const maxBarValue = Math.max(...barData.map((item) => item.value), 0);

  const lineValues = useMemo(() => {
    const events = [
      ...incomes.map((item) => ({
        date: item.dueDate,
        value: item.amountPlanned || 0,
      })),
      ...expenses.map((item) => ({
        date: item.dueDate,
        value: -(item.amountPlanned || 0),
      })),
      ...installments.map((item) => ({
        date: `${month}-01`,
        value: -(item.amount || 0),
      })),
    ];

    events.sort((a, b) => a.date.localeCompare(b.date));

    let acc = 0;

    return events.map((event) => {
      acc += event.value;

      return acc;
    });
  }, [expenses, incomes, installments, month]);

  const linePath = buildLinePath(lineValues, 320, 120);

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
                Visão geral do mês
              </h1>
            </div>
            <MonthPicker
              className="max-w-[260px]"
              label="Mês"
              value={month}
              onValueChange={setMonth}
            />
          </div>

          {!unlockedManagementId ? (
            <Alert color="warning">
              Selecione e desbloqueie uma conta de gestão para visualizar os dados.
            </Alert>
          ) : null}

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
                Saldo do mês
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
                      <span className="text-xl font-semibold">
                        {formatCurrency(totals.balancePlanned)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Realizado</span>
                      <span className="text-xl font-semibold">
                        {formatCurrency(totals.balanceReal)}
                      </span>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center justify-between">
                <span className="text-sm font-semibold text-default-500">
                  Entradas pendentes
                </span>
                <Chip variant="flat">{pendingIncomes.length}</Chip>
              </CardHeader>
              <CardBody className="gap-3">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-5 w-full rounded-full" />
                    <Skeleton className="h-5 w-5/6 rounded-full" />
                    <Skeleton className="h-5 w-2/3 rounded-full" />
                  </div>
                ) : pendingIncomes.length === 0 ? (
                  <span className="text-sm text-default-500">
                    Nenhuma entrada pendente.
                  </span>
                ) : (
                  pendingIncomes.slice(0, 5).map((item) => (
                    <div
                      key={`${item.id}-${item.referenceMonth}`}
                      className="flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {item.description}
                        </p>
                        <p className="text-xs text-default-500">
                          {item.dueDate}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-emerald-600">
                        {formatCurrency(item.amountPlanned)}
                      </span>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center justify-between">
                <span className="text-sm font-semibold text-default-500">
                  Saídas pendentes
                </span>
                <Chip variant="flat">{pendingExpenses.length}</Chip>
              </CardHeader>
              <CardBody className="gap-3">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-5 w-full rounded-full" />
                    <Skeleton className="h-5 w-5/6 rounded-full" />
                    <Skeleton className="h-5 w-2/3 rounded-full" />
                  </div>
                ) : pendingExpenses.length === 0 ? (
                  <span className="text-sm text-default-500">
                    Nenhuma saída pendente.
                  </span>
                ) : (
                  pendingExpenses.slice(0, 5).map((item) => (
                    <div
                      key={`${item.id}-${item.referenceMonth}`}
                      className="flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {item.description}
                        </p>
                        <p className="text-xs text-default-500">
                          {item.dueDate}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-rose-600">
                        {formatCurrency(item.amountPlanned)}
                      </span>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="text-sm font-semibold text-default-500">
              Cartões
            </CardHeader>
            <CardBody className="gap-3">
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-5 w-3/4 rounded-full" />
                  <Skeleton className="h-5 w-2/3 rounded-full" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-default-500">Total do mês</span>
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(totals.cardDue)}
                    </span>
                  </div>
                  <Divider />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-default-500">Total pago</span>
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(totals.cardPaid)}
                    </span>
                  </div>
                </>
              )}
            </CardBody>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Fluxo previsto
              </CardHeader>
              <CardBody className="gap-4">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-24 w-full rounded-2xl" />
                    <Skeleton className="h-4 w-2/3 rounded-full" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-end gap-4">
                      {barData.map((item) => {
                        const height = maxBarValue
                          ? Math.max((item.value / maxBarValue) * 100, 8)
                          : 8;

                        return (
                          <div
                            key={item.label}
                            className="flex flex-col items-center gap-2"
                          >
                            <div className="flex h-28 items-end">
                              <div
                                className="w-10 rounded-full bg-foreground"
                                style={{ height: `${height}%` }}
                              />
                            </div>
                            <span className="text-xs text-default-500">
                              {item.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="text-xs text-default-500">
                      Comparativo entre entradas, saídas e cartão.
                    </div>
                  </>
                )}
              </CardBody>
            </Card>

            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Linha de saldo (previsto)
              </CardHeader>
              <CardBody className="gap-4">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-24 w-full rounded-2xl" />
                    <Skeleton className="h-4 w-1/2 rounded-full" />
                  </div>
                ) : lineValues.length === 0 ? (
                  <span className="text-sm text-default-500">
                    Sem dados suficientes para gerar o gráfico.
                  </span>
                ) : (
                  <>
                    <svg
                      aria-label="Gráfico de saldo previsto"
                      className="h-32 w-full text-foreground"
                      role="img"
                      viewBox="0 0 320 120"
                    >
                      <path
                        d={linePath}
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="3"
                      />
                    </svg>
                    <div className="text-xs text-default-500">
                      Evolução do saldo considerando entradas e saídas
                      previstas.
                    </div>
                  </>
                )}
              </CardBody>
            </Card>

            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Distribuição do mês
              </CardHeader>
              <CardBody className="flex flex-col gap-4">
                {loading ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-24 w-full rounded-2xl" />
                    <Skeleton className="h-4 w-1/2 rounded-full" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-center">
                      <PieChart segments={pieSegments} />
                    </div>
                    <div className="grid gap-2 text-xs text-default-500">
                      {pieSegments.map((segment) => (
                        <div
                          key={segment.label}
                          className="flex items-center justify-between"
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
          </div>
        </section>
      </AuthGuard>

      <Modal
        isOpen={showTutorial}
        placement="center"
        size="lg"
        onOpenChange={(open) => {
          setShowTutorial(open);
          if (!open && user) {
            const key = `ctrlfinance:tutorialHidden:${user.uid}`;
            if (skipTutorial) {
              window.localStorage.setItem(key, "1");
            }
          }
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Como começar</ModalHeader>
              <ModalBody className="grid gap-4 text-sm text-default-500">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-default-100 text-xs font-semibold text-foreground">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">
                      Crie sua carteira (conta de gestão)
                    </p>
                    <p>Defina se será pessoal, empresa ou outro objetivo.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-default-100 text-xs font-semibold text-foreground">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">
                      Cadastre contas financeiras
                    </p>
                    <p>Ex: banco, carteira, caixa, investimento.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-default-100 text-xs font-semibold text-foreground">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">
                      Lance entradas e saídas
                    </p>
                    <p>Use transações fixas para repetir todo mês.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-default-100 text-xs font-semibold text-foreground">
                    4
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">
                      Adicione cartões e compras parceladas
                    </p>
                    <p>Isso alimenta o fluxo de cartão e o relatório.</p>
                  </div>
                </div>
                <Switch
                  isSelected={skipTutorial}
                  onValueChange={setSkipTutorial}
                  size="sm"
                >
                  Não mostrar novamente
                </Switch>
              </ModalBody>
              <ModalFooter>
                <Button radius="full" variant="bordered" onPress={onClose}>
                  Entendi
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </DefaultLayout>
  );
}
