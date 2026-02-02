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

    if (!managementAccountId || !password) {
      res.status(400).json({ error: "Dados inválidos." });
      return;
    }

    if (!isValidNumericPassword(password)) {
      res.status(400).json({ error: "Senha inválida." });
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

    const secretRef = adminDb()
      .collection("managementAccountSecrets")
      .doc(managementAccountId);
    const secretSnap = await secretRef.get();

    if (!secretSnap.exists) {
      res.status(400).json({ error: "Senha não configurada." });
      return;
    }

    const secretData = secretSnap.data();
    const storedHash = secretData?.passwordHash as string | undefined;

    if (!storedHash || !verifyPassword(password, storedHash)) {
      res.status(401).json({ error: "Senha inválida." });
      return;
    }

    const now = Date.now();
    await secretRef.delete();
    await accountRef.update({
      hasPassword: false,
      updatedAt: now,
    });

    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Erro interno." });
  }
}
