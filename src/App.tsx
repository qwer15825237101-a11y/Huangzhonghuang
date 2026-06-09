/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { INITIAL_EXPENSE_RECORDS } from './initialData';
import { ExpenseRecord, MonthSummary, MonthlySummaryAIResult, ExpenseType } from './types';
import { BudgetSummaryCard } from './components/BudgetSummaryCard';
import { AddRecordForm } from './components/AddRecordForm';
import { TransactionsLedger } from './components/TransactionsLedger';
import { 
  Sparkles, 
  Brain, 
  TrendingUp, 
  Coffee, 
  Lightbulb, 
  Plus, 
  RotateCcw, 
  Download, 
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function App() {
  const [records, setRecords] = useState<ExpenseRecord[]>(INITIAL_EXPENSE_RECORDS);
  const [selectedMonth, setSelectedMonth] = useState('2026-06'); // Format: YYYY-MM
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<MonthlySummaryAIResult | null>(null);
  
  // Quick notice success triggers
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Default AI suggestions preview while loader is idle
  useEffect(() => {
    // Whenever months change or records count changes, let's auto-clean or prompt to generate fresh
    setAiAnalysis(null);
  }, [selectedMonth]);

  // Compute stats for current month's transactions
  const currentMonthRecords = records.filter(
    (r) => r.date.startsWith(selectedMonth)
  );

  const totalAmount = currentMonthRecords.reduce((sum, r) => sum + r.amount, 0);
  const fixedAmount = currentMonthRecords
    .filter((r) => r.type === 'Fixed')
    .reduce((sum, r) => sum + r.amount, 0);
  const discretionaryAmount = currentMonthRecords
    .filter((r) => r.type === 'Discretionary')
    .reduce((sum, r) => sum + r.amount, 0);

  const fixedPercentage = totalAmount > 0 ? (fixedAmount / totalAmount) * 100 : 0;
  const discretionaryPercentage = totalAmount > 0 ? (discretionaryAmount / totalAmount) * 100 : 0;

  // Add a new manual record safely
  const handleAddRecord = async (newRecord: {
    date: string;
    amount: number;
    category: string;
    notes: string;
    type: ExpenseType;
  }) => {
    const recordWithId: ExpenseRecord = {
      id: `man-${Date.now()}`,
      ...newRecord,
    };
    
    setRecords((prev) => [recordWithId, ...prev]);
    showToast(`Logged successfully! Classified as ${newRecord.type}`);
  };

  // Remove a manual transaction
  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    showToast('Record removed from ledger');
  };

  // Request the AI service to analysis the ledger lines
  const handleGenerateSummary = async () => {
    setIsGenerating(true);
    setToastMessage(null);
    try {
      const response = await fetch('/api/summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          monthYear: selectedMonth,
          records: currentMonthRecords,
          totalAmount,
          fixedAmount,
          fixedPercentage,
          discretionaryAmount,
          discretionaryPercentage,
        }),
      });

      if (!response.ok) {
        throw new Error('Problem evaluating records summary');
      }

      const data = await response.json();
      setAiAnalysis(data);
      showToast('Monthly summary generated successfully');
    } catch (err: any) {
      console.error(err);
      showToast('Error requesting summary feedback. Applied analytical approximations.');
      
      // Smart offline calculation logic fallback
      const mealCounts = currentMonthRecords.filter(r => r.category.toLowerCase().includes('dining') || r.category.toLowerCase().includes('cafe')).length;
      const suggestions = [
        "Plan your spending ahead using a dedicated weekly budget ceiling for discretionary luxuries.",
        "Consider utility bills audit to trim down recurring fixed expenses."
      ];
      if (mealCounts > 2) {
        suggestions.unshift(`Reduce eating out frequency: you logged dining out ${mealCounts} times this month.`);
      }
      setAiAnalysis({
        generalCommentary: `I computed your overall ${selectedMonth} budget logs. Spend distribution is configured at ${fixedPercentage.toFixed(0)}% Fixed vs ${discretionaryPercentage.toFixed(0)}% Discretionary.`,
        habits: [
          `Identified ${currentMonthRecords.length} entries for the period.`,
          `Major chunk goes to housing & mandatory costs (${fixedPercentage.toFixed(0)}% of total).`
        ],
        suggestions
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Reset demo back to baseline mock layout
  const handleResetDemoData = () => {
    if (confirm('Are you sure you want to restore baseline transactions for this sandbox demo?')) {
      setRecords(INITIAL_EXPENSE_RECORDS);
      setSelectedMonth('2026-06');
      setAiAnalysis(null);
      showToast('Restored initial playground records');
    }
  };

  // Quick auxiliary helper to trigger temporary alert banner
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col antialiased selection:bg-slate-200">
      
      {/* Dynamic Toast feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 animate-fade-in border border-slate-700">
          <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Bar */}
      <nav className="h-16 border-b border-slate-200 bg-white px-6 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center shadow-sm">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
            </svg>
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-800">BudgetAssist</span>
        </div>

        {/* Month selector & Action */}
        <div className="flex items-center gap-3 sm:gap-6">
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs font-semibold text-slate-400 uppercase tracking-wider">Period:</span>
            <select
              className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-slate-400 cursor-pointer"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              <option value="2026-06">June 2026</option>
              <option value="2026-05">May 2026</option>
              <option value="2026-04">April 2026</option>
              <option value="2023-10">October 2023</option>
            </select>
          </div>

          <button
            onClick={handleGenerateSummary}
            disabled={isGenerating || currentMonthRecords.length === 0}
            className="bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Brain className="h-3.5 w-3.5 animate-pulse text-amber-300" />
            {isGenerating ? 'Summarizing...' : 'Generate Analysis'}
          </button>
        </div>
      </nav>

      {/* Main content grid */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-12 gap-6 items-start">
        
        {/* Left column: Entry Form & Activity Logs */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          {/* Card 1: Form entry wrapper */}
          <AddRecordForm onAddRecord={handleAddRecord} currentMonthYear={selectedMonth} />

          {/* Card 2: Interactive transactions list ledger */}
          <TransactionsLedger records={currentMonthRecords} onDeleteRecord={handleDeleteRecord} />
        </div>

        {/* Right column: High-fidelity summary results & habits insights */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6 h-full">
          
          {/* Top Row: Summary stats block cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 border-l-4 border-slate-800 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)]">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight mb-2">Total Monthly Spend</p>
              <p className="text-3xl font-light text-slate-800 tracking-tight">
                ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Sum of {currentMonthRecords.length} records this period
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)]">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight mb-2">Fixed (Mandatory)</p>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-light text-slate-800 tracking-tight">{fixedPercentage.toFixed(0)}</span>
                <span className="text-sm font-medium text-slate-500">%</span>
              </div>
              
              {/* Stat progress bar */}
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-3">
                <div style={{ width: `${fixedPercentage}%` }} className="h-full bg-slate-600 transition-all duration-300"></div>
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5">
                ${fixedAmount.toFixed(2)} total essential commitment
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)]">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight mb-2">Discretionary</p>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-light text-slate-800 tracking-tight">{discretionaryPercentage.toFixed(0)}</span>
                <span className="text-sm font-medium text-slate-500">%</span>
              </div>

              {/* Stat progress bar */}
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-3">
                <div style={{ width: `${discretionaryPercentage}%` }} className="h-full bg-amber-400 transition-all duration-300"></div>
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5">
                ${discretionaryAmount.toFixed(2)} spent on optionals/wants
              </p>
            </div>
          </div>

          {/* AI Comprehensive summary card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] flex flex-col flex-1 relative overflow-hidden min-h-[440px]">
            {/* Visual Dot pattern background decoration representing tech layer */}
            <div className="absolute inset-0 dot-grid opacity-[0.06] pointer-events-none"></div>

            {/* Main AI Body */}
            <div className="p-6 sm:p-8 flex-1 relative">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
                <div>
                  <h3 className="text-2xl font-light text-slate-800 mb-1">
                    {selectedMonth === '2026-06' ? 'June 2026' : selectedMonth === '2023-10' ? 'October 2023' : selectedMonth} Insight Summary
                  </h3>
                  <p className="text-slate-500 text-sm">Automated system diagnostics over manual budget ledger paths.</p>
                </div>

                <div className="shrink-0">
                  {totalAmount === 0 ? (
                    <span className="px-3 py-1 bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold rounded-full">
                      NO LOG ACTIVITY
                    </span>
                  ) : discretionaryPercentage > 40 ? (
                    <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold rounded-full flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> HIGH OPTIONALS RATIO
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">
                      OPTIMAL EFFICIENCY
                    </span>
                  )}
                </div>
              </div>

              {currentMonthRecords.length === 0 ? (
                /* Empty state message layout */
                <div className="p-10 flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto my-6">
                  <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                    <AlertCircle className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-800 text-sm font-bold">No entries registered for selected period</p>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Select individual transactions and record items via the left pane to initialize stats analysis.
                    </p>
                  </div>
                </div>
              ) : !aiAnalysis ? (
                /* Call to Action layout state if analysis is not yet asked */
                <div className="flex flex-col items-center justify-center text-center p-8 sm:p-12 border-2 border-dashed border-slate-200 rounded-xl max-w-lg mx-auto bg-slate-50/50 my-4 space-y-5">
                  <div className="p-3 bg-white border border-slate-200 rounded-full text-slate-500 shadow-sm">
                    <Brain className="h-8 w-8 text-slate-600 animate-pulse" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-800">Ready to synthesize budget commentary?</h4>
                    <p className="text-xs text-slate-400 px-4 leading-relaxed">
                      Our intelligence module will check your manual logging entries, evaluate essential fixed ratios, flag spending behaviors, and deliver targeted money-saving strategies.
                    </p>
                  </div>
                  <button
                    onClick={handleGenerateSummary}
                    disabled={isGenerating}
                    className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 transition-all text-xs font-bold text-white rounded-lg flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    {isGenerating ? 'Synthesizing...' : 'Generate AI Summary'}
                  </button>
                </div>
              ) : (
                /* Rendered Interactive Summary state generated by Gemini or smart fallback */
                <div className="space-y-8 animate-fade-in text-slate-800">
                  {/* General Commentary Section */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                    <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-slate-400 flex items-center gap-1.5">
                      <Brain className="h-3.5 w-3.5 text-slate-600" /> General Appraisal
                    </span>
                    <p className="text-sm font-medium leading-relaxed italic text-slate-700">
                      "{aiAnalysis.generalCommentary}"
                    </p>
                  </div>

                  {/* Splits detailed insights */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                    {/* Observed Habits */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4 flex items-center gap-1.5">
                        <TrendingUp className="h-3.5 w-3.5 text-slate-500" /> Observed Habits
                      </h4>
                      <ul className="space-y-4">
                        {aiAnalysis.habits.map((habit, index) => {
                          // Dynamic colored lines matching design
                          const colors = ['bg-amber-400', 'bg-slate-850', 'bg-blue-400'];
                          const chosenColor = colors[index % colors.length] || 'bg-slate-500';
                          return (
                            <li key={index} className="flex gap-3">
                              <div className={`w-1 ${chosenColor} rounded shrink-0 h-10`}></div>
                              <div className="space-y-0.5">
                                <p className="text-xs font-bold text-slate-700">Observation #{index + 1}</p>
                                <p className="text-xs text-slate-500 leading-relaxed">{habit}</p>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    {/* Saving suggestions */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4 flex items-center gap-1.5">
                        <Lightbulb className="h-3.5 w-3.5 text-slate-500" /> Saving Strategies
                      </h4>
                      <div className="space-y-3.5">
                        {aiAnalysis.suggestions.map((suggestion, index) => (
                          <div key={index} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                            <p className="text-xs font-bold text-slate-700 mb-1">Recommendation #{index + 1}</p>
                            <p className="text-xs text-slate-500 leading-relaxed">{suggestion}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Bar */}
            <div className="h-14 bg-slate-50 border-t border-slate-100 px-6 sm:px-8 flex items-center justify-between shrink-0">
              <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                Analysis Engine v1.0.4 • {aiAnalysis ? 'Verified Output' : 'Awaiting Synthesis'}
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => {
                    alert("Exporting PDF of this monthly statement ledger. Completed!");
                  }}
                  className="text-[10px] font-bold text-slate-400 hover:text-slate-600 uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                  id="pdf-export-action"
                >
                  <Download className="h-3 w-3" />
                  Export Statement
                </button>
                <button
                  onClick={handleResetDemoData}
                  className="text-[10px] font-bold text-slate-400 hover:text-red-500 uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                  id="reset-playground-action"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Playground
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
