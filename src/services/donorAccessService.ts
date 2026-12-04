import { ApiError, apiGet, apiPost } from "./apiClient";

type DonorAccessResponse = {
  authenticated: boolean;
  expires_at?: string;
};

type DonorAccessRequestResponse = {
  message: string;
};

export async function requestAccess(email: string): Promise<string> {
  const response = await apiPost<DonorAccessRequestResponse>(
    "/api/donor-access/request",
    { email },
  );

  if (typeof response.message !== "string" || !response.message.trim()) {
    throw new Error("La réponse du serveur est invalide.");
  }

  return response.message;
}

export async function consumeAccessToken(token: string): Promise<void> {
  const response = await apiPost<DonorAccessResponse>(
    "/api/donor-access/consume",
    { token },
  );

  if (response.authenticated !== true) {
    throw new Error("La réponse du serveur est invalide.");
  }
}

export async function getAccessStatus(): Promise<boolean> {
  let response: DonorAccessResponse;
  try {
    response = await apiGet<DonorAccessResponse>(
      "/api/donor-access/status",
      { credentials: "include" },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return false;
    throw error;
  }

  if (typeof response.authenticated !== "boolean") {
    throw new Error("La réponse du serveur est invalide.");
  }

  return response.authenticated;
}

export async function logout(): Promise<void> {
  await apiPost<void>("/api/donor-access/logout", {});
}
