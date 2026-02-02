import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Button } from "@heroui/button";
import { DatePicker } from "@heroui/date-picker";
import { Input } from "@heroui/input";
import { Select, SelectItem } from "@heroui/select";
import { Chip } from "@heroui/chip";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/table";
import { Alert } from "@heroui/alert";
import { Skeleton } from "@heroui/skeleton";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/modal";
import { Switch } from "@heroui/switch";
import { Add, Edit2, Trash } from "iconsax-react";
import { parseDate } from "@internationalized/date";
import NextLink from "next/link";

import DefaultLayout from "@/layouts/default";
import { AuthGuard } from "@/components/auth-guard";
import { MonthPicker } from "@/components/month-picker";
import { useAuth } from "@/contexts/auth-context";
import { useManagement } from "@/contexts/management-context";
import { db } from "@/lib/firebase";
import {
  formatCurrency,
  formatCurrencyInput,
  formatCurrencyInputFromNumber,
  parseCurrency,
} from "@/lib/format";
import {
  getDateForMonthDay,
  getDayFromDate,
  getDefaultDateForMonth,
  getMonthId,
} from "@/lib/month";
import { Expense, Income, IncomeStatus } from "@/types/finance";

type IncomeView = Income & {
  isFixedInstance?: boolean;
};

const statusOptions: { key: IncomeStatus; label: string }[] = [
  { key: "PENDING", label: "Pendente" },
  { key: "PARTIAL", label: "Parcial" },
  { key: "RECEIVED", label: "Recebido" },
];

const statusColor: Record<IncomeStatus, "success" | "warning" | "danger"> = {
  PENDING: "danger",
  PARTIAL: "warning",
  RECEIVED: "success",
};

export default function EntradasPage() {
  const { user } = useAuth();
  const {
    unlockedManagementId,
    accounts,
    activeAccountId,
  } = useManagement();
  const [month, setMonth] = useState(getMonthId());
  const [monthItems, setMonthItems] = useState<Income[]>([]);
  const [fixedItems, setFixedItems] = useState<Income[]>([]);
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [loadingFixed, setLoadingFixed] = useState(true);
  const [error, setError] = useState("");
  const [incomeTotals, setIncomeTotals] = useState<Record<string, number>>({});
  const [expenseTotals, setExpenseTotals] = useState<Record<string, number>>({});
  const [editingItem, setEditingItem] = useState<IncomeView | null>(null);
  const [editScope, setEditScope] = useState<"single" | "all">("single");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    description: "",
    category: "",
    accountId: "",
    amountPlanned: "",
    amountReceived: "",
    dueDate: getDefaultDateForMonth(getMonthId()),
    receivedAt: "",
    status: "PENDING" as IncomeStatus,
    isFixed: false,
    fixedStartMonth: getMonthId(),
    dueDay: "1",
  });

  useEffect(() => {
    if (!user || !unlockedManagementId) {
      setMonthItems([]);
      setFixedItems([]);
      setLoadingMonth(false);
      setLoadingFixed(false);
      return;
    }

    setLoadingMonth(true);
    setLoadingFixed(true);

    const monthQuery = query(
      collection(db, "incomes"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
      where("referenceMonth", "==", month),
    );
    const fixedQuery = query(
      collection(db, "incomes"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
      where("isFixed", "==", true),
    );

    const unsubscribeMonth = onSnapshot(monthQuery, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<Income, "id">;

        return { ...data, id: docSnap.id };
      });

      setMonthItems(nextItems);
      setLoadingMonth(false);
    });

    const unsubscribeFixed = onSnapshot(fixedQuery, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<Income, "id">;

        return { ...data, id: docSnap.id };
      });

      setFixedItems(nextItems);
      setLoadingFixed(false);
    });

    return () => {
      unsubscribeMonth();
      unsubscribeFixed();
    };
  }, [user, unlockedManagementId, month]);

  useEffect(() => {
    if (!user || !unlockedManagementId) {
      setIncomeTotals({});
      setExpenseTotals({});
      return;
    }

    const incomeQuery = query(
      collection(db, "incomes"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
    );
    const expenseQuery = query(
      collection(db, "expenses"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
    );

    const unsubscribeIncomes = onSnapshot(incomeQuery, (snapshot) => {
      const nextTotals: Record<string, number> = {};

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data() as Omit<Income, "id">;
        if (!data.accountId) {
          return;
        }
        nextTotals[data.accountId] =
          (nextTotals[data.accountId] || 0) + (data.amountReceived || 0);
      });

      setIncomeTotals(nextTotals);
    });

    const unsubscribeExpenses = onSnapshot(expenseQuery, (snapshot) => {
      const nextTotals: Record<string, number> = {};

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data() as Omit<Expense, "id">;
        if (!data.accountId) {
          return;
        }
        nextTotals[data.accountId] =
          (nextTotals[data.accountId] || 0) + (data.amountPaid || 0);
      });

      setExpenseTotals(nextTotals);
    });

    return () => {
      unsubscribeIncomes();
      unsubscribeExpenses();
    };
  }, [user, unlockedManagementId]);

  useEffect(() => {
    if (!form.accountId) {
      const fallback = activeAccountId || accounts[0]?.id || "";
      if (fallback) {
        setForm((prev) => ({ ...prev, accountId: fallback }));
      }
    }
  }, [accounts, activeAccountId, form.accountId]);

  useEffect(() => {
    if (!form.isFixed && !form.dueDate) {
      setForm((prev) => ({
        ...prev,
        dueDate: getDefaultDateForMonth(month),
      }));
    }
  }, [form.isFixed, form.dueDate, month]);

  const overrideMap = useMemo(() => {
    const map = new Map<string, Income>();

    monthItems.forEach((item) => {
      if (item.fixedParentId) {
        map.set(item.fixedParentId, item);
      }
    });

    return map;
  }, [monthItems]);

  const derivedFixed = useMemo<IncomeView[]>(() => {
    return fixedItems
      .filter((item) => {
        const start = item.fixedStartMonth || item.referenceMonth;
        return start <= month;
      })
      .filter((item) => !overrideMap.has(item.id))
      .map((item) => {
        const dueDay = item.dueDay ?? getDayFromDate(item.dueDate) ?? 1;
        const dueDate = getDateForMonthDay(month, dueDay);

        return {
          ...item,
          referenceMonth: month,
          dueDate,
          isFixedInstance: true,
        };
      });
  }, [fixedItems, month, overrideMap]);

  const items = useMemo<IncomeView[]>(() => {
    const regularItems = monthItems.filter((item) => !item.isFixed);

    return [...regularItems, ...derivedFixed].sort((a, b) =>
      a.dueDate.localeCompare(b.dueDate),
    );
  }, [monthItems, derivedFixed]);

  const totals = useMemo(() => {
    const planned = items.reduce(
      (acc, item) => acc + (item.amountPlanned || 0),
      0,
    );
    const received = items.reduce(
      (acc, item) => acc + (item.amountReceived || 0),
      0,
    );

    return { planned, received };
  }, [items]);

  const balanceByAccount = useMemo(() => {
    return accounts.reduce<Record<string, number>>((acc, account) => {
      const totalIncomes = incomeTotals[account.id] || 0;
      const totalExpenses = expenseTotals[account.id] || 0;

      acc[account.id] = account.openingBalance + totalIncomes - totalExpenses;
      return acc;
    }, {});
  }, [accounts, incomeTotals, expenseTotals]);

  const loading = loadingMonth || loadingFixed;

  const resetForm = () => {
    setForm({
      description: "",
      category: "",
      accountId: activeAccountId || accounts[0]?.id || "",
      amountPlanned: "",
      amountReceived: "",
      dueDate: getDefaultDateForMonth(month),
      receivedAt: "",
      status: "PENDING",
      isFixed: false,
      fixedStartMonth: month,
      dueDay: "1",
    });
    setEditingItem(null);
    setEditScope("single");
    setError("");
  };

  const openCreate = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEdit = (item: IncomeView) => {
    setEditingItem(item);
    setEditScope(item.isFixedInstance ? "single" : "all");
    setForm({
      description: item.description,
      category: item.category || "",
      accountId: item.accountId,
      amountPlanned: formatCurrencyInputFromNumber(item.amountPlanned),
      amountReceived: formatCurrencyInputFromNumber(item.amountReceived || 0),
      dueDate: item.dueDate,
      receivedAt: item.receivedAt || "",
      status: item.status,
      isFixed: !!item.isFixed,
      fixedStartMonth: item.fixedStartMonth || month,
      dueDay: String(item.dueDay ?? getDayFromDate(item.dueDate) ?? 1),
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!user || !unlockedManagementId) {
      return;
    }

    setError("");

    if (!form.accountId) {
      setError("Selecione uma conta.");
      return;
    }

    if (!form.description || !form.amountPlanned) {
      setError("Preencha descrição e valor previsto.");
      return;
    }

    const amountPlanned = parseCurrency(form.amountPlanned);
    const amountReceived = parseCurrency(form.amountReceived);

    if (amountPlanned <= 0) {
      setError("O valor previsto precisa ser maior que zero.");
      return;
    }

    if (amountReceived > amountPlanned) {
      setError("O valor recebido não pode ser maior que o previsto.");
      return;
    }

    if (form.status === "RECEIVED" && amountReceived === 0) {
      setError("Para status Recebido, informe o valor recebido.");
      return;
    }

    let dueDate = form.dueDate;
    let referenceMonth = month;
    let dueDay: number | null = null;
    let fixedStartMonth: string | null = null;
    let isFixed = form.isFixed;
    let fixedParentId: string | null = null;

    if (form.isFixed) {
      const parsedDueDay = Number(form.dueDay);
      if (
        !form.fixedStartMonth ||
        Number.isNaN(parsedDueDay) ||
        parsedDueDay < 1 ||
        parsedDueDay > 31
      ) {
        setError("Informe mês de início e dia para transação fixa.");
        return;
      }
      dueDay = parsedDueDay;
      fixedStartMonth = form.fixedStartMonth;
      dueDate = getDateForMonthDay(form.fixedStartMonth, parsedDueDay);
      referenceMonth = form.fixedStartMonth;
    }

    const payloadBase = {
      userId: user.uid,
      managementAccountId: unlockedManagementId,
      accountId: form.accountId,
      referenceMonth,
      description: form.description.trim(),
      category: form.category ? form.category.trim() : null,
      amountPlanned,
      amountReceived,
      dueDate,
      dueDay,
      isFixed,
      fixedStartMonth,
      fixedParentId,
      receivedAt: form.receivedAt || null,
      status: form.status,
      updatedAt: Date.now(),
    };

    try {
      if (editingItem) {
        if (editingItem.isFixedInstance && editScope === "single") {
          const override = overrideMap.get(editingItem.id);
          const overridePayload = {
            ...payloadBase,
            referenceMonth: month,
            dueDate: form.isFixed
              ? getDateForMonthDay(month, Number(form.dueDay))
              : payloadBase.dueDate,
            isFixed: false,
            fixedStartMonth: null,
            dueDay: null,
            fixedParentId: editingItem.id,
          };

          if (override) {
            await updateDoc(doc(db, "incomes", override.id), {
              ...overridePayload,
            });
          } else {
            await addDoc(collection(db, "incomes"), {
              ...overridePayload,
              createdAt: Date.now(),
            });
          }
        } else {
          await updateDoc(doc(db, "incomes", editingItem.id), {
            ...payloadBase,
            isFixed,
            fixedStartMonth,
            dueDay,
            fixedParentId: editingItem.fixedParentId || null,
          });
        }
      } else {
        await addDoc(collection(db, "incomes"), {
          ...payloadBase,
          createdAt: Date.now(),
        });
      }
    } catch (err) {
      setError("Não foi possível salvar. Verifique os campos.");
      return;
    }

    resetForm();
    setIsModalOpen(false);
  };

  const handleDelete = async (item: IncomeView) => {
    if (item.isFixedInstance) {
      const ok = window.confirm(
        "Excluir esta transação fixa para todos os meses?",
      );

      if (!ok) {
        return;
      }
    }

    await deleteDoc(doc(db, "incomes", item.id));
  };

  return (
    <DefaultLayout>
      <AuthGuard>
        <section className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black tracking-tight md:text-4xl">
                Fluxo de entradas do mês
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <MonthPicker
                className="max-w-[260px]"
                label="Mês"
                value={month}
                onValueChange={setMonth}
              />
              <Button
                className="bg-foreground text-background"
                radius="full"
                startContent={<Add size={16} />}
                onPress={openCreate}
              >
                Nova entrada
              </Button>
            </div>
          </div>

          {!unlockedManagementId ? (
            <Alert color="warning">
              Selecione e desbloqueie uma conta de gestão antes de lançar entradas.
            </Alert>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Resumo do mês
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
                        {formatCurrency(totals.planned)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-default-500">Recebido</span>
                      <span className="text-xl font-semibold text-emerald-600">
                        {formatCurrency(totals.received)}
                      </span>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>

            <Card className="border border-default-200 shadow-none">
              <CardHeader className="text-sm font-semibold text-default-500">
                Contas ativas
              </CardHeader>
              <CardBody className="gap-3">
                {accounts.length === 0 ? (
                  <Alert color="warning">
                    Cadastre uma conta financeira para lançar entradas.
                  </Alert>
                ) : (
                  accounts.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-start justify-between rounded-2xl border border-default-200 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold">{account.name}</p>
                        <p className="text-xs text-default-500">
                          Saldo inicial{" "}
                          <span className="font-semibold">
                            {formatCurrency(account.openingBalance)}
                          </span>
                        </p>
                        <p className="text-xs text-default-500">
                          Saldo atual{" "}
                          <span className="font-semibold">
                            {formatCurrency(
                              balanceByAccount[account.id] ??
                                account.openingBalance,
                            )}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="flex items-center justify-between">
              <span className="text-sm font-semibold text-default-500">
                Lançamentos
              </span>
              <Chip variant="flat">{items.length} itens</Chip>
            </CardHeader>
            <CardBody>
              {loading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-6 w-full rounded-full" />
                  <Skeleton className="h-6 w-5/6 rounded-full" />
                  <Skeleton className="h-6 w-2/3 rounded-full" />
                </div>
              ) : (
                <Table removeWrapper aria-label="Entradas do mês">
                  <TableHeader>
                    <TableColumn>Descrição</TableColumn>
                    <TableColumn>Conta</TableColumn>
                    <TableColumn>Categoria</TableColumn>
                    <TableColumn>Previsto</TableColumn>
                    <TableColumn>Recebido</TableColumn>
                    <TableColumn>Data</TableColumn>
                    <TableColumn>Status</TableColumn>
                    <TableColumn>Ações</TableColumn>
                  </TableHeader>
                  <TableBody emptyContent="Sem entradas no mês" items={items}>
                    {(item) => (
                      <TableRow key={`${item.id}-${item.referenceMonth}`}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell>
                          {accounts.find((acc) => acc.id === item.accountId)
                            ?.name || "-"}
                        </TableCell>
                        <TableCell>{item.category || "-"}</TableCell>
                        <TableCell className="text-emerald-600">
                          {formatCurrency(item.amountPlanned)}
                        </TableCell>
                        <TableCell className="text-emerald-600">
                          {formatCurrency(item.amountReceived)}
                        </TableCell>
                        <TableCell>{item.dueDate}</TableCell>
                        <TableCell>
                          <Chip
                            color={statusColor[item.status]}
                            size="sm"
                            variant="flat"
                          >
                            {
                              statusOptions.find(
                                (opt) => opt.key === item.status,
                              )?.label
                            }
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              isIconOnly
                              radius="full"
                              size="sm"
                              variant="light"
                              onPress={() => openEdit(item)}
                            >
                              <Edit2 size={16} />
                            </Button>
                            <Button
                              isIconOnly
                              radius="full"
                              size="sm"
                              variant="light"
                              onPress={() => handleDelete(item)}
                            >
                              <Trash size={16} />
                            </Button>
                          </div>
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

      <Modal
        isOpen={isModalOpen}
        scrollBehavior="inside"
        size="2xl"
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) {
            resetForm();
          }
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                {editingItem ? "Editar entrada" : "Nova entrada"}
              </ModalHeader>
              <ModalBody className="grid max-h-[70vh] gap-3 overflow-y-auto pr-1 md:max-h-none md:overflow-visible md:pr-0 md:grid-cols-2">
                {error ? (
                  <div className="md:col-span-2">
                    <Alert color="danger">{error}</Alert>
                  </div>
                ) : null}
                {accounts.length === 0 ? (
                  <div className="md:col-span-2">
                    <Alert color="warning">
                      Cadastre uma conta bancária para lançar entradas.
                    </Alert>
                  </div>
                ) : null}
                <Select
                  className="md:col-span-2"
                  label="Conta"
                  selectedKeys={
                    form.accountId ? new Set([form.accountId]) : new Set()
                  }
                  isDisabled={accounts.length === 0}
                  onSelectionChange={(keys) => {
                    const [value] = Array.from(keys);

                    if (value) {
                      setForm((prev) => ({ ...prev, accountId: value as string }));
                    }
                  }}
                >
                  {accounts.map((account) => (
                    <SelectItem key={account.id}>{account.name}</SelectItem>
                  ))}
                </Select>
                <Input
                  className="md:col-span-2"
                  label="Descrição"
                  value={form.description}
                  onValueChange={(value) =>
                    setForm((prev) => ({ ...prev, description: value }))
                  }
                />
                <Input
                  className="md:col-span-2"
                  label="Categoria (opcional)"
                  value={form.category}
                  onValueChange={(value) =>
                    setForm((prev) => ({ ...prev, category: value }))
                  }
                />
                <Input
                  inputMode="decimal"
                  label="Valor previsto"
                  placeholder="0,00"
                  type="text"
                  value={form.amountPlanned}
                  onValueChange={(value) =>
                    setForm((prev) => ({
                      ...prev,
                      amountPlanned: formatCurrencyInput(value),
                    }))
                  }
                />
                <Input
                  inputMode="decimal"
                  label="Valor recebido"
                  placeholder="0,00"
                  type="text"
                  value={form.amountReceived}
                  onValueChange={(value) =>
                    setForm((prev) => ({
                      ...prev,
                      amountReceived: formatCurrencyInput(value),
                    }))
                  }
                />
                <Switch
                  className="md:col-span-2"
                  isSelected={form.isFixed}
                  onValueChange={(value) =>
                    setForm((prev) => ({
                      ...prev,
                      isFixed: value,
                    }))
                  }
                >
                  Transação fixa
                </Switch>
                {form.isFixed ? (
                  <>
                    <MonthPicker
                      label="Início"
                      value={form.fixedStartMonth}
                      onValueChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          fixedStartMonth: value,
                        }))
                      }
                    />
                    <Input
                      label="Dia do mês"
                      max={31}
                      min={1}
                      type="number"
                      value={form.dueDay}
                      onValueChange={(value) =>
                        setForm((prev) => ({ ...prev, dueDay: value }))
                      }
                    />
                  </>
                ) : (
                  <>
                    <DatePicker
                      label="Data prevista"
                      value={form.dueDate ? parseDate(form.dueDate) : null}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          dueDate: value ? value.toString() : "",
                        }))
                      }
                    />
                    <DatePicker
                      label="Data real"
                      value={form.receivedAt ? parseDate(form.receivedAt) : null}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          receivedAt: value ? value.toString() : "",
                        }))
                      }
                    />
                  </>
                )}
                <Select
                  label="Status"
                  selectedKeys={new Set([form.status])}
                  onSelectionChange={(keys) => {
                    const [value] = Array.from(keys);

                    if (value) {
                      setForm((prev) => ({
                        ...prev,
                        status: value as IncomeStatus,
                      }));
                    }
                  }}
                >
                  {statusOptions.map((option) => (
                    <SelectItem key={option.key}>{option.label}</SelectItem>
                  ))}
                </Select>
                {editingItem?.isFixedInstance ? (
                  <Select
                    label="Aplicar edição"
                    selectedKeys={new Set([editScope])}
                    onSelectionChange={(keys) => {
                      const [value] = Array.from(keys);

                      if (value) {
                        setEditScope(value as "single" | "all");
                      }
                    }}
                  >
                    <SelectItem key="single">Somente este mês</SelectItem>
                    <SelectItem key="all">Todos os meses</SelectItem>
                  </Select>
                ) : null}
              </ModalBody>
              <ModalFooter>
                {accounts.length === 0 ? (
                  <Button
                    as={NextLink}
                    className="border-default-300"
                    href="/contas"
                    radius="full"
                    variant="bordered"
                  >
                    Criar conta bancária
                  </Button>
                ) : null}
                <Button
                  radius="full"
                  variant="bordered"
                  onPress={() => {
                    resetForm();
                    onClose();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-foreground text-background"
                  radius="full"
                  startContent={<Add size={16} />}
                  isDisabled={accounts.length === 0}
                  onPress={handleSubmit}
                >
                  {editingItem ? "Salvar" : "Adicionar"}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </DefaultLayout>
  );
}
