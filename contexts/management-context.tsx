import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";

import { useAuth } from "@/contexts/auth-context";
import { db } from "@/lib/firebase";
import { verifyManagementPassword } from "@/lib/management-api";
import { FinancialAccount, ManagementAccount } from "@/types/finance";

type ManagementContextValue = {
  managementAccounts: ManagementAccount[];
  accounts: FinancialAccount[];
  activeManagementId: string | null;
  unlockedManagementId: string | null;
  requiresUnlock: boolean;
  sessionExpiresAt: number | null;
  activeAccountId: string | null;
  lastUnlockedManagementId: string | null;
  setActiveManagementId: (
    id: string | null,
    options?: { preserveSession?: boolean },
  ) => void;
  setActiveAccountId: (id: string) => void;
  unlockManagement: (password: string) => Promise<void>;
};

const ManagementContext = createContext<ManagementContextValue | undefined>(
  undefined,
);

const MANAGEMENT_STORAGE_KEY = "ctrlfinance:activeManagementId";
const ACCOUNT_STORAGE_KEY = "ctrlfinance:activeAccountId";
const SESSION_STORAGE_KEY = "ctrlfinance:managementSessions";
const SESSION_DURATION_MS = 10 * 60 * 1000;

export const ManagementProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [managementAccounts, setManagementAccounts] = useState<
    ManagementAccount[]
  >([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [activeManagementId, setActiveManagementIdState] = useState<
    string | null
  >(null);
  const [activeAccountId, setActiveAccountIdState] = useState<string | null>(
    null,
  );
  const [sessions, setSessions] = useState<Record<string, number>>({});
  const [lastUnlockedManagementId, setLastUnlockedManagementId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!user) {
      setManagementAccounts([]);
      setAccounts([]);
      setActiveManagementIdState(null);
      setActiveAccountIdState(null);
      setSessions({});
      setLastUnlockedManagementId(null);
      return;
    }

    const storedManagement = window.localStorage.getItem(
      MANAGEMENT_STORAGE_KEY,
    );
    const q = query(
      collection(db, "managementAccounts"),
      where("userId", "==", user.uid),
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<ManagementAccount, "id">),
        id: docSnap.id,
      }));

      nextItems.sort((a, b) => a.name.localeCompare(b.name));
      setManagementAccounts(nextItems);

      const storedExists = storedManagement
        ? nextItems.some((item) => item.id === storedManagement)
        : false;
      const nextActive =
        storedExists || nextItems.length === 0
          ? storedManagement
          : nextItems[0].id;

      setActiveManagementIdState(nextActive || null);
      if (nextActive) {
        window.localStorage.setItem(MANAGEMENT_STORAGE_KEY, nextActive);
      } else {
        window.localStorage.removeItem(MANAGEMENT_STORAGE_KEY);
      }
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const rawSessions = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (rawSessions) {
      try {
        const parsed = JSON.parse(rawSessions) as Record<string, number>;
        const now = Date.now();
        const cleaned = Object.fromEntries(
          Object.entries(parsed).filter(([, expiresAt]) => expiresAt > now),
        );
        setSessions(cleaned);
      } catch (err) {
        setSessions({});
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const now = Date.now();
    const cleaned = Object.fromEntries(
      Object.entries(sessions).filter(([, expiresAt]) => expiresAt > now),
    );

    if (Object.keys(cleaned).length !== Object.keys(sessions).length) {
      setSessions(cleaned);
      return;
    }

    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessions));
  }, [sessions, user]);

  const activeManagement = useMemo(
    () =>
      managementAccounts.find((item) => item.id === activeManagementId) || null,
    [managementAccounts, activeManagementId],
  );

  const sessionExpiresAt = activeManagementId
    ? sessions[activeManagementId] || null
    : null;

  const hasPassword = !!activeManagement?.hasPassword;
  const isSessionValid =
    !!activeManagementId && !!sessionExpiresAt && sessionExpiresAt > Date.now();
  const unlockedManagementId = activeManagementId && (!hasPassword || isSessionValid)
    ? activeManagementId
    : null;
  const requiresUnlock = !!activeManagementId && hasPassword && !isSessionValid;

  useEffect(() => {
    if (unlockedManagementId) {
      setLastUnlockedManagementId(unlockedManagementId);
    }
  }, [unlockedManagementId]);

  useEffect(() => {
    if (!user || !unlockedManagementId) {
      setAccounts([]);
      setActiveAccountIdState(null);
      return;
    }

    const storedAccount = window.localStorage.getItem(ACCOUNT_STORAGE_KEY);
    const q = query(
      collection(db, "financialAccounts"),
      where("userId", "==", user.uid),
      where("managementAccountId", "==", unlockedManagementId),
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const nextItems = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<FinancialAccount, "id">),
        id: docSnap.id,
      }));

      nextItems.sort((a, b) => a.name.localeCompare(b.name));
      setAccounts(nextItems);

      const storedExists = storedAccount
        ? nextItems.some((item) => item.id === storedAccount)
        : false;
      const nextActive =
        storedExists || nextItems.length === 0
          ? storedAccount
          : nextItems[0].id;

      setActiveAccountIdState(nextActive || null);
      if (nextActive) {
        window.localStorage.setItem(ACCOUNT_STORAGE_KEY, nextActive);
      } else {
        window.localStorage.removeItem(ACCOUNT_STORAGE_KEY);
      }
    });

    return () => unsubscribe();
  }, [user, unlockedManagementId]);

  useEffect(() => {
    if (!activeManagementId || !sessionExpiresAt) {
      return;
    }

    const delay = sessionExpiresAt - Date.now();
    if (delay <= 0) {
      setSessions((prev) => {
        const next = { ...prev };
        delete next[activeManagementId];
        return next;
      });
      return;
    }

    const timer = window.setTimeout(() => {
      setSessions((prev) => {
        const next = { ...prev };
        delete next[activeManagementId];
        return next;
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [activeManagementId, sessionExpiresAt]);

  const setActiveManagementId = (
    id: string | null,
    options?: { preserveSession?: boolean },
  ) => {
    setActiveManagementIdState(id);
    if (id) {
      window.localStorage.setItem(MANAGEMENT_STORAGE_KEY, id);
    } else {
      window.localStorage.removeItem(MANAGEMENT_STORAGE_KEY);
    }
    if (!id) {
      return;
    }
    if (!options?.preserveSession) {
      setSessions((prev) => {
        if (!prev[id]) {
          return prev;
        }
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const setActiveAccountId = (id: string) => {
    setActiveAccountIdState(id);
    window.localStorage.setItem(ACCOUNT_STORAGE_KEY, id);
  };

  const unlockManagement = async (password: string) => {
    if (!user || !activeManagementId) {
      return;
    }

    await verifyManagementPassword(user, activeManagementId, password);
    setSessions((prev) => ({
      ...prev,
      [activeManagementId]: Date.now() + SESSION_DURATION_MS,
    }));
  };

  const value = useMemo<ManagementContextValue>(
    () => ({
      managementAccounts,
      accounts,
      activeManagementId,
      unlockedManagementId,
      requiresUnlock,
      sessionExpiresAt,
      activeAccountId,
      lastUnlockedManagementId,
      setActiveManagementId,
      setActiveAccountId,
      unlockManagement,
    }),
    [
      managementAccounts,
      accounts,
      activeManagementId,
      unlockedManagementId,
      requiresUnlock,
      sessionExpiresAt,
      activeAccountId,
      lastUnlockedManagementId,
    ],
  );

  return (
    <ManagementContext.Provider value={value}>
      {children}
    </ManagementContext.Provider>
  );
};

export const useManagement = () => {
  const ctx = useContext(ManagementContext);

  if (!ctx) {
    throw new Error("useManagement deve ser usado dentro de ManagementProvider");
  }

  return ctx;
};
