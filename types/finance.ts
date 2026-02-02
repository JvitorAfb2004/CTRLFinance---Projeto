export type IncomeStatus = "PENDING" | "PARTIAL" | "RECEIVED";
export type ExpenseStatus = "PENDING" | "PARTIAL" | "PAID";
export type CardInstallmentStatus = "PENDING" | "PAID";

export type ManagementAccount = {
  id: string;
  userId: string;
  name: string;
  hasPassword?: boolean | null;
  createdAt: number;
  updatedAt: number;
};

export type FinancialAccount = {
  id: string;
  userId: string;
  managementAccountId: string;
  name: string;
  openingBalance: number;
  createdAt: number;
  updatedAt: number;
};

export type Income = {
  id: string;
  userId: string;
  managementAccountId: string;
  accountId: string;
  referenceMonth: string;
  description: string;
  category?: string | null;
  amountPlanned: number;
  amountReceived: number;
  dueDate: string;
  dueDay?: number | null;
  isFixed?: boolean | null;
  fixedStartMonth?: string | null;
  fixedParentId?: string | null;
  receivedAt: string | null;
  status: IncomeStatus;
  createdAt: number;
  updatedAt: number;
};

export type Expense = {
  id: string;
  userId: string;
  managementAccountId: string;
  accountId: string;
  referenceMonth: string;
  description: string;
  category?: string | null;
  amountPlanned: number;
  amountPaid: number;
  dueDate: string;
  dueDay?: number | null;
  isFixed?: boolean | null;
  fixedStartMonth?: string | null;
  fixedParentId?: string | null;
  paidAt: string | null;
  status: ExpenseStatus;
  createdAt: number;
  updatedAt: number;
};

export type CreditCard = {
  id: string;
  userId: string;
  managementAccountId: string;
  name: string;
  closingDay: number;
  dueDay: number;
  createdAt: number;
  updatedAt: number;
};

export type CardPurchase = {
  id: string;
  userId: string;
  managementAccountId: string;
  cardId: string;
  description: string;
  totalAmount: number;
  purchaseDate: string;
  installments: number;
  firstReferenceMonth: string;
  createdAt: number;
  updatedAt: number;
};

export type CardInstallment = {
  id: string;
  userId: string;
  managementAccountId: string;
  cardId: string;
  purchaseId: string;
  referenceMonth: string;
  installmentNumber: number;
  installmentsTotal: number;
  amount: number;
  status: CardInstallmentStatus;
  paidAt: string | null;
  createdAt: number;
  updatedAt: number;
};
