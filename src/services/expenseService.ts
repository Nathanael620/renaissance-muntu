export const EXPENSE_DEMO_MODE = true;

export const EXPENSE_CATEGORIES = [
  "Développement informatique",
  "Hébergement et maintenance",
  "Communication et marketing",
  "Frais administratifs",
  "Transport et déplacement",
  "Équipement et matériel",
  "Prestations de services",
  "Autres dépenses",
] as const;

export const EXPENSE_CURRENCIES = ["CAD"] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type ExpenseCurrency = (typeof EXPENSE_CURRENCIES)[number];
export type ExpenseStatus =
  | "draft"
  | "awaiting_approval"
  | "rejected"
  | "approved"
  | "paid";

export type ExpenseStatusEvent = {
  status: ExpenseStatus;
  occurred_at: string;
  note: string;
};

export type Expense = {
  id: string;
  reference: string;
  reason: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  currency: ExpenseCurrency;
  expense_date: string | null;
  beneficiary: string;
  payment_method: string;
  payment_reference: string;
  receipt_file_name: string;
  status: ExpenseStatus;
  created_at: string;
  status_history: ExpenseStatusEvent[];
};

export type ExpenseInput = Omit<
  Expense,
  "id" | "reference" | "status" | "created_at" | "status_history"
>;

export type ExpenseWorkflowAction = "submit" | "approve" | "reject" | "pay";

export type ExpenseFinancialPosition = {
  currency: ExpenseCurrency;
  donations_received: number;
  expenses_paid: number;
  expenses_approved_unpaid: number;
  real_balance: number;
  forecast_balance: number;
};

export type DemoExpensePeriodTotal = {
  period: string;
  currency: string;
  paid: number | null;
  approved_unpaid: number | null;
};

export type DemoExpenseChartData = {
  periods: DemoExpensePeriodTotal[];
  withoutDate: number;
};

export function formatExpenseAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("fr-CA", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "XAF" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${new Intl.NumberFormat("fr-CA").format(amount)} ${currency}`;
  }
}

const demoDonations: Record<ExpenseCurrency, number> = {
  CAD: 275,
};

function demoExpense(
  id: string,
  reference: string,
  reason: string,
  category: ExpenseCategory,
  amount: number,
  currency: ExpenseCurrency,
  expenseDate: string | null,
  status: ExpenseStatus,
): Expense {
  const createdAt = new Date().toISOString();
  return {
    id,
    reference,
    reason,
    description: id === "demo-expense-site-development"
      ? "Donnée fictive. Équivalent indiqué par l’utilisateur : 250 000 XAF = 625 CAD; aucun taux de change n’est calculé par l’application."
      : "Donnée fictive de démonstration, non enregistrée sur le serveur.",
    category,
    amount,
    currency,
    expense_date: expenseDate,
    beneficiary: "",
    payment_method: "",
    payment_reference: "",
    receipt_file_name: "",
    status,
    created_at: createdAt,
    status_history: [{
      status,
      occurred_at: createdAt,
      note: "État initial fictif pour la démonstration.",
    }],
  };
}

let demoExpenses: Expense[] = [
  demoExpense(
    "demo-expense-site-development",
    "DEMO-DEP-001",
    "Frais de développement du site",
    "Développement informatique",
    625,
    "CAD",
    null,
    "draft",
  ),
  demoExpense(
    "demo-expense-hosting",
    "DEMO-DEP-002",
    "Renouvellement d’hébergement (exemple fictif)",
    "Hébergement et maintenance",
    120,
    "CAD",
    "2026-12-01",
    "awaiting_approval",
  ),
  demoExpense(
    "demo-expense-material",
    "DEMO-DEP-003",
    "Achat de matériel (exemple fictif)",
    "Équipement et matériel",
    75,
    "CAD",
    "2026-12-02",
    "rejected",
  ),
  demoExpense(
    "demo-expense-service",
    "DEMO-DEP-004",
    "Prestation de service (exemple fictif)",
    "Prestations de services",
    125,
    "CAD",
    "2026-12-05",
    "approved",
  ),
  demoExpense(
    "demo-expense-paid-cad-license",
    "DEMO-DEP-005",
    "Dépense réglée (exemple fictif)",
    "Frais administratifs",
    250,
    "CAD",
    "2026-12-03",
    "paid",
  ),
  demoExpense(
    "demo-expense-paid-cad",
    "DEMO-DEP-006",
    "Licence logicielle (exemple fictif)",
    "Développement informatique",
    25,
    "CAD",
    "2026-12-04",
    "paid",
  ),
];

const validTransitions: Record<ExpenseWorkflowAction, {
  from: ExpenseStatus;
  to: ExpenseStatus;
  note: string;
}> = {
  submit: {
    from: "draft",
    to: "awaiting_approval",
    note: "Soumise pour approbation dans la démonstration.",
  },
  approve: {
    from: "awaiting_approval",
    to: "approved",
    note: "Approuvée dans la démonstration.",
  },
  reject: {
    from: "awaiting_approval",
    to: "rejected",
    note: "Rejetée dans la démonstration.",
  },
  pay: {
    from: "approved",
    to: "paid",
    note: "Marquée payée dans la démonstration.",
  },
};

function cloneExpense(expense: Expense): Expense {
  return {
    ...expense,
    status_history: expense.status_history.map((event) => ({ ...event })),
  };
}

function assertExpenseDate(date: string): void {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T00:00:00.000Z`)
    : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error("La date de la dépense est invalide.");
  }
}

export function listDemoExpenses(): Expense[] {
  return demoExpenses.map(cloneExpense);
}

export function getDemoExpenseChartData(
  expenses: Expense[] = listDemoExpenses(),
): DemoExpenseChartData {
  const totals = new Map<string, DemoExpensePeriodTotal>();
  let withoutDate = 0;

  for (const expense of expenses) {
    const date = expense.expense_date;
    const parsedDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(`${date}T00:00:00.000Z`)
      : null;
    const hasValidDate = Boolean(
      date &&
      parsedDate &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === date
    );
    if (!hasValidDate) withoutDate += 1;

    if (expense.status !== "paid" && expense.status !== "approved") continue;
    if (!hasValidDate) continue;

    if (!date) continue;
    const period = date.slice(0, 7);
    const key = `${expense.currency}:${period}`;
    const total = totals.get(key) ?? {
      period,
      currency: expense.currency,
      paid: null,
      approved_unpaid: null,
    };
    if (expense.status === "paid") {
      total.paid = (total.paid ?? 0) + expense.amount;
    } else {
      total.approved_unpaid = (total.approved_unpaid ?? 0) + expense.amount;
    }
    totals.set(key, total);
  }

  return {
    periods: [...totals.values()].sort((left, right) =>
      left.currency.localeCompare(right.currency) ||
      left.period.localeCompare(right.period)
    ),
    withoutDate,
  };
}

export function createDemoExpense(
  input: ExpenseInput,
  initialStatus: "draft" | "awaiting_approval",
): Expense {
  assertExpenseDate(input.expense_date ?? "");
  const createdAt = new Date().toISOString();
  const expense: Expense = {
    ...input,
    id: `demo-expense-${crypto.randomUUID()}`,
    reference: `DEMO-DEP-${String(demoExpenses.length + 1).padStart(3, "0")}`,
    status: initialStatus,
    created_at: createdAt,
    status_history: [{
      status: initialStatus,
      occurred_at: createdAt,
      note: initialStatus === "draft"
        ? "Brouillon créé dans la démonstration."
        : "Soumise pour approbation dans la démonstration.",
    }],
  };
  demoExpenses = [expense, ...demoExpenses];
  return cloneExpense(expense);
}

export function updateDemoExpense(id: string, input: ExpenseInput): Expense {
  assertExpenseDate(input.expense_date ?? "");
  const existing = demoExpenses.find((expense) => expense.id === id);
  if (!existing || !["draft", "rejected"].includes(existing.status)) {
    throw new Error("Seuls les brouillons ou les dépenses rejetées peuvent être corrigés.");
  }

  const wasRejected = existing.status === "rejected";
  const updated: Expense = {
    ...existing,
    ...input,
    status: wasRejected ? "draft" : existing.status,
    status_history: [...existing.status_history],
  };
  if (wasRejected) {
    updated.status_history.push({
      status: "draft",
      occurred_at: new Date().toISOString(),
      note: "Dépense rejetée corrigée et remise en brouillon dans la démonstration.",
    });
  }
  demoExpenses = demoExpenses.map((expense) => expense.id === id ? updated : expense);
  return cloneExpense(updated);
}

export function transitionDemoExpense(
  id: string,
  action: ExpenseWorkflowAction,
): Expense {
  const transition = validTransitions[action];
  const existing = demoExpenses.find((expense) => expense.id === id);
  if (!existing || existing.status !== transition.from) {
    throw new Error("Cette action n’est pas disponible pour l’état actuel de la dépense.");
  }
  const updated: Expense = {
    ...existing,
    status: transition.to,
    status_history: [
      ...existing.status_history,
      {
        status: transition.to,
        occurred_at: new Date().toISOString(),
        note: transition.note,
      },
    ],
  };
  demoExpenses = demoExpenses.map((expense) => expense.id === id ? updated : expense);
  return cloneExpense(updated);
}

export function calculateDemoFinancialPositions(
  expenses: Expense[] = demoExpenses,
): ExpenseFinancialPosition[] {
  const currencies = new Set<ExpenseCurrency>([
    ...Object.keys(demoDonations) as ExpenseCurrency[],
    ...expenses.map((expense) => expense.currency),
  ]);
  return [...currencies].map((currency) => {
    const expensesPaid = expenses
      .filter((expense) => expense.currency === currency && expense.status === "paid")
      .reduce((total, expense) => total + expense.amount, 0);
    const expensesApprovedUnpaid = expenses
      .filter((expense) => expense.currency === currency && expense.status === "approved")
      .reduce((total, expense) => total + expense.amount, 0);
    const donationsReceived = demoDonations[currency];
    const realBalance = donationsReceived - expensesPaid;
    return {
      currency,
      donations_received: donationsReceived,
      expenses_paid: expensesPaid,
      expenses_approved_unpaid: expensesApprovedUnpaid,
      real_balance: realBalance,
      forecast_balance: realBalance - expensesApprovedUnpaid,
    };
  }).filter((position) =>
    position.donations_received > 0 ||
    position.expenses_paid > 0 ||
    position.expenses_approved_unpaid > 0
  );
}
