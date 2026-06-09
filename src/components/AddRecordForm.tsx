/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Calendar, Tag, FileText, Mic, MicOff, Volume2, Sparkles, Check, AlertCircle } from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../initialData';
import { ExpenseType } from '../types';

interface AddRecordFormProps {
  onAddRecord: (record: {
    date: string;
    amount: number;
    category: string;
    notes: string;
    type: ExpenseType;
  }) => Promise<void>;
  currentMonthYear: string; // YYYY-MM
}

export const AddRecordForm: React.FC<AddRecordFormProps> = ({
  onAddRecord,
  currentMonthYear,
}) => {
  // Configured date context (aligned with overall app date selection)
  const [date, setDate] = useState('2026-06-03');
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORIES[1]); // Default to Groceries
  const [customCategory, setCustomCategory] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [type, setType] = useState<ExpenseType>('Fixed');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClassifying, setIsClassifying] = useState(false);

  // Voice Dictation state
  const [isListening, setIsListening] = useState(false);
  const [speechText, setSpeechText] = useState<string>('');
  const [speechError, setSpeechError] = useState<string>('');
  const [isProcessingSpeech, setIsProcessingSpeech] = useState(false);
  const [speechSuccessHint, setSpeechSuccessHint] = useState(false);

  // Sync date selection context
  useEffect(() => {
    const today = new Date();
    const dayStr = today.getDate().toString().padStart(2, '0');
    // Align with our 2026-06 current context
    setDate(`${currentMonthYear}-03`);
  }, [currentMonthYear]);

  // Handle local predictive defaults for categories
  useEffect(() => {
    const selected = category === 'Custom' ? customCategory : category;
    const catLower = selected.toLowerCase().trim();

    const fixedKeywords = [
      'rent', 'housing', 'grocery', 'groceries', 'commute', 'transportation', 'medical', 
      'health', 'tuition', 'insurance', 'loan', 'mortgage', 'utility', 'electricity', 'water', 'gas', 'internet'
    ];
    
    const isFixedCandidate = fixedKeywords.some(kw => catLower.includes(kw));
    setType(isFixedCandidate ? 'Fixed' : 'Discretionary');
  }, [category, customCategory]);

  const processRecognizedText = async (text: string) => {
    setIsProcessingSpeech(true);
    setSpeechError('');
    setSpeechSuccessHint(false);
    try {
      const response = await fetch('/api/parse-voice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          referenceDate: date,
        })
      });

      if (!response.ok) {
        throw new Error('Problem evaluating speech context');
      }

      const parsed = await response.json();
      
      // Map extracted values in high fidelity back to input states!
      if (parsed.amount > 0) {
        setAmount(parsed.amount.toString());
      }
      if (parsed.date) {
        setDate(parsed.date);
      }
      if (parsed.category) {
        const matchesCategory = DEFAULT_CATEGORIES.some(cat => cat.toLowerCase().trim() === parsed.category.toLowerCase().trim());
        if (matchesCategory) {
          const matched = DEFAULT_CATEGORIES.find(cat => cat.toLowerCase().trim() === parsed.category.toLowerCase().trim());
          setCategory(matched || parsed.category);
        } else {
          setCategory('Custom');
          setCustomCategory(parsed.category);
        }
      }
      if (parsed.notes) {
        setNotes(parsed.notes);
      }
      if (parsed.type) {
        setType(parsed.type);
      }

      setSpeechSuccessHint(true);
      setTimeout(() => setSpeechSuccessHint(false), 6000);

    } catch (err: any) {
      console.error(err);
      setSpeechError("Could not recognize financial details. Please retry speaking clearly.");
    } finally {
      setIsProcessingSpeech(false);
    }
  };

  const handleStartListening = () => {
    setSpeechError('');
    setSpeechText('');
    setSpeechSuccessHint(false);

    const SpeechLib = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    // Check if browser has speech API active
    if (!SpeechLib) {
      // Browser Speech not available (or missing client-side microphone hardware permission): guide with automated simulation
      const mockPhrases = [
        "sixty five dollars on groceries at Trader Joe's yesterday",
        "housing rent payment thirteen hundred dollars for June first",
        "thirty two dollars fifty cents on medicine at CVS pharmacy",
        "starbucks coffee subscription twelve dollars discretionary today",
        "spent fourteen dollars on dinner at restaurant notes: ramen night"
      ];
      const randomSelected = mockPhrases[Math.floor(Math.random() * mockPhrases.length)];
      setSpeechError("Browser Speech API restricted. Processing a simulated voice command:");
      setSpeechText(`"${randomSelected}"`);
      processRecognizedText(randomSelected);
      return;
    }

    try {
      const recognizer = new SpeechLib();
      recognizer.continuous = false;
      recognizer.interimResults = false;
      recognizer.lang = 'en-US';

      recognizer.onstart = () => {
        setIsListening(true);
      };

      recognizer.onerror = (evt: any) => {
        console.error("Speech api hardware event error:", evt.error);
        setSpeechError(`Microphone trigger issue: ${evt.error}. Try manually or retry.`);
        setIsListening(false);
      };

      recognizer.onend = () => {
        setIsListening(false);
      };

      recognizer.onresult = async (evt: any) => {
        const resultText = evt.results[0][0].transcript;
        setSpeechText(`"${resultText}"`);
        await processRecognizedText(resultText);
      };

      recognizer.start();
    } catch (err: any) {
      console.error(err);
      setSpeechError("Could not initialize speech hardware capture.");
      setIsListening(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      alert("Please enter a valid expense amount greater than 0");
      return;
    }

    const finalCategory = category === 'Custom' ? customCategory.trim() : category;
    if (!finalCategory) {
      alert("Please specify a category");
      return;
    }

    setIsSubmitting(true);
    setIsClassifying(true);

    try {
      // Query server classify api to see if Gemini or helper wants to classify/validate it
      const response = await fetch('/api/classify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: finalCategory,
          amount: numAmount,
          notes: notes.trim(),
        }),
      });

      let classifiedType: ExpenseType = type;
      if (response.ok) {
        const data = await response.json();
        if (data.type === 'Fixed' || data.type === 'Discretionary') {
          classifiedType = data.type;
        }
      }

      await onAddRecord({
        date,
        amount: numAmount,
        category: finalCategory,
        notes: notes.trim(),
        type: classifiedType,
      });

      // Reset record logging inputs safely
      setAmount('');
      setNotes('');
      if (category === 'Custom') {
        setCustomCategory('');
        setCategory(DEFAULT_CATEGORIES[1]); // Default to groceries
      }
    } catch (err) {
      console.error("Submission or classification route error:", err);
      // Fallback cleanly
      await onAddRecord({
        date,
        amount: numAmount,
        category: finalCategory,
        notes: notes.trim(),
        type,
      });
      setAmount('');
      setNotes('');
    } finally {
      setIsClassifying(false);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)]">
      <div className="flex items-start justify-between">
        <div className="mb-4">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">New Transaction</h2>
          <p className="text-xs text-slate-400 mt-1">Add items to automate Fixed or Discretionary classification.</p>
        </div>

        {/* Beautiful Pulsing Voice Record Button */}
        <button
          type="button"
          onClick={handleStartListening}
          disabled={isListening || isProcessingSpeech}
          className={`shrink-0 p-2.5 rounded-full transition-all flex items-center justify-center cursor-pointer ${
            isListening 
              ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-200' 
              : isProcessingSpeech
                ? 'bg-slate-100 text-slate-400 rotate-180 duration-1000'
                : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
          title="Voice entry recognition: tap to speak transaction details!"
        >
          {isListening ? (
            <Mic className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Speech Dictation Interaction Banner */}
      {(isListening || isProcessingSpeech || speechText || speechError || speechSuccessHint) && (
        <div className="mb-4 p-3.5 rounded-xl border bg-slate-50 text-xs text-slate-600 space-y-2 relative transition-all animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="font-bold uppercase tracking-wider font-mono text-[9px] text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-amber-500" /> Speech Recognition Console
            </span>
            {isListening && (
              <span className="flex items-center gap-1.5 text-rose-500 font-bold font-mono text-[9px]">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                ACTIVE LISTENING
              </span>
            )}
            {isProcessingSpeech && (
              <span className="text-slate-500 font-bold font-mono text-[9px] animate-pulse">
                PARSING DETAILS...
              </span>
            )}
          </div>

          {/* Guide Helper message */}
          {isListening && (
            <p className="font-medium text-slate-700">
              Speak naturally: "Spent twelve fifty on subway ticket coffee today" or "apartment rent nine hundred dollars on June first".
            </p>
          )}

          {speechText && (
            <div className="text-slate-600 italic bg-white p-2 rounded border border-slate-100 font-mono text-[11px]">
              Captured: {speechText}
            </div>
          )}

          {speechError && (
            <p className="text-red-500 flex items-center gap-1 text-[11px]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {speechError}
            </p>
          )}

          {speechSuccessHint && (
            <p className="text-emerald-600 font-medium flex items-center gap-1">
              <Check className="h-3.5 w-3.5" /> Parsed successfully! Check fields below to verify and click 'Add Entry' to save.
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5" htmlFor="date">
            Date
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-3 text-slate-400">
              <Calendar className="h-4 w-4" />
            </span>
            <input
              id="date"
              type="date"
              required
              className="w-full text-sm pl-10 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-lg focus:border-slate-500 focus:outline-none transition-all text-slate-800"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        {/* Amount & Category Combined Block */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5" htmlFor="amount">
              Amount ($)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-500 font-mono font-medium text-sm">$</span>
              <input
                id="amount"
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                className="w-full text-sm font-bold pl-7 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-lg focus:border-slate-500 focus:outline-none transition-all text-slate-800"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5" htmlFor="category">
              Category
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-slate-400">
                <Tag className="h-4 w-4" />
              </span>
              <select
                id="category"
                className="w-full text-sm pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:border-slate-500 focus:outline-none transition-all text-slate-800 appearance-none cursor-pointer"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {DEFAULT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="Custom">+ Custom Category...</option>
              </select>
            </div>
          </div>
        </div>

        {/* Custom category details if selected */}
        {category === 'Custom' && (
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5" htmlFor="customCategory">
              Custom Category Name
            </label>
            <input
              id="customCategory"
              type="text"
              required
              placeholder="e.g. Electric Bicycle Rental, Haircut"
              className="w-full text-sm px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg focus:border-slate-500 focus:outline-none transition-all text-slate-800"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
            />
          </div>
        )}

        {/* Notes (Optional) */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5" htmlFor="notes">
            Notes (Optional)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-3 text-slate-400">
              <FileText className="h-4 w-4" />
            </span>
            <input
              id="notes"
              type="text"
              placeholder="e.g. at Safeway, split with partner"
              className="w-full text-sm pl-10 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-lg focus:border-slate-500 focus:outline-none transition-all text-slate-800"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Estimated Classification banner with instant override capability */}
        <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 flex items-center justify-between text-xs">
          <div className="space-y-0.5">
            <span className="text-[10px] font-mono uppercase text-slate-400">Classification</span>
            <p className="text-slate-600">
              Assigned as:{' '}
              <span className={`font-bold uppercase tracking-wider text-[11px] ${type === 'Fixed' ? 'text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded' : 'text-amber-800 bg-amber-50 px-1.5 py-0.5 border border-amber-200/55 rounded'}`}>
                {type}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setType(type === 'Fixed' ? 'Discretionary' : 'Fixed')}
            className="text-[10px] font-bold text-slate-500 hover:text-slate-800 border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 rounded transition-all cursor-pointer"
          >
            OVERRIDE
          </button>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full text-sm font-semibold tracking-tight text-white bg-slate-800 hover:bg-slate-900 py-3 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
        >
          {isClassifying ? (
            <span className="animate-pulse">Checking Classification...</span>
          ) : (
            'Add Entry'
          )}
        </button>
      </form>
    </div>
  );
};
