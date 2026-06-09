/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';

interface BudgetSummaryCardProps {
  totalAmount: number;
  fixedAmount: number;
  fixedPercentage: number;
  discretionaryAmount: number;
  discretionaryPercentage: number;
}

export const BudgetSummaryCard: React.FC<BudgetSummaryCardProps> = ({
  totalAmount,
  fixedAmount,
  fixedPercentage,
  discretionaryAmount,
  discretionaryPercentage,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)]">
      <div className="space-y-6">
        <div>
          <span className="text-xs uppercase tracking-wider font-mono text-slate-400">Total Monthly Expenditure</span>
          <h2 className="text-4xl font-extrabold tracking-tight text-slate-800 mt-1">
            ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h2>
        </div>

        {/* Proportional breakdown cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-slate-600" />
                Fixed (Mandatory)
              </span>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                {fixedPercentage.toFixed(0)}%
              </span>
            </div>
            <p className="text-2xl font-bold text-slate-800">
              ${fixedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-400 leading-snug">
              Committed obligations such as housing rent, loans, and vital utility bills.
            </p>
          </div>

          <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Discretionary
              </span>
              <span className="text-xs font-mono font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200">
                {discretionaryPercentage.toFixed(0)}%
              </span>
            </div>
            <p className="text-2xl font-bold text-slate-800">
              ${discretionaryAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-400 leading-snug">
              Optional spendings like restaurants, entertainment, shopping, and cafes.
            </p>
          </div>
        </div>

        {/* Split Visual Meter */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>Fixed: {fixedPercentage.toFixed(0)}%</span>
            <span>Discretionary: {discretionaryPercentage.toFixed(0)}%</span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
            <div 
              style={{ width: `${fixedPercentage}%` }} 
              className="h-full bg-slate-800 transition-all duration-500"
              title={`Fixed: ${fixedPercentage.toFixed(0)}%`}
            />
            <div 
              style={{ width: `${discretionaryPercentage}%` }} 
              className="h-full bg-amber-400 transition-all duration-500"
              title={`Discretionary: ${discretionaryPercentage.toFixed(0)}%`}
            />
          </div>
          <p className="text-[11px] text-slate-400 italic text-center">
            Financially sound households target keeping discretionary spending under 30% of total income.
          </p>
        </div>
      </div>
    </div>
  );
};
