import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/modal";
import { Select, SelectItem } from "@heroui/select";
import { Alert } from "@heroui/alert";

import { useAuth } from "@/contexts/auth-context";
import { useManagement } from "@/contexts/management-context";

const isValidNumericPassword = (value: string) =>
  /^\d{4,12}$/.test(value);

export const ManagementGate = () => {
  const router = useRouter();
  const { user } = useAuth();
  const {
    managementAccounts,
    activeManagementId,
    setActiveManagementId,
    lastUnlockedManagementId,
    requiresUnlock,
    unlockManagement,
  } = useManagement();
  const [selectedId, setSelectedId] = useState<string>("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const needsSetup = !!user && managementAccounts.length === 0;
  const isOnAccountsPage = router.pathname === "/contas";
  const needsSelection =
    !!user && managementAccounts.length > 0 && !activeManagementId;
  const needsUnlock = !!user && !!activeManagementId && requiresUnlock;
  const shouldHideGate = needsSetup && isOnAccountsPage;

  const activeAccount = useMemo(
    () =>
      managementAccounts.find((account) => account.id === activeManagementId) ||
      null,
    [managementAccounts, activeManagementId],
  );

  const isOpen =
    !shouldHideGate &&
    ((needsSetup && !isOnAccountsPage) || needsSelection || needsUnlock);
  const canDismiss = needsUnlock && !!lastUnlockedManagementId;

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (needsUnlock && activeManagementId) {
      setSelectedId(activeManagementId);
    } else {
      setSelectedId("");
    }
    setPassword("");
    setError("");
  }, [isOpen, needsUnlock, activeManagementId]);

  const handleSelect = () => {
    if (!selectedId) {
      setError("Selecione uma conta para continuar.");
      return;
    }
    setActiveManagementId(selectedId);
    setPassword("");
    setError("");
  };

  const handleUnlock = async () => {
    setError("");
    if (!selectedId) {
      setError("Selecione a carteira que deseja acessar.");
      return;
    }
    if (!isValidNumericPassword(password)) {
      setError("Use uma senha numérica de 4 a 12 dígitos.");
      return;
    }

    setSubmitting(true);
    try {
      await unlockManagement(password);
      setPassword("");
    } catch (err) {
      setError("Senha inválida para esta conta.");
    } finally {
      setSubmitting(false);
    }
  };

  if (shouldHideGate) {
    return null;
  }

  return (
    <Modal
      hideCloseButton={!canDismiss}
      isDismissable={canDismiss}
      isOpen={isOpen}
      placement="center"
      size="md"
      onOpenChange={(open) => {
        if (!open && canDismiss) {
          setPassword("");
          setError("");
          setActiveManagementId(lastUnlockedManagementId, {
            preserveSession: true,
          });
        }
      }}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          {needsSetup
            ? "Crie sua carteira"
            : needsSelection
            ? "Selecione a carteira"
            : "Desbloqueie a carteira"}
        </ModalHeader>
        <ModalBody className="gap-3">
          {needsSetup ? (
            <p className="text-sm text-default-500">
              Antes de lançar transações, crie uma carteira (conta de gestão).
            </p>
          ) : null}
          {needsSelection || needsUnlock ? (
            <Select
              aria-label="Carteira"
              placeholder="Escolha uma carteira"
              selectedKeys={
                selectedId ? new Set([selectedId]) : new Set()
              }
              onSelectionChange={(keys) => {
                const [value] = Array.from(keys);
                const nextId = value ? (value as string) : "";

                setSelectedId(nextId);
                if (nextId) {
                  setActiveManagementId(nextId);
                  setPassword("");
                  setError("");
                }
              }}
            >
              {managementAccounts.map((account) => (
                <SelectItem key={account.id}>{account.name}</SelectItem>
              ))}
            </Select>
          ) : null}
          {needsUnlock ? (
            <>
              <p className="text-sm text-default-500">
                Digite a senha numérica da carteira{" "}
                <strong className="text-foreground">
                  {activeAccount?.name || "selecionada"}
                </strong>
                .
              </p>
              <Input
                inputMode="numeric"
                label="Senha numérica"
                pattern="[0-9]*"
                type="password"
                value={password}
                onValueChange={(value) =>
                  setPassword(value.replace(/\D/g, ""))
                }
              />
            </>
          ) : null}
          {error ? <Alert color="danger">{error}</Alert> : null}
        </ModalBody>
        <ModalFooter>
          {needsSetup ? (
            <Button
              className="bg-foreground text-background"
              radius="full"
              onPress={() => router.push("/contas")}
            >
              Criar carteira
            </Button>
          ) : null}
          {needsSelection ? (
            <Button
              className="bg-foreground text-background"
              radius="full"
              onPress={handleSelect}
            >
              Continuar
            </Button>
          ) : null}
          {needsUnlock ? (
            <Button
              className="bg-foreground text-background"
              isLoading={submitting}
              radius="full"
              onPress={handleUnlock}
            >
              Desbloquear
            </Button>
          ) : null}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
