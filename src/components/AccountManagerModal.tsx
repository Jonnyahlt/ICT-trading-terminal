import React, { useState } from 'react';
import { TradingAccount } from '../types';
import { Wallet, Plus, Trash2, RefreshCw, AlertTriangle, Check, X, Edit3, DollarSign, Flame, Target, Shield } from 'lucide-react';

interface AccountManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: TradingAccount[];
  activeAccountId: string;
  onSelectAccount: (id: string) => void;
  onAddAccount: (acc: TradingAccount) => void;
  onUpdateAccount: (acc: TradingAccount) => void;
  onDeleteAccount: (id: string) => void;
  onResetAccount: (id: string) => void;
  onMarkBustAccount: (id: string) => void;
}

export const AccountManagerModal: React.FC<AccountManagerModalProps> = ({
  isOpen,
  onClose,
  accounts,
  activeAccountId,
  onSelectAccount,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onResetAccount,
  onMarkBustAccount,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Payout modal state
  const [payoutAccId, setPayoutAccId] = useState<string | null>(null);
  const [payoutAmount, setPayoutAmount] = useState<number>(1000);
  const [payoutNotes, setPayoutNotes] = useState('');
  const [payoutDate, setPayoutDate] = useState(new Date().toISOString().slice(0, 10));

  // New account form state
  const [name, setName] = useState('');
  const [balance, setBalance] = useState<number>(50000);
  const [initialBalance, setInitialBalance] = useState<number>(50000);
  const [accountType, setAccountType] = useState<string>('Paid Account / Funded');
  const [drawdownType, setDrawdownType] = useState<string>('Trailing Drawdown');
  const [maxDrawdownAmount, setMaxDrawdownAmount] = useState<number>(2000);
  const [profitTarget, setProfitTarget] = useState<number>(53000);
  const [currency, setCurrency] = useState('$');
  const [notes, setNotes] = useState('');

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editBalance, setEditBalance] = useState<number>(0);
  const [editInitialBalance, setEditInitialBalance] = useState<number>(0);
  const [editAccountType, setEditAccountType] = useState('');
  const [editDrawdownType, setEditDrawdownType] = useState('');
  const [editMaxDrawdownAmount, setEditMaxDrawdownAmount] = useState<number>(2000);
  const [editProfitTarget, setEditProfitTarget] = useState<number>(0);
  const [editCurrency, setEditCurrency] = useState('$');
  const [editNotes, setEditNotes] = useState('');

  if (!isOpen) return null;

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const initBal = Number(initialBalance) || Number(balance) || 50000;
    const maxDD = Number(maxDrawdownAmount) || 2000;

    const newAcc: TradingAccount = {
      id: `acc_${Date.now()}`,
      name: name.trim(),
      balance: Number(balance) || initBal,
      initialBalance: initBal,
      accountType,
      drawdownType,
      maxDrawdownAmount: maxDD,
      drawdownFloor: Math.max(0, initBal - maxDD),
      payouts: [],
      totalPayouts: 0,
      profitTarget: profitTarget ? Number(profitTarget) : undefined,
      currency,
      isBust: false,
      createdAt: new Date().toISOString().slice(0, 10),
      notes,
    };

    onAddAccount(newAcc);
    setName('');
    setBalance(50000);
    setInitialBalance(50000);
    setNotes('');
    setIsAdding(false);
  };

  const handleStartEdit = (acc: TradingAccount) => {
    setEditingId(acc.id);
    setEditName(acc.name);
    setEditBalance(acc.balance);
    setEditInitialBalance(acc.initialBalance);
    setEditAccountType(acc.accountType || 'Paid Account / Funded');
    setEditDrawdownType(acc.drawdownType || 'Trailing Drawdown');
    setEditMaxDrawdownAmount(acc.maxDrawdownAmount || 2000);
    setEditProfitTarget(acc.profitTarget || acc.initialBalance * 1.06);
    setEditCurrency(acc.currency || '$');
    setEditNotes(acc.notes || '');
  };

  const handleSaveFullEdit = (acc: TradingAccount) => {
    const initBal = Number(editInitialBalance) || acc.initialBalance;
    const maxDD = Number(editMaxDrawdownAmount) || acc.maxDrawdownAmount || 2000;

    onUpdateAccount({
      ...acc,
      name: editName.trim() || acc.name,
      balance: Number(editBalance) || 0,
      initialBalance: initBal,
      accountType: editAccountType,
      drawdownType: editDrawdownType,
      maxDrawdownAmount: maxDD,
      drawdownFloor: Math.max(0, initBal - maxDD),
      profitTarget: editProfitTarget ? Number(editProfitTarget) : undefined,
      currency: editCurrency,
      notes: editNotes,
    });
    setEditingId(null);
  };

  const handleProcessPayout = (acc: TradingAccount) => {
    if (!payoutAmount || payoutAmount <= 0) return;
    if (payoutAmount > acc.balance) {
      alert('Payout-beloppet kan inte vara större än kontots nuvarande saldo!');
      return;
    }

    const newPayoutItem = {
      id: `payout_${Date.now()}`,
      amount: Number(payoutAmount),
      date: payoutDate,
      notes: payoutNotes || 'Prop-firm Payout Withdrawal',
    };

    const updatedPayouts = [...(acc.payouts || []), newPayoutItem];
    const newTotalPayouts = updatedPayouts.reduce((sum, p) => sum + p.amount, 0);
    const newBalance = acc.balance - Number(payoutAmount);

    onUpdateAccount({
      ...acc,
      balance: newBalance,
      payouts: updatedPayouts,
      totalPayouts: newTotalPayouts,
    });

    setPayoutAccId(null);
    setPayoutAmount(1000);
    setPayoutNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative space-y-5 my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-2xl shadow-inner">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Hantera Tradingkonton & Prop-Firm Status
            </h2>
            <p className="text-xs text-slate-400">
              Växla mellan dina konton, updatera nuvarande saldo, startkapital, vinstmål eller synka pågående Topstep/Apex konton.
            </p>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-slate-300">Dina Sparade Konton ({accounts.length})</span>
          {!isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition flex items-center space-x-1"
            >
              <Plus className="w-4 h-4" />
              <span>Addera Nytt Konto</span>
            </button>
          )}
        </div>

        {/* Add Account Form */}
        {isAdding && (
          <form onSubmit={handleCreateAccount} className="bg-slate-800/80 border border-emerald-500/40 p-4 rounded-2xl space-y-3 text-xs animate-fade-in">
            <div className="font-bold text-emerald-400 border-b border-slate-700 pb-2 flex items-center justify-between">
              <span>Nytt Tradingkonto</span>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Kontonamn</label>
                <input
                  type="text"
                  placeholder="t.ex. Topstep $50k Funded #1"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Kontotyp / Kategori</label>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none font-semibold"
                >
                  <option value="Paid Account / Funded">Paid Account / Funded (Express/PA)</option>
                  <option value="Eval / Challenge">Eval / Challenge (Combine/FTMO)</option>
                  <option value="Live (Prop Firm)">Live (Prop Firm Live)</option>
                  <option value="Personal Account">Personal Account (Broker Live)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Startkapital ($)</label>
                <input
                  type="number"
                  placeholder="50000"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(parseFloat(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Nuvarande Saldo ($)</label>
                <input
                  type="number"
                  placeholder="52450"
                  value={balance}
                  onChange={(e) => setBalance(parseFloat(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none font-mono font-bold text-emerald-400"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Drawdown-typ</label>
                <select
                  value={drawdownType}
                  onChange={(e) => setDrawdownType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Trailing Drawdown">Trailing Drawdown (Topstep/Apex)</option>
                  <option value="EOD Drawdown">EOD Drawdown (End of Day)</option>
                  <option value="Static Drawdown">Static Drawdown (Fast limit)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Max Drawdown Limit ($)</label>
                <input
                  type="number"
                  placeholder="2000"
                  value={maxDrawdownAmount}
                  onChange={(e) => setMaxDrawdownAmount(parseFloat(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none font-mono text-amber-300"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Vinstmål / Profit Target ($)</label>
                <input
                  type="number"
                  placeholder="53000"
                  value={profitTarget}
                  onChange={(e) => setProfitTarget(parseFloat(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none font-mono text-cyan-300"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Valuta</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="$">USD ($)</option>
                  <option value="SEK">SEK (kr)</option>
                  <option value="€">EUR (€)</option>
                  <option value="£">GBP (£)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Anteckningar / Drawdown-regler</label>
              <input
                type="text"
                placeholder="t.ex. Max trailing drawdown $2,000, 5 delvis vinster tagna"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2.5 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 bg-slate-700 text-slate-300 font-bold rounded-xl"
              >
                Avbryt
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl"
              >
                Spara Nytt Konto
              </button>
            </div>
          </form>
        )}

        {/* Accounts List */}
        <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
          {accounts.map((acc) => {
            const isActive = acc.id === activeAccountId;
            const isEditing = editingId === acc.id;
            const pnl = acc.balance - acc.initialBalance;

            return (
              <div
                key={acc.id}
                className={`p-4 rounded-2xl border transition relative space-y-3 ${
                  acc.isBust
                    ? 'bg-red-950/30 border-red-800/80'
                    : isActive
                    ? 'bg-slate-800/90 border-emerald-500/80 shadow-lg shadow-emerald-500/10'
                    : 'bg-slate-800/40 border-slate-700/80 hover:border-slate-600'
                }`}
              >
                {isEditing ? (
                  /* Full Edit Form */
                  <div className="bg-slate-900/90 p-4 rounded-xl border border-cyan-500/50 space-y-3 text-xs animate-fade-in">
                    <div className="font-bold text-cyan-400 border-b border-slate-800 pb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Edit3 className="w-4 h-4 text-cyan-400" /> Redigera Konto & Status: {acc.name}
                      </span>
                      <button onClick={() => setEditingId(null)} className="text-slate-400 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Kontonamn</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Kontotyp / Kategori</label>
                        <select
                          value={editAccountType}
                          onChange={(e) => setEditAccountType(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none font-semibold"
                        >
                          <option value="Paid Account / Funded">Paid Account / Funded (Express/PA)</option>
                          <option value="Eval / Challenge">Eval / Challenge (Combine/FTMO)</option>
                          <option value="Live (Prop Firm)">Live (Prop Firm Live)</option>
                          <option value="Personal Account">Personal Account (Broker Live)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Drawdown-typ</label>
                        <select
                          value={editDrawdownType}
                          onChange={(e) => setEditDrawdownType(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none"
                        >
                          <option value="Trailing Drawdown">Trailing Drawdown (Topstep/Apex)</option>
                          <option value="EOD Drawdown">EOD Drawdown (End of Day)</option>
                          <option value="Static Drawdown">Static Drawdown (Fast limit)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Max Drawdown Limit ($)</label>
                        <input
                          type="number"
                          value={editMaxDrawdownAmount}
                          onChange={(e) => setEditMaxDrawdownAmount(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-800 border border-slate-700 text-amber-300 rounded-xl p-2 focus:border-cyan-500 focus:outline-none font-mono font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Nuvarande Saldo ({acc.currency})</label>
                        <input
                          type="number"
                          value={editBalance}
                          onChange={(e) => setEditBalance(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none font-mono font-bold text-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Startkapital ({acc.currency})</label>
                        <input
                          type="number"
                          value={editInitialBalance}
                          onChange={(e) => setEditInitialBalance(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Målsaldo / Profit Target ({acc.currency})</label>
                        <input
                          type="number"
                          value={editProfitTarget}
                          onChange={(e) => setEditProfitTarget(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none font-mono text-cyan-400"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1 font-semibold">Valuta</label>
                        <select
                          value={editCurrency}
                          onChange={(e) => setEditCurrency(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none"
                        >
                          <option value="$">USD ($)</option>
                          <option value="SEK">SEK (kr)</option>
                          <option value="€">EUR (€)</option>
                          <option value="£">GBP (£)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1 font-semibold">Anteckningar & Regler</label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 bg-slate-800 text-slate-300 font-bold rounded-xl"
                      >
                        Avbryt
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveFullEdit(acc)}
                        className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl flex items-center gap-1"
                      >
                        <Check className="w-4 h-4" /> Spara Ändringar
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Standard Display Mode */
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => onSelectAccount(acc.id)}
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition ${
                            isActive
                              ? 'border-emerald-400 bg-emerald-500 text-slate-950 font-bold'
                              : 'border-slate-600 hover:border-slate-400'
                          }`}
                        >
                          {isActive && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>

                        <div>
                          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                            <span className="font-bold text-white text-sm">{acc.name}</span>
                            {acc.accountType && (
                              <span className="px-2 py-0.5 bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-semibold rounded-md">
                                {acc.accountType}
                              </span>
                            )}
                            {isActive && (
                              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold rounded-full">
                                Aktivt Konto
                              </span>
                            )}
                            {acc.isBust && (
                              <span className="px-2 py-0.5 bg-red-600/30 text-red-400 border border-red-500/60 text-[10px] font-black rounded-full flex items-center gap-1 animate-pulse">
                                <Flame className="w-3 h-3" /> BUST
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Startkapital: {acc.currency}{acc.initialBalance.toLocaleString()}
                            {acc.profitTarget ? ` | Profit Target: ${acc.currency}${acc.profitTarget.toLocaleString()}` : ''}
                          </div>
                        </div>
                      </div>

                      {/* Balance Display */}
                      <div className="text-right self-end sm:self-auto">
                        <div className="text-base font-black text-white font-mono">
                          {acc.currency}{acc.balance.toLocaleString()}
                        </div>
                        <div
                          className={`text-[10px] font-bold ${
                            pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {pnl >= 0 ? `+${acc.currency}${pnl.toLocaleString()}` : `-${acc.currency}${Math.abs(pnl).toLocaleString()}`}
                        </div>
                      </div>
                    </div>

                    {/* Drawdown & Payout Info Panel */}
                    <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-400 block font-medium">Drawdown Type</span>
                        <span className="text-slate-200 font-bold">{acc.drawdownType || 'Trailing Drawdown'}</span>
                      </div>

                      <div>
                        <span className="text-slate-400 block font-medium">Drawdown Floor / Limit</span>
                        <span className="text-amber-400 font-bold font-mono">
                          {acc.currency}{((acc.drawdownFloor ?? (acc.initialBalance - (acc.maxDrawdownAmount || 2000)))).toLocaleString()}
                        </span>
                      </div>

                      <div className="col-span-2 sm:col-span-1">
                        <span className="text-slate-400 block font-medium">Drawdown Cushion Left</span>
                        <span className={`font-bold font-mono ${
                          (acc.balance - (acc.drawdownFloor ?? (acc.initialBalance - (acc.maxDrawdownAmount || 2000)))) > 1000
                            ? 'text-emerald-400'
                            : (acc.balance - (acc.drawdownFloor ?? (acc.initialBalance - (acc.maxDrawdownAmount || 2000)))) > 0
                            ? 'text-amber-400'
                            : 'text-red-400'
                        }`}>
                          {acc.currency}{(acc.balance - (acc.drawdownFloor ?? (acc.initialBalance - (acc.maxDrawdownAmount || 2000)))).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Total Payouts Banner if any payouts recorded */}
                    {(acc.totalPayouts || 0) > 0 && (
                      <div className="bg-emerald-950/40 border border-emerald-500/40 p-2.5 rounded-xl flex items-center justify-between text-[11px]">
                        <span className="text-emerald-300 font-bold flex items-center gap-1.5">
                          💰 Totalt Uttaget / Payouts Tagna:
                        </span>
                        <span className="text-emerald-400 font-black font-mono text-xs">
                          +{acc.currency}{(acc.totalPayouts || 0).toLocaleString()}
                        </span>
                      </div>
                    )}

                    {/* Inline Payout Form */}
                    {payoutAccId === acc.id && (
                      <div className="bg-slate-950 border border-emerald-500/60 p-3.5 rounded-2xl space-y-3 text-xs animate-fade-in">
                        <div className="font-bold text-emerald-400 flex items-center justify-between border-b border-slate-800 pb-2">
                          <span>💰 Registrera Ny Payout / Uttag ({acc.name})</span>
                          <button onClick={() => setPayoutAccId(null)} className="text-slate-400 hover:text-white">
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="block text-slate-300 mb-1 font-semibold">Uttagsbelopp ({acc.currency})</label>
                            <input
                              type="number"
                              value={payoutAmount}
                              onChange={(e) => setPayoutAmount(parseFloat(e.target.value) || 0)}
                              className="w-full bg-slate-900 border border-slate-700 text-emerald-400 font-mono font-bold rounded-xl p-2 focus:border-emerald-500 focus:outline-none"
                              placeholder="1000"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-300 mb-1 font-semibold">Datum</label>
                            <input
                              type="date"
                              value={payoutDate}
                              onChange={(e) => setPayoutDate(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 text-white font-mono rounded-xl p-2 focus:border-emerald-500 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-300 mb-1 font-semibold">Notis / Beskrivning</label>
                            <input
                              type="text"
                              value={payoutNotes}
                              onChange={(e) => setPayoutNotes(e.target.value)}
                              placeholder="Topstep payout #1"
                              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl p-2 focus:border-emerald-500 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setPayoutAccId(null)}
                            className="px-3 py-1 bg-slate-800 text-slate-300 font-bold rounded-xl"
                          >
                            Avbryt
                          </button>
                          <button
                            type="button"
                            onClick={() => handleProcessPayout(acc)}
                            className="px-4 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center gap-1"
                          >
                            <Check className="w-4 h-4" /> Registrera Payout & Dra från saldo
                          </button>
                        </div>
                      </div>
                    )}

                    {acc.notes && <p className="text-[11px] text-slate-400 italic bg-slate-900/40 p-2 rounded-xl">{acc.notes}</p>}

                    {/* Actions Row */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-700/60 text-[11px]">
                      <button
                        onClick={() => onSelectAccount(acc.id)}
                        className={`px-3 py-1 rounded-lg font-bold transition ${
                          isActive
                            ? 'bg-emerald-600/20 text-emerald-300'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }`}
                      >
                        {isActive ? 'Valt Konto' : 'Välj detta konto'}
                      </button>

                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                        {/* Take a Payout button */}
                        <button
                          onClick={() => {
                            setPayoutAccId(acc.id);
                            setPayoutAmount(1000);
                          }}
                          title="Registrera uttag / Payout från detta konto"
                          className="px-2.5 py-1 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/80 rounded-lg flex items-center space-x-1 transition font-bold"
                        >
                          <span>💰 Ta Payout</span>
                        </button>

                        {/* Edit Account */}
                        <button
                          onClick={() => handleStartEdit(acc)}
                          title="Redigera alla kontodetaljer"
                          className="px-2.5 py-1 bg-slate-700/80 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center space-x-1 transition"
                        >
                          <Edit3 className="w-3 h-3 text-cyan-400" />
                          <span>Redigera</span>
                        </button>

                        {/* Reset Account */}
                        <button
                          onClick={() => {
                            if (confirm(`Vill du återställa saldot för "${acc.name}" till startkapitalet ${acc.currency}${acc.initialBalance.toLocaleString()}?`)) {
                              onResetAccount(acc.id);
                            }
                          }}
                          title="Återställ saldo till startkapital"
                          className="px-2.5 py-1 bg-slate-700/80 hover:bg-slate-700 text-amber-300 rounded-lg flex items-center space-x-1 transition"
                        >
                          <RefreshCw className="w-3 h-3 text-amber-400" />
                          <span>Återställ</span>
                        </button>

                        {/* Mark as Bust */}
                        {!acc.isBust ? (
                          <button
                            onClick={() => {
                              if (confirm(`Göra kontot "${acc.name}" till BUST (Spräckt konto)?`)) {
                                onMarkBustAccount(acc.id);
                              }
                            }}
                            title="Markera som spräckt (BUST)"
                            className="px-2.5 py-1 bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800 rounded-lg flex items-center space-x-1 transition font-bold"
                          >
                            <Flame className="w-3 h-3 text-red-400" />
                            <span>Konto Bust</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              onUpdateAccount({ ...acc, isBust: false });
                            }}
                            className="px-2.5 py-1 bg-emerald-950/60 text-emerald-300 border border-emerald-800 rounded-lg flex items-center space-x-1"
                          >
                            <span>Återaktivera</span>
                          </button>
                        )}

                        {/* Delete Account */}
                        {accounts.length > 1 && (
                          <button
                            onClick={() => {
                              if (confirm(`Vill du radera kontot "${acc.name}" helt?`)) {
                                onDeleteAccount(acc.id);
                              }
                            }}
                            title="Radera konto"
                            className="p-1 text-slate-500 hover:text-red-400 hover:bg-slate-700 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition"
          >
            Stäng
          </button>
        </div>
      </div>
    </div>
  );
};
