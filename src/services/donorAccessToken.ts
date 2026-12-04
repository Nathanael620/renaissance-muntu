let tokenWasFound = false;
let capturedToken: string | null = null;
let captureAttempted = false;

export function captureDonorAccessTokenFromUrl(): void {
  if (captureAttempted) return;
  captureAttempted = true;

  const parameters = new URLSearchParams(window.location.hash.slice(1));
  tokenWasFound =
    parameters.has("token") || parameters.has("donor-access-token");
  if (!tokenWasFound) return;

  capturedToken =
    parameters.get("token") ?? parameters.get("donor-access-token");
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${window.location.search}`,
  );
}

export function hasCapturedDonorAccessToken(): boolean {
  return tokenWasFound;
}

export function takeCapturedDonorAccessToken(): {
  found: boolean;
  token: string | null;
} {
  const result = { found: tokenWasFound, token: capturedToken };
  tokenWasFound = false;
  capturedToken = null;
  return result;
}
