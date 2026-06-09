/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ExpenseRecord, ExpenseType } from '../types';
import { Trash2, Search, Filter, Calendar, Tag, FileText } from 'lucide-react';

interface TransactionsLedgerProps {
  records: ExpenseRecord[];
  onDeleteRecord: (id: string) => void;
}

export const TransactionsLedger: React.FC<TransactionsLedgerProps> = ({
  records,
  onDeleteRecord,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ExpenseType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Gather unique categories from current records for dropdown filtering
  const uniqueCategories = Array.from(new Set(records.map((r) => r.category)));

  // Filter the records list based on searching & filtering inputs
  const filteredRecords = records.filter((r) => {
    const matchesSearch =
      r.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.notes || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || r.type === typeFilter;
    const matchesCategory = categoryFilter === 'all' || r.category === categoryFilter;

    return matchesSearch && matchesType && matchesCategory;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col h-full">
      {/* Header section with search & filter widgets */}
      <div className="p-5 border-b border-slate-100 bg-slate-50/50 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Ledger & Recent Records</h3>
            <p className="text-xs text-slate-400 mt-0.5">Showing {filteredRecords.length} of {records.length} total logging entries</p>
          </div>

          {/* Quick Clear Filter feedback */}
          {(searchTerm !== '' || typeFilter !== 'all' || categoryFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setTypeFilter('all');
                setCategoryFilter('all');
              }}
              className="text-xs text-slate-500 hover:text-slate-800 underline transition-all self-start sm:self-auto"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Inputs row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search text input */}
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="Search category/notes..."
              className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:outline-none transition-colors"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Type Filter */}
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-slate-400">
              <Filter className="h-3.5 w-3.5" />
            </span>
            <select
              className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-100 rounded-lg focus:border-slate-400 focus:outline-none"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
            >
              <option value="all">All Expense Types</option>
              <option value="Fixed">Fixed Obligations</option>
              <option value="Discretionary">Discretionary</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-slate-400">
              <Tag className="h-3.5 w-3.5" />
            </span>
            <select
              className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-100 rounded-lg focus:border-slate-400  focus:outline-none"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Records ledger body */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[360px]">
        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <p className="text-sm font-medium">No transactions found matching search filters.</p>
            <p className="text-xs">Create more records above or adjust search query to list matched lines.</p>
          </div>
        ) : (
          filteredRecords.map((item) => {
            const formattedDate = new Date(item.date).toLocaleDateString('en-US', {
              month: 'short',
              day: '2-digit',
              year: 'numeric'
            });

            return (
              <div
                key={item.id}
                className="p-4 hover:bg-slate-50/50 flex items-center justify-between transition-colors group"
                id={`transaction-${item.id}`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {/* Category icon bubble */}
                  <div className="mt-0.5 p-2 bg-slate-100 rounded-lg text-slate-500 shrink-0">
                    <Tag className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-800 text-sm truncate">{item.category}</span>
                      
                      {item.type === 'Fixed' ? (
                        <span className="bg-slate-200/80 text-slate-600 border border-slate-300/40 text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 rounded-md shrink-0">
                          Fixed
                        </span>
                      ) : (
                        <span className="bg-amber-100 text-amber-800 border border-amber-200/60 text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 rounded-md shrink-0">
                          Discretionary
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formattedDate}
                      </span>
                      {item.notes && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="italic flex items-center gap-1 truncate max-w-[200px] sm:max-w-xs" title={item.notes}>
                            <FileText className="h-3 w-3 shrink-0" />
                            {item.notes}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Amount and delete action */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="font-mono text-base font-bold text-slate-800">
                      -${item.amount.toFixed(2)}
                    </span>
                  </div>

                  <button
                    onClick={() => onDeleteRecord(item.id)}
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all group-hover:opacity-100 opacity-80 sm:opacity-0 cursor-pointer"
                    title="Remove record line"
                    id={`delete-btn-${item.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Ledger status and reset triggers */}
      <div className="bg-slate-50/50 p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 font-mono">
        <span>Records logged: {records.length}</span>
        <span>Filtered: {filteredRecords.length}</span>
      </div>
    </div>
  );
};
