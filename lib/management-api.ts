import type { User } from "firebase/auth";

type ManagementPasswordPayload = {
  managementAccountId: string;
  password: string;
};

const callManagementApi = async (
  path: string,
  user: User,
  payload: ManagementPasswordPayload,
) => {
  const token = await user.getIdToken();
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Falha na autenticação.");
  }
};

export const setManagementPassword = async (
  user: User,
  managementAccountId: string,
  password: string,
) => {
  await callManagementApi("/api/management-accounts/set-password", user, {
    managementAccountId,
    password,
  });
};

export const verifyManagementPassword = async (
  user: User,
  managementAccountId: string,
  password: string,
) => {
  await callManagementApi("/api/management-accounts/verify", user, {
    managementAccountId,
    password,
  });
};

export const removeManagementPassword = async (
  user: User,
  managementAccountId: string,
  password: string,
) => {
  await callManagementApi("/api/management-accounts/remove-password", user, {
    managementAccountId,
    password,
  });
};

export const deleteManagementAccount = async (
  user: User,
  managementAccountId: string,
  password?: string,
) => {
  await callManagementApi("/api/management-accounts/delete", user, {
    managementAccountId,
    password: password || "",
  });
};
