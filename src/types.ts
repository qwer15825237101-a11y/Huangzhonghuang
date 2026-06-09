/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ExpenseType = 'Fixed' | 'Discretionary';

export interface ExpenseRecord {
  id: string;
  date: string; // ISO format: YYYY-MM-DD
  amount: number;
  category: string;
  notes?: string;
  type: ExpenseType;
}

export interface MonthlySummaryAIResult {
  habits: string[];
  suggestions: string[];
  generalCommentary: string;
}

export interface MonthSummary {
  monthYear: string; // YYYY-MM
  totalAmount: number;
  fixedAmount: number;
  fixedPercentage: number;
  discretionaryAmount: number;
  discretionaryPercentage: number;
  records: ExpenseRecord[];
  aiAnalysis?: MonthlySummaryAIResult;
}
