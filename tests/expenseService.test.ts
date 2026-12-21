import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateDemoFinancialPositions,
  createDemoExpense,
  formatExpenseAmount,
  getDemoExpenseChartData,
  listDemoExpenses,
  transitionDemoExpense,
  updateDemoExpense,
  type Expense,
} from "../src/services/expenseService.ts";

function makeExpense(overrides: Partial<Expense>): Expense {
  return {
    id: "test-expense",
    reference: "TEST-001",
    reason: "Dépense de test",
    description: "",
    category: "Autres dépenses",
    amount: 0,
    currency: "CAD",
    expense_date: "2026-12-17",
    beneficiary: "",
    payment_method: "",
    payment_reference: "",
    receipt_file_name: "",
    status: "draft",
    created_at: "2026-12-17T10:00:00.000Z",
    status_history: [],
    ...overrides,
  };
}

test("the requested XAF example is a fictitious CAD draft without an invented expense date", () => {
  const expenses = listDemoExpenses();
  const example = expenses.find((expense) => expense.reference === "DEMO-DEP-001");

  assert.ok(example);
  assert.equal(new Set(expenses.map((expense) => expense.id)).size, expenses.length);
  assert.equal(example.reason, "Frais de développement du site");
  assert.equal(example.category, "Développement informatique");
  assert.equal(example.amount, 625);
  assert.equal(example.currency, "CAD");
  assert.equal(example.status, "draft");
  assert.equal(example.expense_date, null);
  assert.match(example.description, /250 000 XAF = 625 CAD/);
  assert.match(formatExpenseAmount(example.amount, example.currency), /625/);
});

test("only approved-unpaid and paid expenses affect the CAD balance", () => {
  const positions = new Map(calculateDemoFinancialPositions([
    makeExpense({ id: "draft", amount: 625, currency: "CAD", status: "draft" }),
    makeExpense({ id: "awaiting", amount: 12, currency: "CAD", status: "awaiting_approval" }),
    makeExpense({ id: "rejected", amount: 5, currency: "CAD", status: "rejected" }),
    makeExpense({ id: "approved", amount: 50, currency: "CAD", status: "approved" }),
    makeExpense({ id: "paid", amount: 250, currency: "CAD", status: "paid" }),
  ]).map((position) => [position.currency, position]));

  assert.deepEqual(
    [positions.get("CAD")?.real_balance, positions.get("CAD")?.forecast_balance],
    [25, -25],
  );
  assert.equal(positions.size, 1);
  const cadPosition = positions.get("CAD");
  assert.ok(cadPosition);
  assert.match(formatExpenseAmount(cadPosition.forecast_balance, "CAD"), /-/);
});

test("demo chart data separates currencies and statuses and excludes undated or ineligible expenses", () => {
  const chart = getDemoExpenseChartData([
    makeExpense({ id: "paid-cad", amount: 50, status: "paid", expense_date: "2026-12-03" }),
    makeExpense({ id: "approved-cad", amount: 7, status: "approved", expense_date: "2026-12-15" }),
    makeExpense({
      id: "paid-xaf",
      amount: 250000,
      currency: "XAF" as Expense["currency"],
      status: "paid",
      expense_date: "2026-12-03",
    }),
    makeExpense({ id: "draft", amount: 625, status: "draft", expense_date: null }),
    makeExpense({ id: "pending", amount: 99, status: "awaiting_approval", expense_date: "2026-12-03" }),
    makeExpense({ id: "rejected", amount: 99, status: "rejected", expense_date: "2026-12-03" }),
    makeExpense({ id: "paid-without-valid-date", amount: 5, status: "paid", expense_date: "2026-02-31" }),
  ]);

  assert.deepEqual(chart.periods, [
    { period: "2026-12", currency: "CAD", paid: 50, approved_unpaid: 7 },
    { period: "2026-12", currency: "XAF", paid: 250000, approved_unpaid: null },
  ]);
  assert.equal(chart.withoutDate, 2);
});

test("the public demo chart uses the existing fixtures and omits the undated draft", () => {
  const chart = getDemoExpenseChartData();

  assert.deepEqual(chart.periods, [
    { period: "2026-12", currency: "CAD", paid: 275, approved_unpaid: 125 },
  ]);
  assert.equal(chart.withoutDate, 1);
});

test("the workflow only accepts valid transitions and corrections return rejected expenses to draft", () => {
  assert.throws(() => transitionDemoExpense("demo-expense-site-development", "pay"));

  const beforeSubmit = calculateDemoFinancialPositions().find((position) => position.currency === "CAD");
  const submitted = transitionDemoExpense("demo-expense-site-development", "submit");
  assert.equal(submitted.status, "awaiting_approval");
  const afterSubmit = calculateDemoFinancialPositions().find((position) => position.currency === "CAD");
  assert.deepEqual(
    [afterSubmit?.real_balance, afterSubmit?.forecast_balance],
    [beforeSubmit?.real_balance, beforeSubmit?.forecast_balance],
  );

  const approved = transitionDemoExpense("demo-expense-hosting", "approve");
  assert.equal(approved.status, "approved");
  const paid = transitionDemoExpense("demo-expense-hosting", "pay");
  assert.equal(paid.status, "paid");
  assert.equal(paid.status_history.at(-1)?.status, "paid");

  const rejected = listDemoExpenses().find((expense) => expense.id === "demo-expense-material");
  assert.ok(rejected);
  const corrected = updateDemoExpense(rejected.id, {
    reason: rejected.reason,
    description: rejected.description,
    category: rejected.category,
    amount: rejected.amount,
    currency: rejected.currency,
    expense_date: "2026-12-17",
    beneficiary: rejected.beneficiary,
    payment_method: rejected.payment_method,
    payment_reference: rejected.payment_reference,
    receipt_file_name: rejected.receipt_file_name,
  });
  assert.equal(corrected.status, "draft");
  assert.equal(corrected.status_history.at(-1)?.status, "draft");
});

test("a new demo expense requires a valid date and remains a draft until submitted", () => {
  const example = listDemoExpenses()[0];
  const input = {
    reason: example.reason,
    description: example.description,
    category: example.category,
    amount: example.amount,
    currency: example.currency,
    expense_date: "2026-12-17",
    beneficiary: "",
    payment_method: "",
    payment_reference: "",
    receipt_file_name: "",
  };

  assert.throws(() => createDemoExpense({ ...input, expense_date: "2026-02-31" }, "draft"));
  const beforeDraft = calculateDemoFinancialPositions().find((position) => position.currency === "CAD");
  const created = createDemoExpense(input, "draft");
  assert.equal(created.amount, 625);
  assert.equal(created.currency, "CAD");
  assert.equal(created.status, "draft");
  const afterDraft = calculateDemoFinancialPositions().find((position) => position.currency === "CAD");
  assert.deepEqual(
    [afterDraft?.real_balance, afterDraft?.forecast_balance],
    [beforeDraft?.real_balance, beforeDraft?.forecast_balance],
  );
});
