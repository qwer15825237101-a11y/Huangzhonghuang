/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExpenseRecord } from "./types";

export const DEFAULT_CATEGORIES = [
  "Rent & Housing",
  "Groceries & Supplies",
  "Dining Out & Cafes",
  "Transportation & Commute",
  "Entertainment & Shopping",
  "Education & Subscriptions",
  "Medical & Healthcare",
  "Other Expenses"
];

export const INITIAL_EXPENSE_RECORDS: ExpenseRecord[] = [
  {
    id: "demo-1",
    date: "2026-06-01",
    amount: 1400.00,
    category: "Rent & Housing",
    notes: "Monthly apartment rental payment",
    type: "Fixed"
  },
  {
    id: "demo-2",
    date: "2026-06-01",
    amount: 32.50,
    category: "Education & Subscriptions",
    notes: "Professional software subscription",
    type: "Fixed"
  },
  {
    id: "demo-3",
    date: "2026-06-01",
    amount: 110.40,
    category: "Groceries & Supplies",
    notes: "Fresh produce and weekly essentials",
    type: "Fixed"
  },
  {
    id: "demo-4",
    date: "2026-06-02",
    amount: 45.00,
    category: "Transportation & Commute",
    notes: "Subway pass top-up",
    type: "Fixed"
  },
  {
    id: "demo-5",
    date: "2026-06-02",
    amount: 58.20,
    category: "Dining Out & Cafes",
    notes: "Lunch with friends at ramen shop",
    type: "Discretionary"
  },
  {
    id: "demo-6",
    date: "2026-06-03",
    amount: 85.00,
    category: "Entertainment & Shopping",
    notes: "Concert tickets booking",
    type: "Discretionary"
  }
];
