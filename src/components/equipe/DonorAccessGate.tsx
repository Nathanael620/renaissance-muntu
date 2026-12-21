import { useState } from "react";
import { translateContent } from "../../i18n/translateContent";
import { useDonorAccess } from "./donorAccessContext";
import EquipeTransparenceFinanciere from "./EquipeTransparenceFinanciere";

export function AuthorizedDonorTransparency({
  onLogout,
}: {
  onLogout: () => Promise<void>;
}) {
  const [loggingOut, setLoggingOut] = useState(false);

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-or/30 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p role="status" className="text-sm font-medium text-vert">
          {translateContent("Accès donateur autorisé.")}
        </p>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => {
            setLoggingOut(true);
            void onLogout();
          }}
          className="min-h-11 rounded-full border border-vert/30 px-5 py-2 text-sm font-semibold text-vert transition hover:bg-creme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
        >
          {translateContent(loggingOut ? "Déconnexion en cours…" : "Se déconnecter")}
        </button>
      </div>
      <EquipeTransparenceFinanciere />
    </>
  );
}

export default function DonorAccessGate() {
  const { state, errorMessage, retry, logoutDonor } = useDonorAccess();

  if (state === "authorized") {
    return <AuthorizedDonorTransparency onLogout={logoutDonor} />;
  }

  if (state === "checking") {
    return (
      <section
        className="rounded-2xl border border-or/30 bg-white p-6 text-center sm:p-8"
        role="status"
        aria-live="polite"
      >
        {translateContent("Vérification de l’accès à la transparence financière…")}
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-or/30 bg-white p-6 sm:p-8">
      {state === "error" && (
        <p role="alert" className="text-sm text-red-800">
          {translateContent(errorMessage)}
        </p>
      )}
      {state === "denied" && (
        <p className="text-sm leading-relaxed text-anthracite/80">
          {translateContent(
            "La transparence financière est réservée aux donateurs dont l’accès a été confirmé.",
          )}
        </p>
      )}
      {state === "error" && (
        <button
          type="button"
          onClick={retry}
          className="mt-4 rounded-full border border-or/50 px-5 py-2 text-sm font-semibold text-vert focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
        >
          {translateContent("Réessayer")}
        </button>
      )}
      <a
        href="/donateur/acces"
        className="mt-4 inline-flex min-h-11 w-fit max-w-full items-center justify-center rounded-full bg-vert px-5 py-3 text-center text-base font-semibold leading-snug text-white transition hover:bg-vert-fonce focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
      >
        {translateContent("Demander ou retrouver mon lien d’accès")}
      </a>
    </section>
  );
}
