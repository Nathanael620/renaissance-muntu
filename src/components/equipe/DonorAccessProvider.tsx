import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ApiError } from "../../services/apiClient";
import { getAccessStatus, logout } from "../../services/donorAccessService";
import { DonorAccessContext } from "./donorAccessContext";

export type DonorAccessState = "checking" | "authorized" | "denied" | "error";

function getStatusErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.kind === "network") {
    return "Le service d’accès est temporairement indisponible. Réessayez.";
  }
  return "Impossible de vérifier l’accès pour le moment. Aucune donnée financière n’a été chargée.";
}

export function DonorAccessProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DonorAccessState>("checking");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    getAccessStatus()
      .then((authorized) => {
        if (active) setState(authorized ? "authorized" : "denied");
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(getStatusErrorMessage(error));
          setState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [retryKey]);

  const retry = () => {
    setState("checking");
    setErrorMessage("");
    setRetryKey((key) => key + 1);
  };

  const logoutDonor = async () => {
    setState("denied");
    setErrorMessage("");
    try {
      await logout();
    } catch {
      setErrorMessage(
        "La déconnexion n’a pas pu être confirmée. Les données financières restent masquées.",
      );
      setState("error");
    }
  };

  return (
    <DonorAccessContext.Provider
      value={{ state, errorMessage, retry, logoutDonor }}
    >
      {children}
    </DonorAccessContext.Provider>
  );
}
