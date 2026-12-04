import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { translateContent } from "../i18n/translateContent";
import { ApiError } from "../services/apiClient";
import {
  consumeAccessToken,
  getAccessStatus,
  logout,
  requestAccess,
} from "../services/donorAccessService";
import { takeCapturedDonorAccessToken } from "../services/donorAccessToken";
import { AuthorizedDonorTransparency } from "../components/equipe/DonorAccessGate";

type AccessState = "checking" | "authorized" | "denied" | "error";
let pendingTokenConsumption: Promise<void> | null = null;

function linkErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Ce lien est invalide, expiré ou a déjà été utilisé. Demandez un nouveau lien pour continuer.";
  }
  if (error instanceof ApiError && error.kind === "rate_limit") {
    return "Trop de tentatives ont été effectuées. Veuillez patienter avant de réessayer.";
  }
  return "Le lien n’a pas pu être vérifié. Réessayez plus tard ou demandez un nouveau lien.";
}

function statusErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.kind === "network") {
    return "Le service d’accès est temporairement indisponible. Vérifiez votre connexion et réessayez.";
  }
  return "Impossible de vérifier votre accès pour le moment. Aucune donnée financière n’a été chargée.";
}

function requestErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.kind === "rate_limit") {
    return "Trop de demandes ont été envoyées. Veuillez patienter avant de réessayer.";
  }
  if (error instanceof ApiError && error.kind === "validation") {
    return "Veuillez saisir une adresse e-mail valide.";
  }
  return "La demande n’a pas pu être traitée. Veuillez réessayer plus tard.";
}

export default function DonorAccessPage() {
  const [state, setState] = useState<AccessState>("checking");
  const [statusError, setStatusError] = useState("");
  const [linkError, setLinkError] = useState("");
  const [email, setEmail] = useState("");
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    const verifyStatus = async () => {
      try {
        const authorized = await getAccessStatus();
        if (active) setState(authorized ? "authorized" : "denied");
      } catch (error) {
        if (active) {
          setStatusError(statusErrorMessage(error));
          setState("error");
        }
      }
    };

    const handleConsumeResult = (consumption: Promise<void>) => {
      void (async () => {
        try {
          await consumption;
          if (pendingTokenConsumption === consumption) {
            pendingTokenConsumption = null;
          }
          await verifyStatus();
        } catch (error) {
          if (pendingTokenConsumption === consumption) {
            pendingTokenConsumption = null;
          }
          if (active) {
            setLinkError(linkErrorMessage(error));
            setState("denied");
          }
        }
      })();
    };

    const capturedToken = takeCapturedDonorAccessToken();
    if (capturedToken.found) {
      const consumption = consumeAccessToken(capturedToken.token ?? "");
      pendingTokenConsumption = consumption;
      handleConsumeResult(consumption);
    } else if (pendingTokenConsumption) {
      handleConsumeResult(pendingTokenConsumption);
    } else {
      void verifyStatus();
    }

    return () => {
      active = false;
    };
  }, [retryKey]);

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (requestLoading) return;

    setRequestError("");
    setRequestMessage("");
    setRequestLoading(true);
    try {
      const message = await requestAccess(email.trim());
      setRequestMessage(message);
    } catch (error) {
      setRequestError(requestErrorMessage(error));
    } finally {
      setRequestLoading(false);
    }
  };

  const handleLogout = async () => {
    setState("denied");
    setLinkError("");
    setRequestMessage("");
    try {
      await logout();
    } catch {
      setStatusError(
        "La déconnexion n’a pas pu être confirmée. Les données financières restent masquées.",
      );
      setState("error");
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <section className="rounded-3xl border border-or/30 bg-creme-clair p-5 shadow-sm sm:p-8 md:p-10">
        <div className="max-w-3xl">
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.24em] text-vert">
            {translateContent("Espace donateur")}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-vert-fonce sm:text-4xl">
            {translateContent("Transparence financière")}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-anthracite/80 sm:text-base">
            {translateContent(
              "L’accès aux informations financières est confirmé de manière sécurisée par notre service.",
            )}
          </p>
        </div>

        {state === "checking" && (
          <p
            className="mt-8 rounded-2xl border border-or/25 bg-white p-5 text-sm text-anthracite/80"
            role="status"
            aria-live="polite"
          >
            {translateContent("Vérification de votre accès sécurisé…")}
          </p>
        )}

        {state === "authorized" && (
          <div className="mt-8">
            <AuthorizedDonorTransparency onLogout={handleLogout} />
          </div>
        )}

        {state === "error" && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5">
            <p role="alert" className="text-sm leading-relaxed text-red-900">
              {translateContent(statusError)}
            </p>
            <button
              type="button"
              onClick={() => {
                setState("checking");
                setStatusError("");
                setRetryKey((key) => key + 1);
              }}
              className="mt-4 min-h-11 rounded-full border border-vert/30 px-5 py-2 text-sm font-semibold text-vert focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
            >
              {translateContent("Vérifier à nouveau")}
            </button>
          </div>
        )}

        {(state === "denied" || state === "error") && (
          <div className="mt-8 rounded-2xl border border-or/25 bg-white p-5 sm:p-7">
            {(linkError || requestError) && (
              <p
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"
              >
                {translateContent(linkError || requestError)}
              </p>
            )}
            {requestMessage ? (
              <p
                role="status"
                aria-live="polite"
                className="rounded-xl border border-vert/20 bg-creme p-4 text-sm leading-relaxed text-vert-fonce"
              >
                {translateContent(requestMessage)}
              </p>
            ) : (
              <>
                <h2 className="font-serif text-xl font-semibold text-vert-fonce sm:text-2xl">
                  {translateContent("Recevoir un nouveau lien d’accès")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-anthracite/75">
                  {translateContent(
                    "Saisissez l’adresse e-mail associée à votre don. La réponse sera identique que cette adresse corresponde ou non à un don éligible.",
                  )}
                </p>
                <form
                  onSubmit={handleRequest}
                  className="mt-6 space-y-4"
                  aria-busy={requestLoading}
                >
                  <label
                    htmlFor="donor-access-email"
                    className="block text-sm font-semibold text-vert-fonce"
                  >
                    {translateContent("Adresse e-mail")}
                    <input
                      id="donor-access-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={255}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="mt-2 min-h-12 w-full rounded-xl border border-vert/20 bg-white px-4 py-3 text-base text-anthracite outline-none transition focus:border-or focus:ring-2 focus:ring-or/25"
                      aria-describedby="donor-access-email-help"
                    />
                  </label>
                  <p
                    id="donor-access-email-help"
                    className="text-xs leading-relaxed text-anthracite/65"
                  >
                    {translateContent(
                      "Si cette adresse correspond à un don éligible, un lien d’accès sera envoyé.",
                    )}
                  </p>
                  <button
                    type="submit"
                    disabled={requestLoading}
                    className="min-h-12 w-full rounded-full bg-vert px-6 py-3 text-sm font-semibold text-white transition hover:bg-vert-fonce disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert sm:w-auto"
                  >
                    {translateContent(
                      requestLoading ? "Envoi en cours…" : "Demander un lien d’accès",
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
