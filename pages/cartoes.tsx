import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Button } from "@heroui/button";
import { DatePicker } from "@heroui/date-picker";
import { Input } from "@heroui/input";
import { Select, SelectItem } from "@heroui/select";
import { Chip } from "@heroui/chip";
import { Alert } from "@heroui/alert";
import { Skeleton } from "@heroui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/table";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/modal";
import {
  Add,
  Card as CardIcon,
  CloseCircle,
  Edit2,
  TickCircle,
  Trash,
} from "iconsax-react";
import { parseDate } from "@internationalized/date";

import DefaultLayout from "@/layouts/default";
import { AuthGuard } from "@/components/auth-guard";
import { MonthPicker } from "@/components/month-picker";
import { CardVisual } from "@/components/card-visual";
import { useAuth } from "@/contexts/auth-context";
import { useManagement } from "@/contexts/management-context";
import { db } from "@/lib/firebase";
import {
  formatCurrency,
  formatCurrencyInput,
  formatCurrencyInputFromNumber,
  parseCurrency,
} from "@/lib/format";
import { buildInstallments } from "@/lib/installments";
import { getMonthId } from "@/lib/month";
import { CardInstallment, CardPurchase, CreditCard } from "@/types/finance";

const getTodayDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function CartoesPage() {
  const { user } = useAuth();
  const { unlockedManagementId } = useManagement();
  const [month, setMonth] = useState(getMonthId());
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [purchases, setPurchases] = useState<CardPurchase[]>([]);
  const [installments, setInstallments] = useState<CardInstallment[]>([]);
  const [loadingCards, setLoadingCards] = useState(true);
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [loadingInstallments, setLoadingInstallments] = useState(true);
  const [cardError, setCardError] = useState("");
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CreditCard | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<CardPurchase | null>(
    null,
  );

  const [cardForm, setCardForm] = useState({
    name: "",
    closingDay: "20",
    dueDay: "7",
  });

  const [purchaseForm, setPurchaseForm] = useState({
    cardId: "",
    description: "",
    totalAmount: "",
    purchaseDate: getTodayDate(),
    installments: "1",
    firstReferenceMonth: getMonthId(),
  });

  useEffect(() => {
    if (!user || !unlockedManagementId) {
      setCards([]);
      setPurchases([]);
      setInstallments([]);
      setLoadingCards(false);
      setLoadingPurchases(false);
      setLoadingInstallments(false);
      return;
    }

    setLoadingCards(true);
    setLoadingPurchases(true);
    setLoadingInstallments(true);

    const cardsQuery = query(
      collection(db, "creditCards"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
    );
    const purchasesQuery = query(
      collection(db, "cardPurchases"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
    );
    const installmentsQuery = query(
      collection(db, "cardInstallments"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
      where("referenceMonth", "==", month),
    );

    const unsubscribeCards = onSnapshot(cardsQuery, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<CreditCard, "id">;

        return { ...data, id: docSnap.id };
      });

      nextItems.sort((a, b) => a.name.localeCompare(b.name));
      setCards(nextItems);
      setLoadingCards(false);
    });

    const unsubscribePurchases = onSnapshot(purchasesQuery, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<CardPurchase, "id">;

        return { ...data, id: docSnap.id };
      });

      nextItems.sort((a, b) => b.createdAt - a.createdAt);
      setPurchases(nextItems);
      setLoadingPurchases(false);
    });

    const unsubscribeInstallments = onSnapshot(
      installmentsQuery,
      (snapshot) => {
        const nextItems = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as Omit<CardInstallment, "id">;

          return { ...data, id: docSnap.id };
        });

        nextItems.sort((a, b) => a.installmentNumber - b.installmentNumber);
        setInstallments(nextItems);
        setLoadingInstallments(false);
      },
    );

    return () => {
      unsubscribeCards();
      unsubscribePurchases();
      unsubscribeInstallments();
    };
  }, [user, unlockedManagementId, month]);

  useEffect(() => {
    if (!purchaseForm.cardId && cards.length > 0) {
      setPurchaseForm((prev) => ({ ...prev, cardId: cards[0].id }));
    }
  }, [cards, purchaseForm.cardId]);

  const openCreateCard = () => {
    setEditingCard(null);
    setCardForm({ name: "", closingDay: "20", dueDay: "7" });
    setCardError("");
    setIsCardModalOpen(true);
  };

  const openEditCard = (card: CreditCard) => {
    setEditingCard(card);
    setCardForm({
      name: card.name,
      closingDay: String(card.closingDay),
      dueDay: String(card.dueDay),
    });
    setCardError("");
    setIsCardModalOpen(true);
  };

  const openDeleteCard = (card: CreditCard) => {
    setDeleteTarget(card);
    setDeleteError("");
    setIsDeleteModalOpen(true);
  };

  const cardMap = useMemo(() => {
    return cards.reduce<Record<string, CreditCard>>((acc, card) => {
      acc[card.id] = card;

      return acc;
    }, {});
  }, [cards]);

  const purchaseMap = useMemo(() => {
    return purchases.reduce<Record<string, CardPurchase>>((acc, purchase) => {
      acc[purchase.id] = purchase;

      return acc;
    }, {});
  }, [purchases]);

  const totalsByCard = useMemo(() => {
    const totals: Record<string, { due: number; paid: number }> = {};

    installments.forEach((item) => {
      if (!totals[item.cardId]) {
        totals[item.cardId] = { due: 0, paid: 0 };
      }
      totals[item.cardId].due += item.amount || 0;
      if (item.status === "PAID") {
        totals[item.cardId].paid += item.amount || 0;
      }
    });

    return totals;
  }, [installments]);

  const handleSaveCard = async () => {
    if (!user || !unlockedManagementId) {
      setCardError("Selecione e desbloqueie uma conta de gestão.");
      return;
    }

    if (!cardForm.name) {
      setCardError("Informe o nome do cartão.");

      return;
    }

    setCardError("");

    const closingDay = Number(cardForm.closingDay);
    const dueDay = Number(cardForm.dueDay);

    if (
      Number.isNaN(closingDay) ||
      Number.isNaN(dueDay) ||
      closingDay < 1 ||
      closingDay > 31 ||
      dueDay < 1 ||
      dueDay > 31
    ) {
      setCardError("Informe dias válidos entre 1 e 31.");

      return;
    }

    try {
      if (editingCard) {
        await updateDoc(doc(db, "creditCards", editingCard.id), {
          userId: editingCard.userId,
          managementAccountId: editingCard.managementAccountId,
          name: cardForm.name.trim(),
          closingDay,
          dueDay,
          createdAt: editingCard.createdAt,
          updatedAt: Date.now(),
        });
      } else {
        await addDoc(collection(db, "creditCards"), {
          userId: user.uid,
          managementAccountId: unlockedManagementId,
          name: cardForm.name.trim(),
          closingDay,
          dueDay,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    } catch (err) {
      setCardError("Não foi possível salvar o cartão.");

      return;
    }

    setCardForm({ name: "", closingDay: "20", dueDay: "7" });
    setCardError("");
    setEditingCard(null);
    setIsCardModalOpen(false);
  };

  const deleteWithBatch = async (docs: { ref: ReturnType<typeof doc> }[]) => {
    const chunkSize = 400;

    for (let i = 0; i < docs.length; i += chunkSize) {
      const batch = writeBatch(db);

      docs.slice(i, i + chunkSize).forEach((item) => batch.delete(item.ref));
      await batch.commit();
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!user || !unlockedManagementId) {
      throw new Error("Selecione e desbloqueie uma conta de gestão.");
    }

    const purchasesQuery = query(
      collection(db, "cardPurchases"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
    );
    const installmentsQuery = query(
      collection(db, "cardInstallments"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
    );

    const [purchaseSnap, installmentSnap] = await Promise.all([
      getDocs(purchasesQuery),
      getDocs(installmentsQuery),
    ]);

    const purchaseRefs = purchaseSnap.docs
      .filter((docSnap) => docSnap.data().cardId === cardId)
      .map((docSnap) => ({ ref: docSnap.ref }));
    const installmentRefs = installmentSnap.docs
      .filter((docSnap) => docSnap.data().cardId === cardId)
      .map((docSnap) => ({ ref: docSnap.ref }));

    await deleteWithBatch(purchaseRefs);
    await deleteWithBatch(installmentRefs);
    await deleteDoc(doc(db, "creditCards", cardId));
  };

  const confirmDeleteCard = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleteSubmitting(true);
    setDeleteError("");

    try {
      await handleDeleteCard(deleteTarget.id);
      setIsDeleteModalOpen(false);
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError("Não foi possível apagar o cartão.");
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const openCreatePurchase = () => {
    setEditingPurchase(null);
    setPurchaseError("");
    setPurchaseForm({
      cardId: purchaseForm.cardId || cards[0]?.id || "",
      description: "",
      totalAmount: "",
      purchaseDate: getTodayDate(),
      installments: "1",
      firstReferenceMonth: getMonthId(),
    });
    setIsPurchaseModalOpen(true);
  };

  const openEditPurchase = (purchase: CardPurchase) => {
    setEditingPurchase(purchase);
    setPurchaseError("");
    setPurchaseForm({
      cardId: purchase.cardId,
      description: purchase.description,
      totalAmount: formatCurrencyInputFromNumber(purchase.totalAmount),
      purchaseDate: purchase.purchaseDate,
      installments: String(purchase.installments),
      firstReferenceMonth: purchase.firstReferenceMonth,
    });
    setIsPurchaseModalOpen(true);
  };

  const handleSavePurchase = async () => {
    if (!user || !unlockedManagementId) {
      setPurchaseError("Selecione e desbloqueie uma conta de gestão.");
      return;
    }

    if (!purchaseForm.cardId) {
      setPurchaseError("Selecione o cartão.");
      return;
    }

    if (!purchaseForm.description) {
      setPurchaseError("Informe a descrição.");
      return;
    }

    const totalAmount = parseCurrency(purchaseForm.totalAmount);
    const installmentsCount = Math.max(
      1,
      Math.floor(Number(purchaseForm.installments)),
    );

    if (
      totalAmount <= 0 ||
      Number.isNaN(installmentsCount) ||
      !purchaseForm.firstReferenceMonth ||
      !purchaseForm.purchaseDate
    ) {
      setPurchaseError("Preencha valor, parcelas e datas corretamente.");
      return;
    }

    const now = Date.now();

    try {
      if (editingPurchase) {
        const purchaseRef = doc(db, "cardPurchases", editingPurchase.id);
        const installmentsQuery = query(
          collection(db, "cardInstallments"),
          where("purchaseId", "==", editingPurchase.id),
        );
        const installmentSnap = await getDocs(installmentsQuery);
        const batch = writeBatch(db);

        installmentSnap.docs.forEach((docSnap) => batch.delete(docSnap.ref));

        batch.update(purchaseRef, {
          cardId: purchaseForm.cardId,
          description: purchaseForm.description.trim(),
          totalAmount,
          purchaseDate: purchaseForm.purchaseDate,
          installments: installmentsCount,
          firstReferenceMonth: purchaseForm.firstReferenceMonth,
          updatedAt: now,
        });

        const installmentItems = buildInstallments(
          totalAmount,
          installmentsCount,
          purchaseForm.firstReferenceMonth,
        );

        installmentItems.forEach((installment) => {
          const installmentRef = doc(collection(db, "cardInstallments"));

          batch.set(installmentRef, {
            userId: user.uid,
            managementAccountId: unlockedManagementId,
            cardId: purchaseForm.cardId,
            purchaseId: editingPurchase.id,
            referenceMonth: installment.referenceMonth,
            installmentNumber: installment.installmentNumber,
            installmentsTotal: installment.installmentsTotal,
            amount: installment.amount,
            status: "PENDING",
            paidAt: null,
            createdAt: now,
            updatedAt: now,
          });
        });

        await batch.commit();
      } else {
        const purchaseRef = doc(collection(db, "cardPurchases"));
        const batch = writeBatch(db);

        batch.set(purchaseRef, {
          userId: user.uid,
          managementAccountId: unlockedManagementId,
          cardId: purchaseForm.cardId,
          description: purchaseForm.description.trim(),
          totalAmount,
          purchaseDate: purchaseForm.purchaseDate,
          installments: installmentsCount,
          firstReferenceMonth: purchaseForm.firstReferenceMonth,
          createdAt: now,
          updatedAt: now,
        });

        const installmentItems = buildInstallments(
          totalAmount,
          installmentsCount,
          purchaseForm.firstReferenceMonth,
        );

        installmentItems.forEach((installment) => {
          const installmentRef = doc(collection(db, "cardInstallments"));

          batch.set(installmentRef, {
            userId: user.uid,
            managementAccountId: unlockedManagementId,
            cardId: purchaseForm.cardId,
            purchaseId: purchaseRef.id,
            referenceMonth: installment.referenceMonth,
            installmentNumber: installment.installmentNumber,
            installmentsTotal: installment.installmentsTotal,
            amount: installment.amount,
            status: "PENDING",
            paidAt: null,
            createdAt: now,
            updatedAt: now,
          });
        });

        await batch.commit();
      }
    } catch (err) {
      setPurchaseError("Não foi possível salvar a compra.");
      return;
    }

    setEditingPurchase(null);
    setIsPurchaseModalOpen(false);
    setPurchaseForm({
      cardId: purchaseForm.cardId,
      description: "",
      totalAmount: "",
      purchaseDate: getTodayDate(),
      installments: "1",
      firstReferenceMonth: getMonthId(),
    });
    setPurchaseError("");
  };

  const handleDeletePurchase = async (purchaseId: string) => {
    const installmentsQuery = query(
      collection(db, "cardInstallments"),
      where("purchaseId", "==", purchaseId),
    );
    const installmentSnap = await getDocs(installmentsQuery);

    await deleteWithBatch(
      installmentSnap.docs.map((docSnap) => ({ ref: docSnap.ref })),
    );
    await deleteDoc(doc(db, "cardPurchases", purchaseId));
  };

  const toggleInstallmentPaid = async (item: CardInstallment) => {
    const nextStatus = item.status === "PAID" ? "PENDING" : "PAID";
    const paidAt = nextStatus === "PAID" ? getTodayDate() : null;

    await updateDoc(doc(db, "cardInstallments", item.id), {
      status: nextStatus,
      paidAt,
      updatedAt: Date.now(),
    });
  };

  const totalDue = installments.reduce(
    (acc, item) => acc + (item.amount || 0),
    0,
  );
  const totalPaid = installments
    .filter((item) => item.status === "PAID")
    .reduce((acc, item) => acc + (item.amount || 0), 0);

  return (
    <DefaultLayout>
      <AuthGuard>
        <section className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black tracking-tight md:text-4xl">
                Cartões e faturas
              </h1>
            </div>
            <MonthPicker
              className="max-w-[260px]"
              label="Mês da fatura"
              value={month}
              onValueChange={setMonth}
            />
          </div>

          {!unlockedManagementId ? (
            <Alert color="warning">
              Selecione e desbloqueie uma conta de gestão para trabalhar com cartões.
            </Alert>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border border-default-200 shadow-none lg:col-span-3">
              <CardHeader className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-default-500">
                    Cartões cadastrados
                  </span>
                  <Chip variant="flat">{cards.length}</Chip>
                </div>
                <Button
                  className="bg-foreground text-background"
                  radius="full"
                  size="sm"
                  startContent={<Add size={16} />}
                  onPress={openCreateCard}
                >
                  Novo cartão
                </Button>
              </CardHeader>
              <CardBody className="gap-3">
                {loadingCards ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-14 w-full rounded-2xl" />
                    <Skeleton className="h-14 w-5/6 rounded-2xl" />
                  </div>
                ) : cards.length === 0 ? (
                  <span className="text-sm text-default-500">
                    Cadastre seu primeiro cartão para iniciar.
                  </span>
                ) : (
                  cards.map((card) => (
                    <div
                      key={card.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-default-200 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <CardVisual label={card.name} />
                        <div>
                          <p className="text-sm font-semibold">{card.name}</p>
                          <p className="text-xs text-default-500">
                            Fecha dia {card.closingDay} · Vence dia {card.dueDay}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <div className="text-right">
                          <p className="text-default-500">Fatura</p>
                          <p className="font-semibold text-rose-600">
                            {formatCurrency(totalsByCard[card.id]?.due || 0)}
                          </p>
                        </div>
                        <Button
                          isIconOnly
                          radius="full"
                          size="sm"
                          variant="light"
                          onPress={() => openEditCard(card)}
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          isIconOnly
                          radius="full"
                          size="sm"
                          variant="light"
                          onPress={() => openDeleteCard(card)}
                        >
                          <Trash size={16} />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center justify-between">
                <span className="text-sm font-semibold text-default-500">
                  Compras no cartão
                </span>
                <Button
                  className="bg-foreground text-background"
                  isDisabled={cards.length === 0}
                  radius="full"
                  size="sm"
                  startContent={<Add size={16} />}
                  onPress={openCreatePurchase}
                >
                  Registrar compra
                </Button>
              </CardHeader>
              <CardBody className="gap-3">
                {cards.length === 0 ? (
                  <Alert color="warning">
                    Cadastre um cartão para registrar compras.
                  </Alert>
                ) : (
                  <div className="flex flex-col gap-3 text-sm text-default-500">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-default-100">
                        <CardIcon size={16} />
                      </span>
                      <div>
                        <p className="font-semibold text-foreground">
                          Compras parceladas organizadas
                        </p>
                        <p className="text-xs text-default-500">
                          Ajuste descrição, valor e parcelas direto no modal.
                        </p>
                      </div>
                    </div>
                    <span>
                      Total de compras registradas:{" "}
                      <span className="font-semibold text-foreground">
                        {purchases.length}
                      </span>
                    </span>
                  </div>
                )}
              </CardBody>
            </Card>

            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center justify-between">
                <span className="text-sm font-semibold text-default-500">
                  Compras registradas
                </span>
                <Chip variant="flat">{purchases.length}</Chip>
              </CardHeader>
              <CardBody>
                {loadingPurchases ? (
                  <div className="grid gap-3">
                    <Skeleton className="h-6 w-full rounded-full" />
                    <Skeleton className="h-6 w-5/6 rounded-full" />
                    <Skeleton className="h-6 w-2/3 rounded-full" />
                  </div>
                ) : (
                  <Table removeWrapper aria-label="Compras no cartão">
                    <TableHeader>
                      <TableColumn>Descrição</TableColumn>
                      <TableColumn>Cartão</TableColumn>
                      <TableColumn>Total</TableColumn>
                      <TableColumn>Parcelas</TableColumn>
                      <TableColumn>Ações</TableColumn>
                    </TableHeader>
                    <TableBody
                      emptyContent="Nenhuma compra registrada."
                      items={purchases}
                    >
                      {(item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.description}</TableCell>
                          <TableCell>
                            {cardMap[item.cardId]?.name || "-"}
                          </TableCell>
                          <TableCell className="text-rose-600">
                            {formatCurrency(item.totalAmount)}
                          </TableCell>
                          <TableCell>
                            {item.installments}x · {item.firstReferenceMonth}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                isIconOnly
                                radius="full"
                                size="sm"
                                variant="light"
                                onPress={() => openEditPurchase(item)}
                              >
                                <Edit2 size={16} />
                              </Button>
                              <Button
                                isIconOnly
                                radius="full"
                                size="sm"
                                variant="light"
                                onPress={() => handleDeletePurchase(item.id)}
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
          </div>

          <Card className="border border-default-200 shadow-none">
            <CardHeader className="flex items-center justify-between">
              <span className="text-sm font-semibold text-default-500">
                Fatura do mês
              </span>
              <div className="flex items-center gap-3 text-sm">
                <span className="text-default-500">Total</span>
                <span className="font-semibold text-rose-600">
                  {formatCurrency(totalDue)}
                </span>
                <span className="text-default-500">Pago</span>
                <span className="font-semibold text-rose-600">
                  {formatCurrency(totalPaid)}
                </span>
              </div>
            </CardHeader>
            <CardBody>
              {loadingInstallments ? (
                <div className="grid gap-3">
                  <Skeleton className="h-6 w-full rounded-full" />
                  <Skeleton className="h-6 w-5/6 rounded-full" />
                  <Skeleton className="h-6 w-2/3 rounded-full" />
                </div>
              ) : (
                <Table removeWrapper aria-label="Parcelas do mês">
                  <TableHeader>
                    <TableColumn>Compra</TableColumn>
                    <TableColumn>Cartão</TableColumn>
                    <TableColumn>Parcela</TableColumn>
                    <TableColumn>Valor</TableColumn>
                    <TableColumn>Status</TableColumn>
                    <TableColumn>Ação</TableColumn>
                  </TableHeader>
                  <TableBody
                    emptyContent="Sem parcelas neste mês."
                    items={installments}
                  >
                    {(item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          {purchaseMap[item.purchaseId]?.description || "-"}
                        </TableCell>
                        <TableCell>
                          {cardMap[item.cardId]?.name || "-"}
                        </TableCell>
                        <TableCell>
                          {item.installmentNumber}/{item.installmentsTotal}
                        </TableCell>
                        <TableCell className="text-rose-600">
                          {formatCurrency(item.amount)}
                        </TableCell>
                        <TableCell>
                          <Chip
                            color={item.status === "PAID" ? "success" : "danger"}
                            size="sm"
                            variant="flat"
                          >
                            {item.status === "PAID" ? "Pago" : "Pendente"}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <Button
                            isIconOnly
                            radius="full"
                            size="sm"
                            variant="light"
                            onPress={() => toggleInstallmentPaid(item)}
                          >
                            {item.status === "PAID" ? (
                              <CloseCircle size={16} />
                            ) : (
                              <TickCircle size={16} />
                            )}
                          </Button>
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
        isOpen={isCardModalOpen}
        placement="center"
        size="md"
        onOpenChange={(open) => {
          setIsCardModalOpen(open);
          if (!open) {
            setEditingCard(null);
            setCardError("");
          }
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>
                {editingCard ? "Editar cartão" : "Novo cartão"}
              </ModalHeader>
              <ModalBody className="gap-3">
                {cardError ? <Alert color="danger">{cardError}</Alert> : null}
                <Input
                  label="Nome"
                  value={cardForm.name}
                  onValueChange={(value) =>
                    setCardForm((prev) => ({ ...prev, name: value }))
                  }
                />
                <Input
                  label="Dia de fechamento"
                  max={31}
                  min={1}
                  type="number"
                  value={cardForm.closingDay}
                  onValueChange={(value) =>
                    setCardForm((prev) => ({ ...prev, closingDay: value }))
                  }
                />
                <Input
                  label="Dia de vencimento"
                  max={31}
                  min={1}
                  type="number"
                  value={cardForm.dueDay}
                  onValueChange={(value) =>
                    setCardForm((prev) => ({ ...prev, dueDay: value }))
                  }
                />
              </ModalBody>
              <ModalFooter>
                <Button radius="full" variant="bordered" onPress={onClose}>
                  Cancelar
                </Button>
                <Button
                  className="bg-foreground text-background"
                  radius="full"
                  startContent={<Add size={16} />}
                  onPress={handleSaveCard}
                >
                  {editingCard ? "Salvar" : "Adicionar cartão"}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      <Modal
        isOpen={isDeleteModalOpen}
        placement="center"
        size="sm"
        onOpenChange={(open) => {
          setIsDeleteModalOpen(open);
          if (!open) {
            setDeleteTarget(null);
            setDeleteError("");
          }
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Excluir cartão</ModalHeader>
              <ModalBody className="gap-3">
                <p className="text-sm text-default-500">
                  Tem certeza que deseja excluir o cartão{" "}
                  <strong className="text-foreground">
                    {deleteTarget?.name || ""}
                  </strong>
                  ? Todas as compras e parcelas serão removidas.
                </p>
                {deleteError ? <Alert color="danger">{deleteError}</Alert> : null}
              </ModalBody>
              <ModalFooter>
                <Button radius="full" variant="bordered" onPress={onClose}>
                  Cancelar
                </Button>
                <Button
                  className="bg-foreground text-background"
                  isLoading={deleteSubmitting}
                  radius="full"
                  onPress={confirmDeleteCard}
                >
                  Excluir
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      <Modal
        isOpen={isPurchaseModalOpen}
        size="2xl"
        onOpenChange={(open) => {
          setIsPurchaseModalOpen(open);
          if (!open) {
            setEditingPurchase(null);
            setPurchaseError("");
          }
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>
                {editingPurchase ? "Editar compra" : "Registrar compra"}
              </ModalHeader>
              <ModalBody className="grid gap-3 md:grid-cols-2">
                {purchaseError ? (
                  <div className="md:col-span-2">
                    <Alert color="danger">{purchaseError}</Alert>
                  </div>
                ) : null}
                <Select
                  isDisabled={cards.length === 0}
                  label="Cartão"
                  selectedKeys={
                    purchaseForm.cardId
                      ? new Set([purchaseForm.cardId])
                      : new Set()
                  }
                  onSelectionChange={(keys) => {
                    const [value] = Array.from(keys);

                    if (value) {
                      setPurchaseForm((prev) => ({
                        ...prev,
                        cardId: value as string,
                      }));
                    }
                  }}
                >
                  {cards.map((card) => (
                    <SelectItem key={card.id}>{card.name}</SelectItem>
                  ))}
                </Select>
                <Input
                  isDisabled={cards.length === 0}
                  label="Parcelas"
                  max={36}
                  min={1}
                  type="number"
                  value={purchaseForm.installments}
                  onValueChange={(value) =>
                    setPurchaseForm((prev) => ({
                      ...prev,
                      installments: value,
                    }))
                  }
                />
                <Input
                  className="md:col-span-2"
                  isDisabled={cards.length === 0}
                  label="Descrição"
                  value={purchaseForm.description}
                  onValueChange={(value) =>
                    setPurchaseForm((prev) => ({ ...prev, description: value }))
                  }
                />
                <Input
                  inputMode="decimal"
                  isDisabled={cards.length === 0}
                  label="Valor total"
                  placeholder="0,00"
                  type="text"
                  value={purchaseForm.totalAmount}
                  onValueChange={(value) =>
                    setPurchaseForm((prev) => ({
                      ...prev,
                      totalAmount: formatCurrencyInput(value),
                    }))
                  }
                />
                <DatePicker
                  isDisabled={cards.length === 0}
                  label="Data da compra"
                  value={
                    purchaseForm.purchaseDate
                      ? parseDate(purchaseForm.purchaseDate)
                      : null
                  }
                  onChange={(value) =>
                    setPurchaseForm((prev) => ({
                      ...prev,
                      purchaseDate: value ? value.toString() : "",
                    }))
                  }
                />
                <MonthPicker
                  className="md:col-span-2"
                  isDisabled={cards.length === 0}
                  label="Primeira fatura"
                  value={purchaseForm.firstReferenceMonth}
                  onValueChange={(value) =>
                    setPurchaseForm((prev) => ({
                      ...prev,
                      firstReferenceMonth: value,
                    }))
                  }
                />
              </ModalBody>
              <ModalFooter>
                <Button radius="full" variant="bordered" onPress={onClose}>
                  Cancelar
                </Button>
                <Button
                  className="bg-foreground text-background"
                  isDisabled={cards.length === 0}
                  radius="full"
                  startContent={<Add size={16} />}
                  onPress={handleSavePurchase}
                >
                  {editingPurchase ? "Salvar" : "Registrar"}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </DefaultLayout>
  );
}
