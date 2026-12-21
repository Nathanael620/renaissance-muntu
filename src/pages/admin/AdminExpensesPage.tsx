import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  CreditCard,
  FileText,
  Filter,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useAdminUser } from "../../contexts/adminUserContext";
import {
  AdminBadge,
  AdminEmptyState,
} from "../../layouts/AdminLayout";
import {
  calculateDemoFinancialPositions,
  createDemoExpense,
  EXPENSE_CATEGORIES,
  EXPENSE_CURRENCIES,
  EXPENSE_DEMO_MODE,
  formatExpenseAmount,
  listDemoExpenses,
  transitionDemoExpense,
  updateDemoExpense,
  type Expense,
  type ExpenseCategory,
  type ExpenseCurrency,
  type ExpenseInput,
  type ExpenseStatus,
  type ExpenseWorkflowAction,
} from "../../services/expenseService";

const PAGE_SIZE = 10;

const statusLabels: Record<ExpenseStatus, string> = {
  draft: "Brouillon",
  awaiting_approval: "En attente d’approbation",
  rejected: "Rejetée",
  approved: "Approuvée — à payer",
  paid: "Payée",
};

const initialForm = {
  reason: "Frais de développement du site",
  description: "Équivalent fourni par l’utilisateur : 250 000 XAF = 625 CAD; aucun taux de change n’est calculé par l’application.",
  category: "Développement informatique" as ExpenseCategory,
  amount: "625",
  currency: "CAD" as ExpenseCurrency,
  expense_date: "",
  beneficiary: "",
  payment_method: "",
  payment_reference: "",
  receipt_file_name: "",
};

function formatDate(value: string | null): string {
  if (!value) return "À renseigner";
  return new Intl.DateTimeFormat("fr-CA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function amountsByCurrency(expenses: Expense[], statuses: ExpenseStatus[]): string {
  const amounts = new Map<string, number>();
  for (const expense of expenses) {
    if (statuses.includes(expense.status)) {
      amounts.set(expense.currency, (amounts.get(expense.currency) ?? 0) + expense.amount);
    }
  }
  if (amounts.size === 0) return "0";
  return [...amounts.entries()]
    .map(([currency, amount]) => formatExpenseAmount(amount, currency))
    .join(" · ");
}

function expenseStatusLabel(status: ExpenseStatus): string {
  return statusLabels[status];
}

function ExpenseForm({
  value,
  editing,
  saving,
  onChange,
  onClose,
  onSubmit,
}: {
  value: typeof initialForm;
  editing: boolean;
  saving: boolean;
  onChange: (value: typeof initialForm) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const update = <K extends keyof typeof initialForm>(
    key: K,
    nextValue: (typeof initialForm)[K],
  ) => onChange({ ...value, [key]: nextValue });

  return (
    <section className="rounded-[24px] border border-[#d7cfba] bg-white p-5 shadow-sm md:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a6b3d]">
            {editing ? "Correction de démonstration" : "Nouvelle dépense"}
          </p>
          <h3 className="mt-2 font-serif text-2xl text-[#0f2d22]">
            {editing ? "Modifier le brouillon" : "Préparer une dépense"}
          </h3>
          <p className="mt-2 text-sm text-[#5d564e]">
            Tous les changements restent temporaires dans cette session du navigateur.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-[#d7cfba] p-2 text-[#0f2d22] hover:bg-[#f5f1e6]"
          aria-label="Fermer le formulaire"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-[#2d342f] md:col-span-2">
          Motif *
          <input
            required
            maxLength={180}
            value={value.reason}
            onChange={(event) => update("reason", event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3 outline-none focus:border-[#b8860b] focus:ring-2 focus:ring-[#d4a84b]/30"
          />
        </label>

        <label className="text-sm font-medium text-[#2d342f] md:col-span-2">
          Description détaillée
          <textarea
            rows={3}
            maxLength={2000}
            value={value.description}
            onChange={(event) => update("description", event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3 outline-none focus:border-[#b8860b] focus:ring-2 focus:ring-[#d4a84b]/30"
          />
        </label>

        <label className="text-sm font-medium text-[#2d342f]">
          Catégorie *
          <select
            required
            value={value.category}
            onChange={(event) => update("category", event.target.value as ExpenseCategory)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3"
          >
            {EXPENSE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>

        <label className="text-sm font-medium text-[#2d342f]">
          Montant *
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={value.amount}
            onChange={(event) => update("amount", event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3"
          />
        </label>

        <label className="text-sm font-medium text-[#2d342f]">
          Devise *
          <select
            required
            value={value.currency}
            onChange={(event) => update("currency", event.target.value as ExpenseCurrency)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3"
          >
            {EXPENSE_CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}
          </select>
        </label>

        <label className="text-sm font-medium text-[#2d342f]">
          Date de la dépense *
          <input
            required
            type="date"
            value={value.expense_date}
            onChange={(event) => update("expense_date", event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3"
          />
          {!value.expense_date && (
            <span className="mt-1 block text-xs font-normal text-[#7c2d26]">
              Aucune date n’est préremplie : saisissez la date réelle de l’opération.
            </span>
          )}
        </label>

        <label className="text-sm font-medium text-[#2d342f]">
          Bénéficiaire
          <input
            maxLength={180}
            value={value.beneficiary}
            onChange={(event) => update("beneficiary", event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3"
          />
        </label>

        <label className="text-sm font-medium text-[#2d342f]">
          Moyen de paiement
          <input
            maxLength={100}
            value={value.payment_method}
            onChange={(event) => update("payment_method", event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3"
          />
        </label>

        <label className="text-sm font-medium text-[#2d342f]">
          Référence de paiement
          <input
            maxLength={180}
            value={value.payment_reference}
            onChange={(event) => update("payment_reference", event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3"
          />
        </label>

        <label className="text-sm font-medium text-[#2d342f] md:col-span-2">
          Justificatif (facultatif)
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            onChange={(event) => update("receipt_file_name", event.target.files?.[0]?.name ?? "")}
            className="mt-2 block w-full rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-3 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#edf3ef] file:px-3 file:py-2 file:text-[#0f2d22]"
          />
          <span className="mt-1 block text-xs font-normal text-[#5d564e]">
            Le fichier reste sur cet appareil et ne sera pas transmis ni enregistré.
            {value.receipt_file_name ? ` Sélection locale : ${value.receipt_file_name}` : ""}
          </span>
        </label>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row md:col-span-2">
          <button
            type="submit"
            value="draft"
            disabled={saving}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d7cfba] bg-[#fffdf9] px-4 py-3 text-sm font-medium text-[#0f2d22] disabled:opacity-60"
          >
            <FileText size={16} />
            {editing ? "Enregistrer les corrections" : "Enregistrer en brouillon"}
          </button>
          {!editing && (
            <button
              type="submit"
              value="awaiting_approval"
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0f2d22] px-4 py-3 text-sm font-medium text-white hover:bg-[#173b2d] disabled:opacity-60"
            >
              <Check size={16} />
              Soumettre pour approbation
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export default function AdminExpensesPage() {
  const user = useAdminUser();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">("all");
  const [currencyFilter, setCurrencyFilter] = useState<ExpenseCurrency | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const canManage = user.role === "admin" || user.role === "super_admin";

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setExpenses(listDemoExpenses());
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  const positions = useMemo(() => calculateDemoFinancialPositions(expenses), [expenses]);

  const filteredExpenses = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr");
    return expenses.filter((expense) => {
      const matchesQuery =
        !normalizedQuery ||
        expense.reason.toLocaleLowerCase("fr").includes(normalizedQuery) ||
        expense.reference.toLocaleLowerCase("fr").includes(normalizedQuery);
      const matchesStatus = statusFilter === "all" || expense.status === statusFilter;
      const matchesCategory = categoryFilter === "all" || expense.category === categoryFilter;
      const matchesCurrency = currencyFilter === "all" || expense.currency === currencyFilter;
      const matchesFrom = !dateFrom || (expense.expense_date !== null && expense.expense_date >= dateFrom);
      const matchesTo = !dateTo || (expense.expense_date !== null && expense.expense_date <= dateTo);
      return matchesQuery && matchesStatus && matchesCategory && matchesCurrency && matchesFrom && matchesTo;
    });
  }, [expenses, query, statusFilter, categoryFilter, currencyFilter, dateFrom, dateTo]);

  const pageCount = Math.max(1, Math.ceil(filteredExpenses.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleExpenses = filteredExpenses.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pendingCount = expenses.filter((expense) => expense.status === "awaiting_approval").length;
  const paidCount = expenses.filter((expense) => expense.status === "paid").length;
  const approvedCount = expenses.filter((expense) => expense.status === "approved").length;
  const selectedExpense = expenses.find((expense) => expense.id === selectedId) ?? null;

  const refresh = () => setExpenses(listDemoExpenses());

  const startCreate = () => {
    setEditingId(null);
    setForm({ ...initialForm });
    setFormOpen(true);
    setError("");
    setMessage("");
  };

  const startEdit = (expense: Expense) => {
    setEditingId(expense.id);
    setForm({
      reason: expense.reason,
      description: expense.description,
      category: expense.category,
      amount: String(expense.amount),
      currency: expense.currency,
      expense_date: expense.expense_date ?? "",
      beneficiary: expense.beneficiary,
      payment_method: expense.payment_method,
      payment_reference: expense.payment_reference,
      receipt_file_name: expense.receipt_file_name,
    });
    setFormOpen(true);
    setError("");
    setMessage("");
  };

  const submitForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const initialStatus: "draft" | "awaiting_approval" =
      submitter instanceof HTMLButtonElement && submitter.value === "awaiting_approval"
        ? "awaiting_approval"
        : "draft";
    const input: ExpenseInput = {
      ...form,
      reason: form.reason.trim(),
      description: form.description.trim(),
      amount: Number(form.amount),
      beneficiary: form.beneficiary.trim(),
      payment_method: form.payment_method.trim(),
      payment_reference: form.payment_reference.trim(),
      expense_date: form.expense_date,
    };
    if (!input.reason || !Number.isFinite(input.amount) || input.amount <= 0 || !input.expense_date) {
      setError("Saisissez un motif, un montant positif et la date réelle de la dépense.");
      return;
    }
    if (
      !editingId &&
      initialStatus === "awaiting_approval" &&
      !window.confirm("Soumettre cette dépense pour approbation ? (Démonstration temporaire uniquement)")
    ) {
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        updateDemoExpense(editingId, input);
        setMessage("Corrections appliquées aux données de démonstration uniquement.");
      } else {
        createDemoExpense(input, initialStatus);
        setMessage(
          initialStatus === "draft"
            ? "Brouillon ajouté aux données de démonstration uniquement."
            : "Dépense soumise à approbation dans la démonstration uniquement.",
        );
      }
      refresh();
      setFormOpen(false);
      setEditingId(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Impossible de préparer cette dépense.");
    } finally {
      setSaving(false);
    }
  };

  const performAction = (expense: Expense, action: ExpenseWorkflowAction) => {
    const actionLabels: Record<ExpenseWorkflowAction, string> = {
      submit: "soumettre cette dépense à approbation",
      approve: "approuver cette dépense",
      reject: "rejeter cette dépense",
      pay: "marquer cette dépense comme payée",
    };
    if (!window.confirm(`Confirmer : ${actionLabels[action]} ? (Démonstration temporaire uniquement)`)) return;
    setBusyId(expense.id);
    setError("");
    setMessage("");
    try {
      transitionDemoExpense(expense.id, action);
      refresh();
      setMessage(`Action appliquée à ${expense.reference} dans les données de démonstration uniquement.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Impossible de modifier l’état de la dépense.");
    } finally {
      setBusyId(null);
    }
  };

  if (!canManage) {
    return (
      <div className="rounded-xl border border-[#d7cfba] bg-white p-5 text-sm text-[#5d564e]" role="alert">
        Votre rôle ou vos permissions ne permettent pas de gérer les dépenses.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-[#d7cfba] bg-[#fffdf9] p-6 shadow-sm md:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a6b3d]">
              Pilotage financier
            </p>
            <h2 className="mt-2 font-serif text-3xl text-[#0f2d22]">Gestion des dépenses</h2>
            <p className="mt-2 max-w-2xl text-sm text-[#5d564e]">
              Préparez et suivez le cycle de validation. Les données affichées sont fictives et ne sont ni envoyées au serveur ni conservées après fermeture ou rechargement.
            </p>
          </div>
          {EXPENSE_DEMO_MODE && (
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#b8860b]/40 bg-[#f6e7c8] px-3 py-2 text-xs font-semibold text-[#7a5510]">
              <FileText size={14} />
              MODE DÉMONSTRATION — NON ENREGISTRÉ
            </span>
          )}
        </div>
      </section>

      {error && (
        <p className="rounded-xl border border-[#d38a80] bg-[#fdf0ee] p-3 text-sm text-[#7c2d26]" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-xl border border-[#bfd7c7] bg-[#edf8f1] p-3 text-sm text-[#214f3d]" role="status">
          {message}
        </p>
      )}

      {formOpen && (
        <ExpenseForm
          value={form}
          editing={editingId !== null}
          saving={saving}
          onChange={setForm}
          onClose={() => setFormOpen(false)}
          onSubmit={submitForm}
        />
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Dépenses payées",
            value: amountsByCurrency(expenses, ["paid"]),
            detail: `${paidCount} opération${paidCount > 1 ? "s" : ""}`,
            icon: CreditCard,
          },
          {
            label: "Approuvées — à payer",
            value: amountsByCurrency(expenses, ["approved"]),
            detail: `${approvedCount} opération${approvedCount > 1 ? "s" : ""}`,
            icon: Clock3,
          },
          {
            label: "En attente d’approbation",
            value: amountsByCurrency(expenses, ["awaiting_approval"]),
            detail: `${pendingCount} dépense${pendingCount > 1 ? "s" : ""} à examiner`,
            icon: Filter,
          },
          {
            label: "Nombre total",
            value: String(expenses.length),
            detail: "dépenses fictives en mémoire",
            icon: CircleDollarSign,
          },
        ].map(({ label, value, detail, icon: Icon }) => (
          <article key={label} className="rounded-2xl border border-[#d7cfba] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#5d564e]">{label}</p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3ef] text-[#0f2d22]">
                <Icon size={18} />
              </span>
            </div>
            <p className="mt-4 break-words font-serif text-xl font-semibold text-[#0f2d22]">{value}</p>
            <p className="mt-1 text-xs text-[#706a61]">{detail}</p>
          </article>
        ))}
      </section>

      <section className="rounded-[24px] border border-[#d7cfba] bg-white p-5 shadow-sm md:p-6">
        <div>
          <h3 className="font-serif text-2xl text-[#0f2d22]">Soldes de démonstration par devise</h3>
          <p className="mt-1 text-sm text-[#5d564e]">
            Revenus fictifs moins dépenses payées; le prévisionnel retranche aussi les dépenses approuvées non payées. Les devises restent séparées.
          </p>
        </div>
        {loading ? (
          <p className="mt-5 text-sm text-[#5d564e]" role="status">Chargement des données fictives…</p>
        ) : positions.length === 0 ? (
          <div className="mt-5">
            <AdminEmptyState
              title="Aucun solde de démonstration"
              description="Les soldes apparaîtront lorsque des données fictives seront disponibles."
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 xl:grid-cols-2">
            {positions.map((position) => {
              const maxMagnitude = Math.max(
                Math.abs(position.real_balance),
                Math.abs(position.forecast_balance),
                1,
              );
              const bars = [
                { label: "Solde réel", amount: position.real_balance, color: "bg-[#1d5d47]" },
                { label: "Solde prévisionnel", amount: position.forecast_balance, color: "bg-[#b8860b]" },
              ];
              return (
                <article key={position.currency} className="rounded-2xl border border-[#e8dfcd] bg-[#fffdf9] p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-[#0f2d22]">{position.currency}</h4>
                    <span className="text-xs text-[#706a61]">
                      Dons fictifs : {formatExpenseAmount(position.donations_received, position.currency)}
                    </span>
                  </div>
                  <div className="mt-4 space-y-4">
                    {bars.map(({ label, amount, color }) => {
                      const width = `${(Math.abs(amount) / maxMagnitude) * 50}%`;
                      return (
                        <div key={label}>
                          <div className="mb-1 flex justify-between gap-3 text-xs">
                            <span className="text-[#5d564e]">{label}</span>
                            <span className={`font-semibold ${amount < 0 ? "text-[#8f3f39]" : "text-[#0f2d22]"}`}>
                              {formatExpenseAmount(amount, position.currency)}
                            </span>
                          </div>
                          <div
                            className="relative h-3 overflow-hidden rounded-full bg-[#ece8df]"
                            role="img"
                            aria-label={`${label} ${position.currency}: ${formatExpenseAmount(amount, position.currency)}`}
                          >
                            <span className="absolute inset-y-0 left-1/2 z-10 w-px bg-[#5d564e]" />
                            <span
                              className={`absolute inset-y-0 ${color}`}
                              style={amount < 0
                                ? { left: `calc(50% - ${width})`, width }
                                : { left: "50%", width }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-[#706a61]">
                    Payées : {formatExpenseAmount(position.expenses_paid, position.currency)}
                    {" · "}Approuvées non payées : {formatExpenseAmount(position.expenses_approved_unpaid, position.currency)}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-[24px] border border-[#d7cfba] bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-serif text-2xl text-[#0f2d22]">Répartition des dépenses</h3>
            <p className="mt-1 text-sm text-[#5d564e]">Montants agrégés séparément par devise, tous statuts confondus.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {EXPENSE_CURRENCIES.map((currency) => {
              const total = expenses
                .filter((expense) => expense.currency === currency)
                .reduce((sum, expense) => sum + expense.amount, 0);
              const maximum = Math.max(
                ...EXPENSE_CURRENCIES.map((code) => expenses
                  .filter((expense) => expense.currency === code)
                  .reduce((sum, expense) => sum + expense.amount, 0)),
                1,
              );
              return (
                <div key={currency} className="min-w-32 rounded-xl bg-[#f5f1e6] p-3">
                  <p className="text-xs font-semibold text-[#7a6b3d]">{currency}</p>
                  <p className="mt-1 text-sm font-semibold text-[#0f2d22]">{formatExpenseAmount(total, currency)}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
                    <span
                      className="block h-full rounded-full bg-[#b8860b]"
                      style={{ width: `${(total / maximum) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-[24px] border border-[#d7cfba] bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6e5d35]" />
            <input
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              placeholder="Rechercher par motif ou référence…"
              aria-label="Rechercher une dépense"
              className="w-full rounded-xl border border-[#d7cfba] bg-white py-3 pl-9 pr-3 text-sm outline-none focus:border-[#b8860b]"
            />
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0f2d22] px-4 py-3 text-sm font-medium text-white hover:bg-[#173b2d]"
          >
            <Plus size={17} />
            Préparer une dépense
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="text-xs font-medium text-[#5d564e]">
            Statut
            <select
              value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value as ExpenseStatus | "all"); setPage(1); }}
              className="mt-1 w-full rounded-lg border border-[#d7cfba] bg-[#fffdf9] px-2 py-2 text-sm"
            >
              <option value="all">Tous les statuts</option>
              {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-[#5d564e]">
            Catégorie
            <select
              value={categoryFilter}
              onChange={(event) => { setCategoryFilter(event.target.value as ExpenseCategory | "all"); setPage(1); }}
              className="mt-1 w-full rounded-lg border border-[#d7cfba] bg-[#fffdf9] px-2 py-2 text-sm"
            >
              <option value="all">Toutes les catégories</option>
              {EXPENSE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-[#5d564e]">
            Devise
            <select
              value={currencyFilter}
              onChange={(event) => { setCurrencyFilter(event.target.value as ExpenseCurrency | "all"); setPage(1); }}
              className="mt-1 w-full rounded-lg border border-[#d7cfba] bg-[#fffdf9] px-2 py-2 text-sm"
            >
              <option value="all">Toutes les devises</option>
              {EXPENSE_CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-[#5d564e]">
            Du
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => { setDateFrom(event.target.value); setPage(1); }}
              className="mt-1 w-full rounded-lg border border-[#d7cfba] bg-[#fffdf9] px-2 py-2 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-[#5d564e]">
            Au
            <input
              type="date"
              value={dateTo}
              onChange={(event) => { setDateTo(event.target.value); setPage(1); }}
              className="mt-1 w-full rounded-lg border border-[#d7cfba] bg-[#fffdf9] px-2 py-2 text-sm"
            />
          </label>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-[#5d564e]" role="status">Chargement des données fictives…</p>
        ) : filteredExpenses.length === 0 ? (
          <div className="mt-6">
            <AdminEmptyState
              title="Aucune dépense correspondante"
              description="Modifiez les filtres ou préparez une dépense de démonstration."
            />
          </div>
        ) : (
          <>
            <div className="mt-6 overflow-hidden rounded-2xl border border-[#e8dfcd]">
              <div className="overflow-x-auto">
                <table className="min-w-[1100px] border-collapse text-left">
                  <thead className="bg-[#f5f1e6] text-xs uppercase tracking-[0.12em] text-[#5d564e]">
                    <tr>
                      <th className="px-4 py-3">Référence / motif</th>
                      <th className="px-4 py-3">Catégorie</th>
                      <th className="px-4 py-3 text-right">Montant</th>
                      <th className="px-4 py-3">Date de dépense</th>
                      <th className="px-4 py-3">Bénéficiaire</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleExpenses.map((expense) => (
                      <tr key={expense.id} className="border-t border-[#ece4d4] bg-white align-top">
                        <td className="px-4 py-4">
                          <p className="text-xs font-semibold text-[#7a6b3d]">{expense.reference}</p>
                          <p className="mt-1 max-w-xs font-medium text-[#0f2d22]">{expense.reason}</p>
                          {expense.description && (
                            <p className="mt-1 max-w-xs text-xs text-[#706a61]">{expense.description}</p>
                          )}
                        </td>
                        <td className="px-4 py-4 text-sm text-[#3d3d3d]">{expense.category}</td>
                        <td className="px-4 py-4 text-right text-sm font-semibold text-[#0f2d22]">
                          {formatExpenseAmount(expense.amount, expense.currency)}
                        </td>
                        <td className="px-4 py-4 text-sm text-[#5d564e]">{formatDate(expense.expense_date)}</td>
                        <td className="px-4 py-4 text-sm text-[#5d564e]">{expense.beneficiary || "—"}</td>
                        <td className="px-4 py-4"><AdminBadge status={expenseStatusLabel(expense.status)} /></td>
                        <td className="px-4 py-4">
                          <div className="flex min-w-48 flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedId((id) => id === expense.id ? null : expense.id)}
                              className="rounded-lg border border-[#d7cfba] px-2.5 py-1.5 text-xs text-[#0f2d22] hover:bg-[#f5f1e6]"
                            >
                              {selectedId === expense.id ? "Fermer" : "Historique"}
                            </button>
                            {(expense.status === "draft" || expense.status === "rejected") && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEdit(expense)}
                                  className="rounded-lg border border-[#d7cfba] px-2.5 py-1.5 text-xs text-[#0f2d22] hover:bg-[#f5f1e6]"
                                >
                                  Corriger
                                </button>
                                {expense.status === "draft" && (
                                  <button
                                    type="button"
                                    disabled={busyId === expense.id}
                                    onClick={() => performAction(expense, "submit")}
                                    className="rounded-lg bg-[#0f2d22] px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
                                  >
                                    Soumettre
                                  </button>
                                )}
                              </>
                            )}
                            {expense.status === "awaiting_approval" && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === expense.id}
                                  onClick={() => performAction(expense, "approve")}
                                  className="rounded-lg bg-[#1d5d47] px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
                                >
                                  Approuver
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === expense.id}
                                  onClick={() => performAction(expense, "reject")}
                                  className="rounded-lg bg-[#8f3f39] px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
                                >
                                  Rejeter
                                </button>
                              </>
                            )}
                            {expense.status === "approved" && (
                              <button
                                type="button"
                                disabled={busyId === expense.id}
                                onClick={() => performAction(expense, "pay")}
                                className="rounded-lg bg-[#1d5d47] px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
                              >
                                Marquer payée
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {selectedExpense && (
                <div className="border-t border-[#e8dfcd] bg-[#fffdf9] p-4">
                  <h4 className="font-semibold text-[#0f2d22]">
                    Historique — {selectedExpense.reference}
                  </h4>
                  <div className="mt-3 space-y-2">
                    {selectedExpense.status_history.map((event, index) => (
                      <div key={`${event.occurred_at}-${index}`} className="flex flex-col gap-1 text-sm sm:flex-row sm:items-start sm:justify-between">
                        <span><AdminBadge status={statusLabels[event.status]} /> <span className="ml-2 text-[#5d564e]">{event.note}</span></span>
                        <time className="text-xs text-[#706a61]">{new Date(event.occurred_at).toLocaleString("fr-CA")}</time>
                      </div>
                    ))}
                  </div>
                  {selectedExpense.receipt_file_name && (
                    <p className="mt-3 text-xs text-[#5d564e]">
                      Justificatif local uniquement : {selectedExpense.receipt_file_name} (non transmis).
                    </p>
                  )}
                  <p className="mt-3 text-xs text-[#706a61]">
                    Moyen de paiement : {selectedExpense.payment_method || "—"} · Référence : {selectedExpense.payment_reference || "—"}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[#5d564e]">
                {filteredExpenses.length} résultat{filteredExpenses.length > 1 ? "s" : ""} · Page {currentPage} / {pageCount}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d7cfba] px-3 py-2 text-sm disabled:opacity-40"
                  aria-label="Page précédente"
                >
                  <ChevronLeft size={16} /> Précédente
                </button>
                <button
                  type="button"
                  disabled={currentPage >= pageCount}
                  onClick={() => setPage(currentPage + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d7cfba] px-3 py-2 text-sm disabled:opacity-40"
                  aria-label="Page suivante"
                >
                  Suivante <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
