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
import { Input } from "@heroui/input";
import { Chip } from "@heroui/chip";
import { Alert } from "@heroui/alert";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/modal";
import { Trash, Edit2, Add, Wallet, Lock } from "iconsax-react";

import DefaultLayout from "@/layouts/default";
import { AuthGuard } from "@/components/auth-guard";
import { useAuth } from "@/contexts/auth-context";
import { useManagement } from "@/contexts/management-context";
import { db } from "@/lib/firebase";
import {
  deleteManagementAccount,
  removeManagementPassword,
  setManagementPassword,
} from "@/lib/management-api";
import {
  formatCurrency,
  formatCurrencyInput,
  formatCurrencyInputFromNumber,
  parseCurrency,
} from "@/lib/format";
import {
  Expense,
  FinancialAccount,
  Income,
  ManagementAccount,
} from "@/types/finance";

const isValidNumericPassword = (value: string) => /^\d{4,12}$/.test(value);

export default function ContasPage() {
  const { user } = useAuth();
  const {
    managementAccounts,
    accounts,
    activeManagementId,
    setActiveManagementId,
    unlockedManagementId,
  } = useManagement();
  const [managementName, setManagementName] = useState("");
  const [managementPassword, setManagementPasswordValue] = useState("");
  const [managementPasswordConfirm, setManagementPasswordConfirm] =
    useState("");
  const [managementError, setManagementError] = useState("");
  const [accountForm, setAccountForm] = useState({
    name: "",
    openingBalance: "",
  });
  const [accountError, setAccountError] = useState("");
  const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(
    null,
  );
  const [managementModalOpen, setManagementModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordTarget, setPasswordTarget] =
    useState<ManagementAccount | null>(null);
  const [passwordForm, setPasswordForm] = useState({
    password: "",
    confirm: "",
  });
  const [passwordError, setPasswordError] = useState("");
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [removePasswordOpen, setRemovePasswordOpen] = useState(false);
  const [removePasswordValue, setRemovePasswordValue] = useState("");
  const [removePasswordError, setRemovePasswordError] = useState("");
  const [removePasswordSubmitting, setRemovePasswordSubmitting] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<ManagementAccount | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [incomeTotals, setIncomeTotals] = useState<Record<string, number>>({});
  const [expenseTotals, setExpenseTotals] = useState<Record<string, number>>({});

  const activeManagement = useMemo(
    () =>
      managementAccounts.find((item) => item.id === activeManagementId) || null,
    [managementAccounts, activeManagementId],
  );

  const balanceByAccount = useMemo(() => {
    return accounts.reduce<Record<string, number>>((acc, account) => {
      const totalIncomes = incomeTotals[account.id] || 0;
      const totalExpenses = expenseTotals[account.id] || 0;

      acc[account.id] = account.openingBalance + totalIncomes - totalExpenses;
      return acc;
    }, {});
  }, [accounts, incomeTotals, expenseTotals]);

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

  const handleCreateManagement = async () => {
    if (!user || !managementName) {
      setManagementError("Informe o nome da conta de gestão.");
      return;
    }

    if (managementPassword || managementPasswordConfirm) {
      if (!isValidNumericPassword(managementPassword)) {
        setManagementError("Use uma senha numérica de 4 a 12 dígitos.");
        return;
      }
      if (managementPassword !== managementPasswordConfirm) {
        setManagementError("As senhas não conferem.");
        return;
      }
    }

    setManagementError("");

    try {
      const ref = await addDoc(collection(db, "managementAccounts"), {
        userId: user.uid,
        name: managementName.trim(),
        hasPassword: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      setActiveManagementId(ref.id);

      if (managementPassword) {
        try {
          await setManagementPassword(user, ref.id, managementPassword);
        } catch (err) {
          setManagementError(
            "Conta criada, mas não foi possível salvar a senha.",
          );
        }
      }
    } catch (err) {
      setManagementError("Não foi possível salvar.");
      return;
    }

    setManagementName("");
    setManagementPasswordValue("");
    setManagementPasswordConfirm("");
    setManagementModalOpen(false);
  };

  const handleCreateAccount = async () => {
    if (!user || !activeManagementId || !accountForm.name) {
      setAccountError("Informe nome e conta de gestão ativa.");
      return;
    }

    setAccountError("");

    const openingBalance = accountForm.openingBalance
      ? parseCurrency(accountForm.openingBalance)
      : 0;

    try {
      await addDoc(collection(db, "financialAccounts"), {
        userId: user.uid,
        managementAccountId: activeManagementId,
        name: accountForm.name.trim(),
        openingBalance,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    } catch (err) {
      setAccountError("Não foi possível salvar a conta.");
      return;
    }

    setAccountForm({ name: "", openingBalance: "" });
    setAccountModalOpen(false);
  };

  const handleEditAccount = (account: FinancialAccount) => {
    setEditingAccount(account);
    setAccountForm({
      name: account.name,
      openingBalance: formatCurrencyInputFromNumber(account.openingBalance),
    });
    setAccountError("");
    setAccountModalOpen(true);
  };

  const handleUpdateAccount = async () => {
    if (!editingAccount || !accountForm.name) {
      setAccountError("Informe o nome da conta.");
      return;
    }

    const openingBalance = accountForm.openingBalance
      ? parseCurrency(accountForm.openingBalance)
      : 0;

    try {
      await updateDoc(doc(db, "financialAccounts", editingAccount.id), {
        name: accountForm.name.trim(),
        openingBalance,
        updatedAt: Date.now(),
      });
    } catch (err) {
      setAccountError("Não foi possível atualizar a conta.");
      return;
    }

    setEditingAccount(null);
    setAccountForm({ name: "", openingBalance: "" });
    setAccountModalOpen(false);
  };

  const handleDeleteAccount = async (accountId: string) => {
    await deleteDoc(doc(db, "financialAccounts", accountId));
  };

  const openCreateManagement = () => {
    setManagementError("");
    setManagementName("");
    setManagementPasswordValue("");
    setManagementPasswordConfirm("");
    setManagementModalOpen(true);
  };

  const openCreateAccount = () => {
    setAccountError("");
    setEditingAccount(null);
    setAccountForm({ name: "", openingBalance: "" });
    setAccountModalOpen(true);
  };

  const openPasswordModal = (account: ManagementAccount) => {
    setPasswordTarget(account);
    setPasswordForm({ password: "", confirm: "" });
    setPasswordError("");
    setPasswordModalOpen(true);
  };

  const openRemovePasswordModal = () => {
    if (!activeManagement) {
      return;
    }

    setRemovePasswordError("");
    setRemovePasswordValue("");
    setRemovePasswordOpen(true);
  };

  const openDeleteManagementModal = (account: ManagementAccount) => {
    setDeleteTarget(account);
    setDeletePassword("");
    setDeleteError("");
    setDeleteModalOpen(true);
  };

  const handleSavePassword = async () => {
    if (!user || !passwordTarget) {
      return;
    }

    setPasswordError("");

    if (!isValidNumericPassword(passwordForm.password)) {
      setPasswordError("Use uma senha numérica de 4 a 12 dígitos.");
      return;
    }

    if (passwordForm.password !== passwordForm.confirm) {
      setPasswordError("As senhas não conferem.");
      return;
    }

    setPasswordSubmitting(true);
    try {
      await setManagementPassword(user, passwordTarget.id, passwordForm.password);
      setPasswordModalOpen(false);
      setPasswordTarget(null);
      setPasswordForm({ password: "", confirm: "" });
    } catch (err) {
      setPasswordError("Não foi possível salvar a senha.");
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const handleRemovePassword = async () => {
    if (!user || !activeManagement) {
      return;
    }

    setRemovePasswordError("");

    if (!isValidNumericPassword(removePasswordValue)) {
      setRemovePasswordError("Use uma senha numérica de 4 a 12 dígitos.");
      return;
    }

    setRemovePasswordSubmitting(true);
    try {
      await removeManagementPassword(
        user,
        activeManagement.id,
        removePasswordValue,
      );
      setRemovePasswordOpen(false);
      setRemovePasswordValue("");
    } catch (err) {
      setRemovePasswordError("Senha inválida.");
    } finally {
      setRemovePasswordSubmitting(false);
    }
  };

  const handleDeleteManagement = async () => {
    if (!user || !deleteTarget) {
      return;
    }

    setDeleteError("");

    if (deleteTarget.hasPassword && !isValidNumericPassword(deletePassword)) {
      setDeleteError("Informe a senha numérica da conta.");
      return;
    }

    setDeleteSubmitting(true);
    try {
      await deleteManagementAccount(
        user,
        deleteTarget.id,
        deleteTarget.hasPassword ? deletePassword : undefined,
      );
      setDeleteModalOpen(false);
      setDeleteTarget(null);
      setDeletePassword("");
    } catch (err) {
      setDeleteError("Não foi possível excluir a conta.");
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <DefaultLayout>
      <AuthGuard>
        <section className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black tracking-tight md:text-4xl">
                Contas e perfis financeiros
              </h1>
              <p className="text-sm text-default-500">
                Organize por pessoa, empresa ou objetivo com contas separadas.
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-default-500">
                    Contas de gestão
                  </span>
                  <Chip variant="flat">{managementAccounts.length}</Chip>
                </div>
                <Button
                  className="bg-foreground text-background"
                  radius="full"
                  size="sm"
                  startContent={<Add size={14} />}
                  onPress={openCreateManagement}
                >
                  Criar conta
                </Button>
              </CardHeader>
              <CardBody className="gap-3">
                {managementAccounts.length === 0 ? (
                  <Alert color="warning">
                    Crie sua conta de gestão para liberar lançamentos.
                  </Alert>
                ) : (
                  <div className="grid gap-3">
                    {managementAccounts.map((account: ManagementAccount) => (
                      <div
                        key={account.id}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                          activeManagementId === account.id
                            ? "border-foreground"
                            : "border-default-200"
                        }`}
                        onClick={() => setActiveManagementId(account.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setActiveManagementId(account.id);
                          }
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-default-100">
                            <Wallet size={16} />
                          </span>
                          <div>
                            <p className="text-sm font-semibold">
                              {account.name}
                            </p>
                            <p className="text-xs text-default-500">
                              {activeManagementId === account.id
                                ? "Conta ativa"
                                : "Selecionar"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {account.hasPassword ? (
                            <Chip size="sm" variant="flat" color="warning">
                              Protegida
                            </Chip>
                          ) : null}
                          <Chip
                            size="sm"
                            variant="flat"
                            color={
                              activeManagementId === account.id
                                ? "success"
                                : "default"
                            }
                          >
                            {activeManagementId === account.id
                              ? "Ativa"
                              : "Livre"}
                          </Chip>
                          <div
                            className="pointer-events-auto"
                            onClick={(event) => {
                              event.stopPropagation();
                            }}
                            role="presentation"
                          >
                            <Button
                              isIconOnly
                              radius="full"
                              size="sm"
                              variant="light"
                              onPress={() => openDeleteManagementModal(account)}
                            >
                              <Trash size={16} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {activeManagement ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      className="border-default-300"
                      radius="full"
                      startContent={<Lock size={16} />}
                      variant="bordered"
                      onPress={() => openPasswordModal(activeManagement)}
                    >
                      {activeManagement.hasPassword
                        ? "Alterar senha da conta ativa"
                        : "Definir senha da conta ativa"}
                    </Button>
                    {activeManagement.hasPassword ? (
                      <Button
                        className="border-danger-300 text-danger-600"
                        radius="full"
                        startContent={<Lock size={16} />}
                        variant="bordered"
                        onPress={openRemovePasswordModal}
                      >
                        Remover senha
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </CardBody>
            </Card>

            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-default-500">
                    Contas financeiras
                  </span>
                  <Chip variant="flat">{accounts.length}</Chip>
                </div>
                <Button
                  className="bg-foreground text-background"
                  isDisabled={!activeManagement}
                  radius="full"
                  size="sm"
                  startContent={<Add size={14} />}
                  onPress={openCreateAccount}
                >
                  Criar conta
                </Button>
              </CardHeader>
              <CardBody className="gap-3">
                {!activeManagement ? (
                  <Alert color="warning">
                    Selecione uma conta de gestão para cadastrar contas.
                  </Alert>
                ) : accounts.length === 0 ? (
                  <Alert color="warning">
                    Nenhuma conta financeira criada ainda.
                  </Alert>
                ) : (
                  <div className="grid gap-3">
                    {accounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-default-200 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-semibold">
                            {account.name}
                          </p>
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
                        <div className="flex items-center gap-2">
                          <Button
                            isIconOnly
                            radius="full"
                            size="sm"
                            variant="light"
                            onPress={() => handleEditAccount(account)}
                          >
                            <Edit2 size={16} />
                          </Button>
                          <Button
                            isIconOnly
                            radius="full"
                            size="sm"
                            variant="light"
                            onPress={() => handleDeleteAccount(account.id)}
                          >
                            <Trash size={16} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </section>
      </AuthGuard>
      <Modal
        isOpen={managementModalOpen}
        placement="center"
        size="sm"
        onOpenChange={setManagementModalOpen}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Nova conta de gestão</ModalHeader>
              <ModalBody className="gap-3">
                <Input
                  label="Nome"
                  placeholder="Ex: Pessoal, Empresa, Família"
                  value={managementName}
                  onValueChange={setManagementName}
                />
                <Input
                  inputMode="numeric"
                  label="Senha numérica (opcional)"
                  pattern="[0-9]*"
                  type="password"
                  value={managementPassword}
                  onValueChange={(value) =>
                    setManagementPasswordValue(value.replace(/\D/g, ""))
                  }
                />
                <Input
                  inputMode="numeric"
                  label="Confirmar senha"
                  pattern="[0-9]*"
                  type="password"
                  value={managementPasswordConfirm}
                  onValueChange={(value) =>
                    setManagementPasswordConfirm(value.replace(/\D/g, ""))
                  }
                />
                {managementError ? (
                  <Alert color="danger">{managementError}</Alert>
                ) : null}
              </ModalBody>
              <ModalFooter>
                <Button
                  radius="full"
                  variant="light"
                  onPress={() => {
                    setManagementError("");
                    onClose();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-foreground text-background"
                  radius="full"
                  onPress={handleCreateManagement}
                >
                  Criar conta
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
      <Modal
        isOpen={accountModalOpen}
        placement="center"
        size="sm"
        onOpenChange={setAccountModalOpen}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>
                {editingAccount ? "Editar conta" : "Nova conta financeira"}
              </ModalHeader>
              <ModalBody className="gap-3">
                <Input
                  label="Nome"
                  placeholder="Ex: Nubank, Caixa, Carteira"
                  value={accountForm.name}
                  onValueChange={(value) =>
                    setAccountForm((prev) => ({ ...prev, name: value }))
                  }
                />
                <Input
                  inputMode="decimal"
                  label="Saldo inicial"
                  placeholder="0,00"
                  type="text"
                  value={accountForm.openingBalance}
                  onValueChange={(value) =>
                    setAccountForm((prev) => ({
                      ...prev,
                      openingBalance: formatCurrencyInput(value),
                    }))
                  }
                />
                {accountError ? (
                  <Alert color="danger">{accountError}</Alert>
                ) : null}
              </ModalBody>
              <ModalFooter>
                <Button
                  radius="full"
                  variant="light"
                  onPress={() => {
                    setEditingAccount(null);
                    setAccountForm({ name: "", openingBalance: "" });
                    setAccountError("");
                    onClose();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-foreground text-background"
                  radius="full"
                  onPress={
                    editingAccount ? handleUpdateAccount : handleCreateAccount
                  }
                >
                  {editingAccount ? "Salvar alterações" : "Criar conta"}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
      <Modal
        isOpen={passwordModalOpen}
        placement="center"
        size="sm"
        onOpenChange={setPasswordModalOpen}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Senha da conta de gestão</ModalHeader>
              <ModalBody className="gap-3">
                <p className="text-sm text-default-500">
                  Defina uma senha numérica para{" "}
                  <strong className="text-foreground">
                    {passwordTarget?.name}
                  </strong>
                  .
                </p>
                <Input
                  inputMode="numeric"
                  label="Nova senha"
                  pattern="[0-9]*"
                  type="password"
                  value={passwordForm.password}
                  onValueChange={(value) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      password: value.replace(/\D/g, ""),
                    }))
                  }
                />
                <Input
                  inputMode="numeric"
                  label="Confirmar senha"
                  pattern="[0-9]*"
                  type="password"
                  value={passwordForm.confirm}
                  onValueChange={(value) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      confirm: value.replace(/\D/g, ""),
                    }))
                  }
                />
                {passwordError ? (
                  <Alert color="danger">{passwordError}</Alert>
                ) : null}
              </ModalBody>
              <ModalFooter>
                <Button
                  radius="full"
                  variant="light"
                  onPress={() => {
                    setPasswordForm({ password: "", confirm: "" });
                    setPasswordError("");
                    onClose();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-foreground text-background"
                  isLoading={passwordSubmitting}
                  radius="full"
                  onPress={handleSavePassword}
                >
                  Salvar senha
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
      <Modal
        isOpen={removePasswordOpen}
        placement="center"
        size="sm"
        onOpenChange={setRemovePasswordOpen}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Remover senha da conta</ModalHeader>
              <ModalBody className="gap-3">
                <p className="text-sm text-default-500">
                  Confirme a senha numérica para remover a proteção de{" "}
                  <strong className="text-foreground">
                    {activeManagement?.name}
                  </strong>
                  .
                </p>
                <Input
                  inputMode="numeric"
                  label="Senha atual"
                  pattern="[0-9]*"
                  type="password"
                  value={removePasswordValue}
                  onValueChange={(value) =>
                    setRemovePasswordValue(value.replace(/\D/g, ""))
                  }
                />
                {removePasswordError ? (
                  <Alert color="danger">{removePasswordError}</Alert>
                ) : null}
              </ModalBody>
              <ModalFooter>
                <Button
                  radius="full"
                  variant="light"
                  onPress={() => {
                    setRemovePasswordValue("");
                    setRemovePasswordError("");
                    onClose();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-danger-500 text-white"
                  isLoading={removePasswordSubmitting}
                  radius="full"
                  onPress={handleRemovePassword}
                >
                  Remover senha
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
      <Modal
        isOpen={deleteModalOpen}
        placement="center"
        size="sm"
        onOpenChange={setDeleteModalOpen}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Excluir conta de gestão</ModalHeader>
              <ModalBody className="gap-3">
                <p className="text-sm text-default-500">
                  Essa ação remove a carteira{" "}
                  <strong className="text-foreground">
                    {deleteTarget?.name}
                  </strong>{" "}
                  e todas as contas financeiras, transações e cartões
                  vinculados. Essa ação não pode ser desfeita.
                </p>
                {deleteTarget?.hasPassword ? (
                  <Input
                    inputMode="numeric"
                    label="Senha da conta"
                    pattern="[0-9]*"
                    type="password"
                    value={deletePassword}
                    onValueChange={(value) =>
                      setDeletePassword(value.replace(/\D/g, ""))
                    }
                  />
                ) : null}
                {deleteError ? (
                  <Alert color="danger">{deleteError}</Alert>
                ) : null}
              </ModalBody>
              <ModalFooter>
                <Button
                  radius="full"
                  variant="light"
                  onPress={() => {
                    setDeletePassword("");
                    setDeleteError("");
                    onClose();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-danger-500 text-white"
                  isLoading={deleteSubmitting}
                  radius="full"
                  onPress={handleDeleteManagement}
                >
                  Excluir definitivamente
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </DefaultLayout>
  );
}
