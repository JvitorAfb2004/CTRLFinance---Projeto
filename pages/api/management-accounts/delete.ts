import type { NextApiRequest, NextApiResponse } from "next";

import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { verifyPassword } from "@/lib/password";

const getBearerToken = (req: NextApiRequest) => {
  const header = req.headers.authorization;
  if (!header) {
    return null;
  }
  const [type, token] = header.split(" ");
  if (type !== "Bearer" || !token) {
    return null;
  }
  return token;
};

const isValidNumericPassword = (value: string) => /^\d{4,12}$/.test(value);

const deleteByQuery = async (
  query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData>,
) => {
  const snapshot = await query.limit(400).get();
  if (snapshot.empty) {
    return;
  }

  const batch = adminDb().batch();
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  await batch.commit();

  if (snapshot.size === 400) {
    await deleteByQuery(query);
  }
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    res.status(405).json({ error: "Método não permitido." });
    return;
  }

  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Token ausente." });
    return;
  }

  try {
    const decoded = await adminAuth().verifyIdToken(token);
    const { managementAccountId, password } = req.body as {
      managementAccountId?: string;
      password?: string;
    };

    if (!managementAccountId) {
      res.status(400).json({ error: "Dados inválidos." });
      return;
    }

    const accountRef = adminDb()
      .collection("managementAccounts")
      .doc(managementAccountId);
    const accountSnap = await accountRef.get();

    if (!accountSnap.exists) {
      res.status(404).json({ error: "Conta não encontrada." });
      return;
    }

    const accountData = accountSnap.data();
    if (!accountData || accountData.userId !== decoded.uid) {
      res.status(403).json({ error: "Acesso negado." });
      return;
    }

    const hasPassword = !!accountData.hasPassword;

    if (hasPassword) {
      if (!password || !isValidNumericPassword(password)) {
        res.status(400).json({ error: "Senha inválida." });
        return;
      }

      const secretSnap = await adminDb()
        .collection("managementAccountSecrets")
        .doc(managementAccountId)
        .get();
      const storedHash = secretSnap.data()?.passwordHash as string | undefined;

      if (!storedHash || !verifyPassword(password, storedHash)) {
        res.status(401).json({ error: "Senha inválida." });
        return;
      }
    }

    const baseQuery = (collectionName: string) =>
      adminDb()
        .collection(collectionName)
        .where("userId", "==", decoded.uid)
        .where("managementAccountId", "==", managementAccountId);

    await deleteByQuery(baseQuery("financialAccounts"));
    await deleteByQuery(baseQuery("incomes"));
    await deleteByQuery(baseQuery("expenses"));
    await deleteByQuery(baseQuery("creditCards"));
    await deleteByQuery(baseQuery("cardPurchases"));
    await deleteByQuery(baseQuery("cardInstallments"));

    await adminDb()
      .collection("managementAccountSecrets")
      .doc(managementAccountId)
      .delete();
    await accountRef.delete();

    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Erro interno." });
  }
}
