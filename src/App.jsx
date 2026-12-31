import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  RotateCcw,
  Skull,
  History,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  GitBranch,
  ShieldAlert,
  ArrowRightLeft,
  ArrowRight,
  Landmark,
  Coins
} from 'lucide-react';

// ============================================================
// CONSTANTS & CONFIG
// ============================================================
const BANK_ID = 'bank';
const DEBT_LIMIT = 600;

const PLAYER_COLORS = {
  bank: { bg: '#FFF8DC', text: '#1a1a1a', accent: '#DAA520', emoji: '🏛️', label: 'The Bank' },
  p1:   { bg: '#E74C3C', text: '#fff',    accent: '#C0392B', emoji: '🔴', label: 'P1' },
  p2:   { bg: '#3498DB', text: '#fff',    accent: '#2980B9', emoji: '🔵', label: 'P2' },
  p3:   { bg: '#F1C40F', text: '#1a1a1a', accent: '#D4AC0D', emoji: '🟡', label: 'P3' },
  p4:   { bg: '#2ECC71', text: '#fff',    accent: '#27AE60', emoji: '🟢', label: 'P4' },
  p5:   { bg: '#9B59B6', text: '#fff',    accent: '#8E44AD', emoji: '🟣', label: 'P5' },
  p6:   { bg: '#E67E22', text: '#fff',    accent: '#D35400', emoji: '🟠', label: 'P6' },
};

const DEFAULT_PLAYERS = [
  { id: 'p1', name: 'Player 1', isBankrupt: false },
  { id: 'p2', name: 'Player 2', isBankrupt: false },
  { id: 'p3', name: 'Player 3', isBankrupt: false },
  { id: 'p4', name: 'Player 4', isBankrupt: false },
  { id: 'p5', name: 'Player 5', isBankrupt: false },
  { id: 'p6', name: 'Player 6', isBankrupt: false },
];

const STORAGE_KEY = 'monopoly_loan_tracker_v4';

// ============================================================
// COMPONENT: TREE VISUALIZATION (LEFT COLUMN)
// Parent = Debtor (Who owes money)
// Children = Specific Creditors owed
// Displays "$X Total Owed" without negative sign
// ============================================================
function DebtTree({ entities, loans, getEntityName, onSettleLoan }) {
  const [collapsed, setCollapsed] = useState({});

  const toggleCollapse = (id) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Group debts by Debtor (Who OWES money)
  // Only entities with active debts appear
  const debtorGroups = useMemo(() => {
    const groups = [];
    entities.forEach((entity) => {
      const debts = loans.filter((l) => l.debtorId === entity.id);
      if (debts.length > 0) {
        const totalOwed = debts.reduce((sum, l) => sum + l.amount, 0);
        groups.push({
          entity,
          debts,
          totalOwed,
        });
      }
    });

    // Sort by largest total debt first
    return groups.sort((a, b) => b.totalOwed - a.totalOwed);
  }, [entities, loans]);

  return (
    <div className="neo-card bg-[#0C2E1A] p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b-2 border-black/40">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#FFD700] border-2 border-black flex items-center justify-center text-black shadow-[2px_2px_0px_#000]">
            <GitBranch className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-sm uppercase tracking-wider text-white">
              Debt Tree
            </h2>
            <p className="text-[10px] text-[#FFD700] font-bold">
              Who Owes Whom
            </p>
          </div>
        </div>
        <span className="text-[10px] font-black font-mono-num px-2 py-0.5 rounded-full bg-black/50 text-[#FFD700] border border-white/20">
          {debtorGroups.length} Debtor{debtorGroups.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Tree Content */}
      {debtorGroups.length === 0 ? (
        <div className="p-6 text-center rounded-xl bg-black/20 border-2 border-dashed border-[#2ECC71]/40 my-2">
          <div className="text-3xl mb-2">🌳</div>
          <h3 className="font-display text-xs uppercase text-[#2ECC71]">
            All Debts Clear!
          </h3>
          <p className="text-[11px] text-white/50 mt-1 max-w-[200px] mx-auto">
            No active debt obligations. Entities only appear here when they owe money.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {debtorGroups.map(({ entity, debts, totalOwed }) => {
            const isCollapsed = !!collapsed[entity.id];
            const debtorColor = PLAYER_COLORS[entity.id];
            const debtorName = entity.id === BANK_ID ? 'The Bank' : getEntityName(entity.id);

            return (
              <div
                key={entity.id}
                className="rounded-xl border-2 border-black bg-black/40 shadow-[3px_3px_0px_#000] overflow-hidden"
              >
                {/* Parent Node: The Debtor (Who owes) */}
                <div
                  onClick={() => toggleCollapse(entity.id)}
                  className="p-2.5 flex items-center justify-between cursor-pointer bg-[#1A1A1A] hover:bg-[#252525] transition-colors border-b-2 border-black"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-white/60 text-xs">
                      {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                    <span
                      className="w-5 h-5 rounded-md border border-black flex items-center justify-center text-xs flex-shrink-0"
                      style={{ backgroundColor: debtorColor?.bg }}
                    >
                      {debtorColor?.emoji}
                    </span>
                    <div className="truncate">
                      <span className="font-display text-xs uppercase text-white truncate block">
                        {debtorName}
                      </span>
                      <span className="text-[10px] text-white/50">
                        owes {debts.length} {debts.length === 1 ? 'creditor' : 'creditors'}
                      </span>
                    </div>
                  </div>

                  {/* Red badge without negative sign: "$X Total Owed" */}
                  <div className="text-right flex-shrink-0">
                    <span className="font-mono-num font-black text-[11px] text-[#FF8A80] bg-[#E74C3C]/25 border border-[#E74C3C]/50 px-2 py-0.5 rounded-md shadow-[1px_1px_0px_#000]">
                      ${totalOwed.toLocaleString()} Total Owed
                    </span>
                  </div>
                </div>

                {/* Child Nodes: Creditors owed */}
                {!isCollapsed && (
                  <div className="p-2.5 bg-black/20 flex flex-col gap-2">
                    {debts.map((loan, idx) => {
                      const isLast = idx === debts.length - 1;
                      const creditorColor = PLAYER_COLORS[loan.creditorId];
                      const creditorName = loan.creditorId === BANK_ID ? 'The Bank' : getEntityName(loan.creditorId);

                      return (
                        <div
                          key={loan.id}
                          className="flex items-center justify-between gap-2 text-xs pl-2 relative"
                        >
                          {/* Tree branch connector */}
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="text-[#FFD700] font-mono select-none font-bold">
                              {isLast ? '└─' : '├─'}
                            </span>
                            <span
                              className="w-4 h-4 rounded border border-black flex items-center justify-center text-[10px] flex-shrink-0"
                              style={{ backgroundColor: creditorColor?.bg }}
                            >
                              {creditorColor?.emoji}
                            </span>
                            <span className="text-white/80 font-medium truncate text-[11px]">
                              owes <strong className="text-white">{creditorName}</strong>:
                            </span>
                          </div>

                          {/* Debt Amount Badge & Settle Action */}
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span className="font-mono-num font-black text-[#FFD700] text-xs bg-black/60 px-1.5 py-0.5 rounded border border-white/10">
                              ${loan.amount.toLocaleString()}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSettleLoan(loan.id);
                              }}
                              className="text-[9px] font-black uppercase px-2 py-1 bg-[#2ECC71] hover:bg-[#27AE60] text-black border border-black rounded shadow-[1px_1px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                              title="Pay towards or settle this debt"
                            >
                              Pay / Settle
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================
// COMPONENT: DEBT WATCHLIST & 600 LIMIT TRACKER (RIGHT COLUMN)
// Debt is strictly the sum of loans where player is DEBTOR (owes).
// ============================================================
function DebtWatchlist({ players, loans, onDeclareBankruptcy }) {
  // Stats for the 6 human players
  const playerStats = useMemo(() => {
    return players.map((player) => {
      // Total debt player owes to others (Takes hit to their $600 limit)
      const totalDebt = loans
        .filter((l) => l.debtorId === player.id)
        .reduce((sum, l) => sum + l.amount, 0);

      // Money owed to this player by others (Creditor receivables - NOT debt!)
      const totalReceivable = loans
        .filter((l) => l.creditorId === player.id)
        .reduce((sum, l) => sum + l.amount, 0);

      const isOverLimit = totalDebt > DEBT_LIMIT;
      const isNearLimit = totalDebt >= DEBT_LIMIT * 0.7 && !isOverLimit;
      const percent = Math.min(100, (totalDebt / DEBT_LIMIT) * 100);

      return {
        player,
        totalDebt,
        totalReceivable,
        isOverLimit,
        isNearLimit,
        percent,
      };
    });
  }, [players, loans]);

  // The Bank stats
  const bankStats = useMemo(() => {
    const bankOwedToIt = loans
      .filter((l) => l.creditorId === BANK_ID)
      .reduce((sum, l) => sum + l.amount, 0);

    const bankOwesOthers = loans
      .filter((l) => l.debtorId === BANK_ID)
      .reduce((sum, l) => sum + l.amount, 0);

    return { bankOwedToIt, bankOwesOthers };
  }, [loans]);

  const overLimitCount = playerStats.filter((p) => p.isOverLimit && !p.player.isBankrupt).length;

  return (
    <div className="neo-card bg-[#0C2E1A] p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b-2 border-black/40">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#E74C3C] border-2 border-black flex items-center justify-center text-white shadow-[2px_2px_0px_#000]">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-sm uppercase tracking-wider text-white">
              Debt Watchlist
            </h2>
            <p className="text-[10px] text-[#FFD700] font-bold">
              Player Soft Limit: ${DEBT_LIMIT}
            </p>
          </div>
        </div>

        {overLimitCount > 0 ? (
          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#E74C3C] text-white border border-black animate-pulse">
            🚨 {overLimitCount} Over Limit
          </span>
        ) : (
          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#2ECC71]/20 text-[#2ECC71] border border-[#2ECC71]/40">
            All Solvent
          </span>
        )}
      </div>

      {/* THE BANK SPECIAL CARD (Infinite Reserves, Immortal, NO limit) */}
      <div className="p-2.5 rounded-xl border-2 border-[#DAA520] bg-[#1A1A1A] shadow-[2px_2px_0px_#000]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#FFF8DC] text-black border border-black flex items-center justify-center text-xs">
              🏛️
            </span>
            <div>
              <span className="font-display text-xs uppercase text-[#FFF8DC] block leading-none">
                The Bank
              </span>
              <span className="text-[9px] text-[#FFD700] font-bold">
                Infinite Reserves · Never Mortgages
              </span>
            </div>
          </div>
          <span className="text-[9px] font-black bg-[#FFD700]/20 text-[#FFD700] px-2 py-0.5 rounded border border-[#FFD700]/40 uppercase">
            Immortal
          </span>
        </div>

        <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-white/60">
          <span>Owed to Bank: <strong className="text-white">${bankStats.bankOwedToIt.toLocaleString()}</strong></span>
          {bankStats.bankOwesOthers > 0 && (
            <span className="text-[#FFD700]">Bank Owes Players: ${bankStats.bankOwesOthers.toLocaleString()}</span>
          )}
        </div>
      </div>

      {/* Notice about 600 soft limit */}
      <div className="bg-black/30 border border-white/10 rounded-lg p-2 text-[10px] text-white/70 leading-snug">
        ⚠️ Players with total debt exceeding <strong className="text-[#FFD700]">${DEBT_LIMIT}</strong> must mortgage properties. Being owed money does NOT increase debt!
      </div>

      {/* Player Cards List */}
      <div className="flex flex-col gap-2.5">
        {playerStats.map(({ player, totalDebt, totalReceivable, isOverLimit, isNearLimit, percent }) => {
          const color = PLAYER_COLORS[player.id];

          if (player.isBankrupt) {
            return (
              <div
                key={player.id}
                className="p-2.5 rounded-xl border-2 border-[#444] bg-[#1A1A1A] opacity-50 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded bg-[#333] border border-black flex items-center justify-center text-xs">
                    💀
                  </span>
                  <span className="font-display uppercase text-gray-400 line-through text-xs">
                    {player.name}
                  </span>
                </div>
                <span className="text-[9px] font-black bg-[#E74C3C]/20 text-[#E74C3C] px-2 py-0.5 rounded border border-[#E74C3C]/40 uppercase">
                  Bankrupt / Out
                </span>
              </div>
            );
          }

          return (
            <div
              key={player.id}
              className={`p-3 rounded-xl border-2 transition-all ${
                isOverLimit
                  ? 'border-[#E74C3C] bg-[#2A1215] shadow-[3px_3px_0px_#E74C3C]'
                  : isNearLimit
                  ? 'border-[#F1C40F] bg-[#2A2412] shadow-[3px_3px_0px_#000]'
                  : 'border-black bg-[#151515] shadow-[3px_3px_0px_#000]'
              }`}
            >
              {/* Top row: Name & Debt Value */}
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded border border-black flex items-center justify-center text-xs flex-shrink-0"
                    style={{ backgroundColor: color?.bg }}
                  >
                    {color?.emoji}
                  </span>
                  <span className="font-display text-xs uppercase text-white truncate">
                    {player.name}
                  </span>
                </div>

                <div className="text-right">
                  <span
                    className={`font-mono-num font-black text-xs ${
                      isOverLimit ? 'text-[#E74C3C] text-sm animate-pulse' : totalDebt > 0 ? 'text-[#FFD700]' : 'text-[#2ECC71]'
                    }`}
                  >
                    ${totalDebt.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-white/40 ml-1">
                    / ${DEBT_LIMIT}
                  </span>
                </div>
              </div>

              {/* Progress Bar (Relative to 600 limit) */}
              <div className="w-full h-2 rounded-full bg-black/60 border border-black overflow-hidden relative">
                <div
                  className={`h-full transition-all duration-300 ${
                    isOverLimit
                      ? 'bg-[#E74C3C]'
                      : isNearLimit
                      ? 'bg-[#F1C40F]'
                      : 'bg-[#2ECC71]'
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              {/* Status Alert or Subtitle */}
              <div className="flex items-center justify-between mt-1.5 text-[10px]">
                {isOverLimit ? (
                  <span className="font-black text-[#E74C3C] flex items-center gap-1">
                    🚨 MUST MORTGAGE (+${(totalDebt - DEBT_LIMIT).toLocaleString()} over)
                  </span>
                ) : isNearLimit ? (
                  <span className="font-bold text-[#F1C40F]">
                    ⚠️ Approaching limit (${(DEBT_LIMIT - totalDebt).toLocaleString()} left)
                  </span>
                ) : totalDebt > 0 ? (
                  <span className="text-white/60">
                    Solvent (${(DEBT_LIMIT - totalDebt).toLocaleString()} room)
                  </span>
                ) : (
                  <span className="text-[#2ECC71] font-bold">
                    ✅ Debt-Free ($0)
                  </span>
                )}

                {totalReceivable > 0 && (
                  <span className="text-[#2ECC71] font-mono-num font-bold">
                    Owed: +${totalReceivable.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Declare Bankruptcy Button */}
              <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-[9px] text-white/40">
                  {totalDebt > 0 ? `${loans.filter(l => l.debtorId === player.id).length} debt obligation(s)` : 'No active debts'}
                </span>
                <button
                  onClick={() => onDeclareBankruptcy(player)}
                  className="bg-[#E74C3C]/20 hover:bg-[#E74C3C] text-[#E74C3C] hover:text-white border border-[#E74C3C] hover:border-black text-[9px] font-black uppercase px-2 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer"
                  title={`Declare Bankruptcy for ${player.name}`}
                >
                  <Skull className="w-3 h-3" />
                  <span>Declare Bankruptcy</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// MAIN APP COMPONENT
// ============================================================
export default function App() {
  // ---- STATE ----
  const [players, setPlayers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (Array.isArray(d.players) && d.players.length === 6) return d.players;
      }
    } catch {}
    return DEFAULT_PLAYERS;
  });

  // Loans structure: { id, debtorId, creditorId, amount, timestamp }
  // debtorId = Who OWES the money (Click 1)
  // creditorId = Who is OWED the money (Click 2)
  const [loans, setLoans] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (Array.isArray(d.loans)) {
          // Backward compatibility migration if migrating from v3 lenderId/borrowerId
          return d.loans.map((l) => ({
            id: l.id,
            debtorId: l.debtorId || l.borrowerId,
            creditorId: l.creditorId || l.lenderId,
            amount: l.amount,
            timestamp: l.timestamp,
          }));
        }
      }
    } catch {}
    return [];
  });

  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (Array.isArray(d.history)) return d.history;
      }
    } catch {}
    return [];
  });

  // SWAPPED CLICK FLOW:
  // selectedDebtor = Click 1 (Who OWES the money - Highlight RED)
  // selectedCreditor = Click 2 (To WHOM are they supposed to give it - Highlight GREEN)
  const [selectedDebtor, setSelectedDebtor] = useState(null);
  const [selectedCreditor, setSelectedCreditor] = useState(null);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');

  // Modals
  const [playerToBankrupt, setPlayerToBankrupt] = useState(null);
  const [isEditNamesOpen, setIsEditNamesOpen] = useState(false);
  const [tempNames, setTempNames] = useState({});
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [toast, setToast] = useState(null);

  // Partial Repayment state
  const [repayingLoanId, setRepayingLoanId] = useState(null);
  const [repaymentAmount, setRepaymentAmount] = useState('');

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ players, loans, history }));
    } catch {}
  }, [players, loans, history]);

  const triggerToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const activePlayers = players.filter((p) => !p.isBankrupt);

  // All entities for tree & selections
  const allEntities = useMemo(
    () => [{ id: BANK_ID, name: 'The Bank', isBankrupt: false }, ...players],
    [players]
  );

  const getEntityName = useCallback(
    (id) => {
      if (id === BANK_ID) return 'The Bank';
      const p = players.find((p) => p.id === id);
      return p ? p.name : 'Unknown';
    },
    [players]
  );

  const getShortName = useCallback(
    (id) => {
      const full = getEntityName(id);
      return full.length > 10 ? full.slice(0, 9) + '…' : full;
    },
    [getEntityName]
  );

  // Total active debt in game
  const totalDebt = loans.reduce((s, l) => s + l.amount, 0);

  // ============================================================
  // SWAPPED CLICK LOGIC (POINTS 1 & 2)
  // Click 1 = DEBTOR (The person who owes the money / takes hit to $600 limit)
  // Click 2 = CREDITOR (The person who is owed the money)
  // ============================================================
  const handleTileClick = (entityId) => {
    // If no debtor selected yet -> CLICK 1: DEBTOR (Red)
    if (!selectedDebtor) {
      setSelectedDebtor(entityId);
      setFormError('');
      return;
    }

    // If debtor is selected, but creditor is not -> CLICK 2: CREDITOR (Green)
    if (selectedDebtor && !selectedCreditor) {
      if (entityId === selectedDebtor) {
        setFormError('Cannot owe money to yourself! Select a different entity.');
        return;
      }
      setSelectedCreditor(entityId);
      setFormError('');
      return;
    }

    // If both already selected, clicking another tile swaps the Creditor
    if (selectedDebtor && selectedCreditor) {
      if (entityId === selectedDebtor) {
        setFormError('Cannot owe money to yourself! Select a different entity.');
        return;
      }
      setSelectedCreditor(entityId);
      setFormError('');
    }
  };

  // Reset selection
  const handleCancelSelection = () => {
    setSelectedDebtor(null);
    setSelectedCreditor(null);
    setAmount('');
    setFormError('');
  };

  // Swap Debtor & Creditor in case user misclicked
  const handleSwapRoles = () => {
    const temp = selectedDebtor;
    setSelectedDebtor(selectedCreditor);
    setSelectedCreditor(temp);
    setFormError('');
  };

  // ============================================================
  // NETTING LOGIC (POINT 4 - ALIGNED TO DEBT OBLIGATION)
  // Debtor (Click 1) owes Creditor (Click 2)
  // ============================================================
  const submitLoan = () => {
    setFormError('');
    const parsedAmount = Math.round(Number(amount));
    if (!parsedAmount || parsedAmount <= 0) {
      setFormError('Please enter a valid amount greater than $0');
      return;
    }

    if (!selectedDebtor || !selectedCreditor) {
      setFormError('Please select both who owes (Click 1) and to whom (Click 2).');
      return;
    }

    if (selectedDebtor === selectedCreditor) {
      setFormError('A player cannot owe money to themselves.');
      return;
    }

    // STRICT ROLES:
    // debtorId = Person who OWES the money (Takes the debt hit)
    // creditorId = Person who is OWED the money (Receives it later)
    const debtorId = selectedDebtor;
    const creditorId = selectedCreditor;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const debtorName = getEntityName(debtorId);
    const creditorName = getEntityName(creditorId);

    // 1. Existing obligation in SAME direction: debtorId already owes creditorId
    const existingSame = loans.find(
      (l) => l.debtorId === debtorId && l.creditorId === creditorId
    );

    // 2. Existing obligation in OPPOSITE direction: creditorId currently owes debtorId!
    const existingOpposite = loans.find(
      (l) => l.debtorId === creditorId && l.creditorId === debtorId
    );

    if (existingSame) {
      // Same direction: Debtor owes Creditor even more
      const updatedTotal = existingSame.amount + parsedAmount;
      setLoans((prev) =>
        prev.map((l) =>
          l.id === existingSame.id ? { ...l, amount: updatedTotal, timestamp: now } : l
        )
      );
      triggerToast(`${debtorName} now owes $${updatedTotal.toLocaleString()} to ${creditorName} (+$${parsedAmount.toLocaleString()} added)`);
    } else if (existingOpposite) {
      // Opposite obligation: creditorId currently owes debtorId $ea!
      // Recording that debtorId owes creditorId $parsedAmount NETS against this existing debt!
      const ea = existingOpposite.amount;

      if (parsedAmount < ea) {
        // Partial Reduction: creditorId's debt to debtorId is reduced!
        const rem = ea - parsedAmount;
        setLoans((prev) =>
          prev.map((l) =>
            l.id === existingOpposite.id ? { ...l, amount: rem, timestamp: now } : l
          )
        );
        setHistory((prev) => [
          {
            id: 'h_' + Date.now(),
            debtorId: existingOpposite.debtorId,
            creditorId: existingOpposite.creditorId,
            amount: parsedAmount,
            settledAt: now,
            status: `Partially Netted ($${rem.toLocaleString()} remaining)`,
          },
          ...prev,
        ]);
        triggerToast(`Netted: ${creditorName}'s debt to ${debtorName} reduced by $${parsedAmount.toLocaleString()} ($${rem.toLocaleString()} remaining)`);
      } else if (parsedAmount > ea) {
        // Debt Reversal: creditorId's previous debt is wiped; debtorId now owes creditorId the excess!
        const flip = parsedAmount - ea;
        setLoans((prev) =>
          prev.map((l) =>
            l.id === existingOpposite.id
              ? { ...l, debtorId, creditorId, amount: flip, timestamp: now }
              : l
          )
        );
        setHistory((prev) => [
          {
            ...existingOpposite,
            settledAt: now,
            status: `Debt Reversed (${debtorName} now owes $${flip.toLocaleString()})`,
          },
          ...prev,
        ]);
        triggerToast(`Debt reversed! ${creditorName}'s debt wiped. ${debtorName} now owes $${flip.toLocaleString()} to ${creditorName}`);
      } else {
        // Complete Cancellation ($0 balance)
        setLoans((prev) => prev.filter((l) => l.id !== existingOpposite.id));
        setHistory((prev) => [
          {
            ...existingOpposite,
            settledAt: now,
            status: 'Mutual Netting ($0 — cleared!)',
          },
          ...prev,
        ]);
        triggerToast(`Mutual debt cancelled! $${ea.toLocaleString()} debt between ${debtorName} & ${creditorName} fully settled ($0)`);
      }
    } else {
      // Brand new debt obligation: debtorId OWES creditorId $parsedAmount
      setLoans((prev) => [
        {
          id: 'loan_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          debtorId,
          creditorId,
          amount: parsedAmount,
          timestamp: now,
        },
        ...prev,
      ]);
      triggerToast(`${debtorName} owes $${parsedAmount.toLocaleString()} to ${creditorName}`);
    }

    handleCancelSelection();
  };

  // ---- PARTIAL & FULL REPAYMENT ----
  const handleOpenRepay = (loanId) => {
    if (repayingLoanId === loanId) {
      setRepayingLoanId(null);
      setRepaymentAmount('');
    } else {
      setRepayingLoanId(loanId);
      setRepaymentAmount('');
      // Scroll smoothly to ledger card
      setTimeout(() => {
        const el = document.getElementById(`loan-card-${loanId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 60);
    }
  };

  const handleRepayLoan = (loanId, payAmountInput) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan) return;

    const parsedPay = Math.round(Number(payAmountInput));
    if (!parsedPay || parsedPay <= 0) {
      triggerToast('Please enter a valid payment amount greater than $0', 'danger');
      return;
    }

    const debtorName = getEntityName(loan.debtorId);
    const creditorName = getEntityName(loan.creditorId);
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (parsedPay < loan.amount) {
      // PARTIAL REPAYMENT: subtract payment, leave remaining balance
      const remaining = loan.amount - parsedPay;
      setLoans((prev) =>
        prev.map((l) =>
          l.id === loanId ? { ...l, amount: remaining, timestamp: now } : l
        )
      );
      setHistory((prev) => [
        {
          id: 'h_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5),
          debtorId: loan.debtorId,
          creditorId: loan.creditorId,
          amount: parsedPay,
          settledAt: now,
          status: `Partial Payment ($${remaining.toLocaleString()} left)`,
        },
        ...prev,
      ]);
      triggerToast(
        `Paid $${parsedPay.toLocaleString()}! ${debtorName} still owes $${remaining.toLocaleString()} to ${creditorName}`
      );
    } else {
      // FULL REPAYMENT: payment equals or exceeds total debt, remove loan entirely
      setLoans((prev) => prev.filter((l) => l.id !== loanId));
      setHistory((prev) => [
        {
          id: 'h_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5),
          debtorId: loan.debtorId,
          creditorId: loan.creditorId,
          amount: loan.amount,
          settledAt: now,
          status: 'Fully Repaid / Settled',
        },
        ...prev,
      ]);
      triggerToast(
        `Debt fully settled! ${debtorName}'s $${loan.amount.toLocaleString()} debt to ${creditorName} is cleared!`
      );
    }

    setRepayingLoanId(null);
    setRepaymentAmount('');
  };

  // ---- BANKRUPTCY EXECUTION ----
  const executeBankruptcy = () => {
    if (!playerToBankrupt) return;
    const target = playerToBankrupt;

    // 1. Knockout player
    setPlayers((prev) =>
      prev.map((p) => (p.id === target.id ? { ...p, isBankrupt: true } : p))
    );

    // 2. Erase ALL loans involving this player (as debtor or creditor)
    const affected = loans.filter((l) => l.debtorId === target.id || l.creditorId === target.id);
    setLoans((prev) =>
      prev.filter((l) => l.debtorId !== target.id && l.creditorId !== target.id)
    );

    // 3. Log to history
    if (affected.length > 0) {
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setHistory((prev) => [
        ...affected.map((l) => ({
          ...l,
          settledAt: now,
          status: `Written Off (${target.name} Bankrupt)`,
        })),
        ...prev,
      ]);
    }

    setRepayingLoanId(null);
    setRepaymentAmount('');
    setPlayerToBankrupt(null);
    triggerToast(`${target.name} declared BANKRUPTCY! ${affected.length} associated debt(s) cleared/written off.`, 'danger');
  };

  // ---- EDIT NAMES ----
  const openEditNames = () => {
    const names = {};
    players.forEach((p) => {
      names[p.id] = p.name;
    });
    setTempNames(names);
    setIsEditNamesOpen(true);
  };
  const handleSaveNames = (e) => {
    e.preventDefault();
    setPlayers((prev) =>
      prev.map((p) => ({ ...p, name: tempNames[p.id]?.trim() || p.name }))
    );
    setIsEditNamesOpen(false);
    triggerToast('Player names updated!');
  };

  // ---- RESET GAME ----
  const resetGame = () => {
    setPlayers(DEFAULT_PLAYERS);
    setLoans([]);
    setHistory([]);
    setRepayingLoanId(null);
    setRepaymentAmount('');
    handleCancelSelection();
    setIsResetConfirmOpen(false);
    triggerToast('Game reset! Ready for a fresh Monopoly match.');
  };

  // Netting preview text
  const nettingPreview = useMemo(() => {
    if (!selectedDebtor || !selectedCreditor) return null;
    const parsedAmt = Math.round(Number(amount)) || 0;
    const existingSame = loans.find(
      (l) => l.debtorId === selectedDebtor && l.creditorId === selectedCreditor
    );
    const existingOpp = loans.find(
      (l) => l.debtorId === selectedCreditor && l.creditorId === selectedDebtor
    );

    if (existingOpp) {
      const ea = existingOpp.amount;
      const otherDebtor = getShortName(existingOpp.debtorId);
      const otherCreditor = getShortName(existingOpp.creditorId);
      let preview = `⚡ Netting Available: ${otherDebtor} currently owes ${otherCreditor} $${ea.toLocaleString()}.`;
      if (parsedAmt > 0) {
        if (parsedAmt < ea)
          preview += `\n🔻 Partial Reduction: ${otherDebtor}'s debt will reduce to $${(ea - parsedAmt).toLocaleString()}.`;
        else if (parsedAmt === ea)
          preview += `\n⚖️ Complete Cancellation: Debt will reach exactly $0 and be cleared!`;
        else
          preview += `\n🔄 Debt Reversal: Previous debt wiped. ${getShortName(selectedDebtor)} will now owe ${getShortName(selectedCreditor)} $${(parsedAmt - ea).toLocaleString()}.`;
      }
      return preview;
    }
    if (existingSame) {
      const preview = `📋 Adding to existing debt: ${getShortName(selectedDebtor)} already owes ${getShortName(selectedCreditor)} $${existingSame.amount.toLocaleString()}.`;
      if (parsedAmt > 0)
        return preview + ` → New total debt: $${(existingSame.amount + parsedAmt).toLocaleString()}.`;
      return preview;
    }
    return null;
  }, [selectedDebtor, selectedCreditor, amount, loans, getShortName]);

  // Current step state
  const isStep1 = !selectedDebtor;
  const isStep2 = selectedDebtor && !selectedCreditor;
  const isStep3 = selectedDebtor && selectedCreditor;

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="min-h-screen flex flex-col pb-16 select-none">
      {/* ---- TOAST ---- */}
      {toast && (
        <div
          className={`toast-pop fixed top-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-3 rounded-xl border-3 border-black max-w-sm w-[92%] flex items-center gap-2.5 ${
            toast.type === 'danger'
              ? 'bg-[#E74C3C] text-white shadow-[4px_4px_0px_#000]'
              : 'bg-[#2ECC71] text-black shadow-[4px_4px_0px_#000]'
          }`}
        >
          {toast.type === 'danger' ? (
            <Skull className="w-5 h-5 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-bold flex-1 leading-snug">
            {toast.msg}
          </span>
          <button
            onClick={() => setToast(null)}
            className="p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* HEADER BAR (FULL WIDTH) */}
      {/* ============================================================ */}
      <header className="bg-black text-white border-b-4 border-[#FFD700] sticky top-0 z-50 shadow-md">
        <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl sm:text-3xl">🎩</span>
            <div>
              <h1 className="text-lg sm:text-2xl font-display uppercase tracking-tight leading-none text-white">
                MONOPOLY LOANS
              </h1>
              <p className="text-[10px] sm:text-xs text-[#FFD700] font-bold tracking-wider uppercase">
                Official Debt Ledger & Soft Limit Tracker
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111] border-2 border-[#333]">
              <span className="text-xs text-white/60 font-bold uppercase">Total Active Debt:</span>
              <span className="font-mono-num font-black text-sm text-[#FFD700]">
                ${totalDebt.toLocaleString()}
              </span>
            </div>

            <button
              onClick={openEditNames}
              className="bg-[#222] hover:bg-[#333] border-2 border-[#444] text-xs font-bold text-white px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              ✏️ Players
            </button>
            <button
              onClick={() => setIsResetConfirmOpen(true)}
              className="bg-[#222] hover:bg-[#B3261E] border-2 border-[#444] hover:border-[#E74C3C] text-white p-2 rounded-lg transition-colors cursor-pointer"
              title="Reset Game"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* WIDE 3-COLUMN DESKTOP LAYOUT */}
      {/* ============================================================ */}
      <main className="max-w-[1700px] w-full mx-auto px-3 sm:px-6 lg:px-8 pt-5 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          {/* ======================================================== */}
          {/* LEFT COLUMN: THE TREE VISUALIZATION (Who Owes Whom) */}
          {/* ======================================================== */}
          <div className="lg:col-span-3 flex flex-col gap-5">
            <DebtTree
              entities={allEntities}
              loans={loans}
              getEntityName={getEntityName}
              onSettleLoan={handleOpenRepay}
            />

            {/* Cleared History (Collapsible) */}
            {history.length > 0 && (
              <div className="neo-card bg-[#0C2E1A] p-4">
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="w-full flex items-center justify-between cursor-pointer"
                >
                  <h2 className="font-display text-xs uppercase tracking-wider text-white/70 flex items-center gap-2">
                    <History className="w-4 h-4" />
                    Cleared History ({history.length})
                  </h2>
                  <span className="text-xs font-bold text-[#FFD700]">
                    {showHistory ? '▲ Hide' : '▼ Show'}
                  </span>
                </button>
                {showHistory && (
                  <div className="mt-3 space-y-1.5 max-h-56 overflow-y-auto text-xs border-t border-white/10 pt-2.5">
                    {history.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between text-white/80"
                      >
                        <div className="min-w-0 pr-1">
                          <span className="font-bold text-white">
                            {getEntityName(item.debtorId)}
                          </span>
                          {' owes '}
                          <span className="font-bold text-white">
                            {getEntityName(item.creditorId)}
                          </span>
                          <span className="font-mono-num text-[#FFD700] ml-1">
                            ${item.amount.toLocaleString()}
                          </span>
                        </div>
                        <span
                          className={`font-bold px-1.5 py-0.5 rounded text-[9px] flex-shrink-0 ${
                            item.status.includes('Bankrupt')
                              ? 'bg-[#E74C3C]/30 text-[#E74C3C]'
                              : 'bg-[#2ECC71]/30 text-[#2ECC71]'
                          }`}
                        >
                          {item.status.length > 20
                            ? item.status.slice(0, 18) + '…'
                            : item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* CENTER COLUMN: QUICK LOAN CENTER + ACTIVE LOANS LEDGER */}
          {/* ======================================================== */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            
            {/* Quick Loan Center */}
            <section className="neo-card bg-[#0C2E1A] p-4 sm:p-5">
              
              {/* POINT 2: STEP LABELS IN DEBT OBLIGATION MENTAL MODEL */}
              <div
                className={`p-3.5 rounded-xl border-2 border-black shadow-[3px_3px_0px_#000] mb-3.5 flex items-center justify-between transition-all ${
                  isStep1
                    ? 'bg-[#4A1717] text-white border-l-8 border-l-[#E74C3C]'
                    : isStep2
                    ? 'bg-[#154625] text-white border-l-8 border-l-[#2ECC71]'
                    : 'bg-[#242013] text-[#FFD700] border-l-8 border-l-[#FFD700]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl flex-shrink-0">
                    {isStep1 ? '🔴' : isStep2 ? '🟢' : '💵'}
                  </span>
                  <div className="truncate">
                    <h2 className="font-display text-xs sm:text-sm uppercase tracking-wide truncate">
                      {isStep1 && '🔴 Step 1: Who OWES the money? (The Debtor)'}
                      {isStep2 && '🟢 Step 2: To WHOM? (Who are they supposed to give it to?)'}
                      {isStep3 && 'Step 3: Enter Amount & Confirm Debt'}
                    </h2>
                    <p className="text-[11px] text-white/80 font-medium truncate">
                      {isStep1 && 'Click 1 selects who takes the hit to their $600 debt limit.'}
                      {isStep2 && (
                        <span>
                          Debtor: <strong className="text-[#FF8A80]">{getEntityName(selectedDebtor)}</strong>. Now click who is owed the money.
                        </span>
                      )}
                      {isStep3 && (
                        <span>
                          <strong className="text-[#FF8A80]">{getEntityName(selectedDebtor)}</strong> owes <strong className="text-[#2ECC71]">{getEntityName(selectedCreditor)}</strong>.
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {(selectedDebtor || selectedCreditor) && (
                  <button
                    type="button"
                    onClick={handleCancelSelection}
                    className="text-xs bg-black/70 hover:bg-black text-white px-3 py-1.5 rounded-lg border border-white/20 cursor-pointer font-bold transition-colors flex-shrink-0 ml-2"
                  >
                    ✕ Reset
                  </button>
                )}
              </div>

              {/* 7 Quick-Tap Cards: CLICK 1 = RED (Debtor), CLICK 2 = GREEN (Creditor) */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {/* The Bank tile */}
                {(() => {
                  const isDebtor = selectedDebtor === BANK_ID;
                  const isCreditor = selectedCreditor === BANK_ID;
                  const color = PLAYER_COLORS[BANK_ID];

                  return (
                    <div
                      onClick={() => handleTileClick(BANK_ID)}
                      className={`player-tile flex flex-col items-center justify-center p-2 sm:p-2.5 min-h-[86px] text-center transition-all ${
                        isDebtor
                          ? 'ring-4 ring-[#ef4444] border-black bg-[#ef4444] text-white shadow-[0_0_15px_rgba(239,68,68,0.6)] transform -translate-y-1'
                          : isCreditor
                          ? 'ring-4 ring-[#22c55e] border-black bg-[#22c55e] text-black shadow-[0_0_15px_rgba(34,197,94,0.6)] transform -translate-y-1'
                          : ''
                      }`}
                      style={{
                        backgroundColor: isDebtor ? '#ef4444' : isCreditor ? '#22c55e' : color.bg,
                        color: isDebtor ? '#fff' : isCreditor ? '#000' : color.text,
                        cursor: 'pointer',
                      }}
                    >
                      <span className="text-xl mb-0.5">{color.emoji}</span>
                      <span className="font-display text-[9px] uppercase leading-tight">
                        The Bank
                      </span>
                      {isDebtor && (
                        <span className="text-[8px] font-black bg-black text-[#FF8A80] px-1.5 py-0.5 rounded mt-1 border border-[#FF8A80] shadow-[1px_1px_0px_#000]">
                          OWES (Debtor)
                        </span>
                      )}
                      {isCreditor && (
                        <span className="text-[8px] font-black bg-black text-[#2ECC71] px-1.5 py-0.5 rounded mt-1 border border-[#2ECC71] shadow-[1px_1px_0px_#000]">
                          TO (Creditor)
                        </span>
                      )}
                    </div>
                  );
                })()}

                {/* Player tiles */}
                {players.map((player) => {
                  const color = PLAYER_COLORS[player.id];
                  const isDebtor = selectedDebtor === player.id;
                  const isCreditor = selectedCreditor === player.id;

                  return (
                    <div
                      key={player.id}
                      onClick={() => !player.isBankrupt && handleTileClick(player.id)}
                      className={`player-tile flex flex-col items-center justify-center p-2 sm:p-2.5 min-h-[86px] text-center transition-all ${
                        player.isBankrupt
                          ? 'bankrupt'
                          : isDebtor
                          ? 'ring-4 ring-[#ef4444] border-black bg-[#ef4444] text-white shadow-[0_0_15px_rgba(239,68,68,0.6)] transform -translate-y-1'
                          : isCreditor
                          ? 'ring-4 ring-[#22c55e] border-black bg-[#22c55e] text-black shadow-[0_0_15px_rgba(34,197,94,0.6)] transform -translate-y-1'
                          : ''
                      }`}
                      style={{
                        backgroundColor: player.isBankrupt ? '#555' : isDebtor ? '#ef4444' : isCreditor ? '#22c55e' : color.bg,
                        color: player.isBankrupt ? '#999' : isDebtor ? '#fff' : isCreditor ? '#000' : color.text,
                        cursor: player.isBankrupt ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <span className="text-xl mb-0.5">
                        {player.isBankrupt ? '💀' : color.emoji}
                      </span>
                      <span className="font-display text-[9px] uppercase leading-tight truncate max-w-full">
                        {player.isBankrupt
                          ? 'OUT'
                          : player.name.length > 8
                          ? player.name.slice(0, 7) + '…'
                          : player.name}
                      </span>
                      {isDebtor && (
                        <span className="text-[8px] font-black bg-black text-[#FF8A80] px-1.5 py-0.5 rounded mt-1 border border-[#FF8A80] shadow-[1px_1px_0px_#000]">
                          OWES (Debtor)
                        </span>
                      )}
                      {isCreditor && (
                        <span className="text-[8px] font-black bg-black text-[#2ECC71] px-1.5 py-0.5 rounded mt-1 border border-[#2ECC71] shadow-[1px_1px_0px_#000]">
                          TO (Creditor)
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Error message */}
              {formError && (
                <div className="mt-2.5 bg-[#E74C3C] text-white text-xs font-bold px-3 py-2 rounded-lg border-2 border-black shadow-[3px_3px_0px_#000] animate-pop flex items-center justify-between">
                  <span>⚠️ {formError}</span>
                  <button onClick={() => setFormError('')} className="p-0.5"><X className="w-3.5 h-3.5" /></button>
                </div>
              )}

              {/* Step 3: Confirmation & Amount Keypad */}
              {isStep3 && (
                <div className="mt-3.5 neo-card bg-[#1a1a1a] p-4 space-y-3 animate-pop">
                  
                  {/* POINT 3: CONFIRMATION CARD "🔴 [Click 1] OWES ➔ 🟢 [Click 2]" */}
                  <div className="bg-[#111] border-2 border-[#FFD700] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 flex-1">
                      {/* Debtor Pill */}
                      <div className="flex-1 bg-black/60 p-2.5 rounded-lg border-2 border-[#E74C3C]">
                        <span className="text-[9px] uppercase font-black text-[#FF8A80] block">
                          🔴 DEBTOR (Owes Money)
                        </span>
                        <span className="font-display text-xs sm:text-sm text-white truncate block">
                          {getEntityName(selectedDebtor)}
                        </span>
                      </div>

                      {/* OWES Arrow */}
                      <div className="flex flex-col items-center flex-shrink-0">
                        <span className="text-[#FFD700] font-black text-xs uppercase tracking-wider">
                          OWES
                        </span>
                        <span className="text-[#FFD700] font-black text-lg leading-none">
                          ➔
                        </span>
                      </div>

                      {/* Creditor Pill */}
                      <div className="flex-1 bg-black/60 p-2.5 rounded-lg border-2 border-[#2ECC71]">
                        <span className="text-[9px] uppercase font-black text-[#2ECC71] block">
                          🟢 CREDITOR (Is Owed)
                        </span>
                        <span className="font-display text-xs sm:text-sm text-white truncate block">
                          {getEntityName(selectedCreditor)}
                        </span>
                      </div>
                    </div>

                    {/* Swap button */}
                    <button
                      type="button"
                      onClick={handleSwapRoles}
                      className="bg-[#333] hover:bg-[#444] text-[#FFD700] border border-[#555] px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      title="Clicked in reverse? Swap Debtor and Creditor"
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      <span>Swap Roles</span>
                    </button>
                  </div>

                  {/* Netting preview if applicable */}
                  {nettingPreview && (
                    <div className="bg-[#2C2C2C] border-2 border-[#FFD700] rounded-xl p-3 text-xs text-[#FFD700] font-bold whitespace-pre-line leading-relaxed">
                      {nettingPreview}
                    </div>
                  )}

                  {/* Amount input */}
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#FFD700] font-display text-2xl">
                      $
                    </span>
                    <input
                      type="number"
                      min="1"
                      inputMode="numeric"
                      placeholder="0"
                      autoFocus
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setFormError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          submitLoan();
                        }
                      }}
                      className="w-full pl-12 pr-4 py-3.5 bg-[#111] border-3 border-[#FFD700] rounded-xl text-3xl font-mono-num font-black text-white text-center outline-none focus:shadow-[0_0_20px_rgba(255,215,0,0.3)] transition-shadow"
                    />
                  </div>

                  {/* Quick amount presets: $50, $100, $200, $500, $1,000 */}
                  <div className="grid grid-cols-5 gap-1.5">
                    {[50, 100, 200, 500, 1000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAmount(preset.toString());
                          setFormError('');
                        }}
                        className="bg-[#2D2D2D] hover:bg-[#3D3D3D] active:bg-[#1A1A1A] text-[#FFD700] border-2 border-[#555] hover:border-[#FFD700] font-mono-num font-black text-xs sm:text-sm py-2.5 rounded-lg transition-all cursor-pointer"
                      >
                        ${preset >= 1000 ? '1,000' : preset}
                      </button>
                    ))}
                  </div>

                  {/* Giant Confirm button */}
                  <button
                    onClick={submitLoan}
                    className="w-full neo-card bg-[#2ECC71] text-black font-display text-base uppercase py-3.5 cursor-pointer animate-pulse-glow hover:bg-[#27AE60] active:bg-[#1E8449]"
                  >
                    ✅ CONFIRM DEBT (${amount ? Number(amount).toLocaleString() : '0'})
                  </button>
                </div>
              )}
            </section>

            {/* POINT 3: ACTIVE LOANS LEDGER READING "[Debtor] OWES $Amount TO [Creditor]" */}
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-sm sm:text-base uppercase tracking-wider text-white flex items-center gap-2">
                  <span className="text-xl">🃏</span>
                  <span>Active Debts Ledger</span>
                  <span className="bg-[#FFD700] text-black text-[10px] font-black px-2 py-0.5 rounded-full border-2 border-black shadow-[2px_2px_0px_#000]">
                    {loans.length}
                  </span>
                </h2>

                {loans.length > 0 && (
                  <span className="font-mono-num text-xs text-[#FFD700] font-bold">
                    Total: ${totalDebt.toLocaleString()}
                  </span>
                )}
              </div>

              {loans.length === 0 ? (
                <div className="neo-card bg-[#0C2E1A] p-8 text-center">
                  <div className="text-4xl mb-2">🎉</div>
                  <h3 className="font-display text-base uppercase text-[#2ECC71]">
                    Ledger Is Empty!
                  </h3>
                  <p className="text-xs text-white/60 mt-1 max-w-sm mx-auto">
                    All players are solvent. Use the Quick Loan buttons above to record a debt whenever someone owes money!
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {loans.map((loan) => {
                    const debtorColor = PLAYER_COLORS[loan.debtorId];
                    const creditorColor = PLAYER_COLORS[loan.creditorId];
                    const debtorName = getShortName(loan.debtorId);
                    const creditorName = getShortName(loan.creditorId);
                    const isRepaying = repayingLoanId === loan.id;

                    return (
                      <div
                        id={`loan-card-${loan.id}`}
                        key={loan.id}
                        className={`loan-card bg-white text-black p-0 overflow-hidden transition-all duration-200 ${
                          isRepaying ? 'ring-4 ring-[#FFD700]' : ''
                        }`}
                      >
                        {/* Strip edge colors: Debtor (Red edge) & Creditor (Green edge) */}
                        <div className="flex">
                          <div
                            className="w-2.5"
                            style={{ backgroundColor: debtorColor?.bg || '#ccc' }}
                          />
                          <div className="flex-1 p-3 sm:p-4 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                              {/* Debtor badge (Who owes) */}
                              <div
                                className="px-2.5 py-1 rounded-lg border-2 border-black shadow-[2px_2px_0px_#000] text-[10px] sm:text-xs font-black uppercase flex-shrink-0"
                                style={{ backgroundColor: debtorColor?.bg, color: debtorColor?.text }}
                              >
                                {debtorColor?.emoji} {debtorName}
                              </div>

                              {/* OWES $Amount TO */}
                              <div className="flex flex-col items-center flex-shrink-0">
                                <span className="font-display text-[9px] text-[#E74C3C] font-black uppercase">
                                  OWES
                                </span>
                                <span className="font-mono-num font-black text-lg sm:text-xl text-[#0C2E1A]">
                                  ${loan.amount.toLocaleString()}
                                </span>
                                <span className="font-display text-[9px] text-gray-500 uppercase">
                                  TO
                                </span>
                              </div>

                              {/* Creditor badge (Is owed) */}
                              <div
                                className="px-2.5 py-1 rounded-lg border-2 border-black shadow-[2px_2px_0px_#000] text-[10px] sm:text-xs font-black uppercase flex-shrink-0"
                                style={{ backgroundColor: creditorColor?.bg, color: creditorColor?.text }}
                              >
                                {creditorColor?.emoji} {creditorName}
                              </div>
                            </div>

                            {/* Settle / Pay toggle button */}
                            <button
                              onClick={() => handleOpenRepay(loan.id)}
                              className={`border-2 border-black shadow-[3px_3px_0px_#000] active:shadow-[1px_1px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] font-display uppercase text-[9px] sm:text-[10px] px-3 py-2 rounded-lg transition-all cursor-pointer flex-shrink-0 font-bold ${
                                isRepaying
                                  ? 'bg-[#E74C3C] text-white hover:bg-[#C0392B]'
                                  : 'bg-[#0C2E1A] hover:bg-[#2ECC71] hover:text-black text-white'
                              }`}
                            >
                              {isRepaying ? 'Close ✕' : 'Pay / Settle ▾'}
                            </button>
                          </div>
                          <div
                            className="w-2.5"
                            style={{ backgroundColor: creditorColor?.bg || '#ccc' }}
                          />
                        </div>

                        {/* PARTIAL REPAYMENT EXPANDED TRAY */}
                        {isRepaying && (
                          <div className="border-t-2 border-black bg-[#FFFBEA] p-3 sm:p-4 animate-pop">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-base">💰</span>
                                <span className="font-display text-xs uppercase tracking-wide text-black font-black">
                                  Amount being paid?
                                </span>
                              </div>
                              <span className="text-[11px] text-gray-700 font-mono-num font-bold">
                                Current Debt: <strong className="text-black font-black">${loan.amount.toLocaleString()}</strong>
                              </span>
                            </div>

                            {/* Input row + Pay Full + Confirm */}
                            <div className="flex flex-col sm:flex-row gap-2">
                              <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-700 font-black font-mono text-base">
                                  $
                                </span>
                                <input
                                  type="number"
                                  min="1"
                                  max={loan.amount}
                                  autoFocus
                                  placeholder="Enter payment"
                                  value={repaymentAmount}
                                  onChange={(e) => setRepaymentAmount(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleRepayLoan(loan.id, repaymentAmount);
                                    } else if (e.key === 'Escape') {
                                      setRepayingLoanId(null);
                                      setRepaymentAmount('');
                                    }
                                  }}
                                  className="w-full pl-8 pr-3 py-2.5 bg-white border-2 border-black rounded-lg text-lg font-mono-num font-black text-black outline-none focus:ring-2 focus:ring-[#2ECC71] shadow-[2px_2px_0px_#000]"
                                />
                              </div>

                              {/* Pay Full Amount quick-button */}
                              <button
                                type="button"
                                onClick={() => handleRepayLoan(loan.id, loan.amount)}
                                className="bg-[#FFD700] hover:bg-[#FFC700] active:bg-[#E6B800] text-black border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] font-display uppercase text-xs px-3.5 py-2.5 rounded-lg transition-all cursor-pointer flex-shrink-0 flex items-center justify-center gap-1.5 font-black"
                                title={`Instantly pay full $${loan.amount.toLocaleString()} balance`}
                              >
                                <span>⚡ Pay Full Amount (${loan.amount.toLocaleString()})</span>
                              </button>

                              {/* Confirm Payment button */}
                              <button
                                type="button"
                                onClick={() => handleRepayLoan(loan.id, repaymentAmount)}
                                className="bg-[#2ECC71] hover:bg-[#27AE60] active:bg-[#1E8449] text-black border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] font-display uppercase text-xs px-4 py-2.5 rounded-lg transition-all cursor-pointer flex-shrink-0 flex items-center justify-center gap-1.5 font-black"
                              >
                                <span>Confirm Payment ✓</span>
                              </button>

                              {/* Cancel button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setRepayingLoanId(null);
                                  setRepaymentAmount('');
                                }}
                                className="bg-gray-200 hover:bg-gray-300 text-black border-2 border-black shadow-[2px_2px_0px_#000] font-display uppercase text-xs px-3 py-2.5 rounded-lg cursor-pointer flex items-center justify-center font-bold"
                              >
                                Cancel
                              </button>
                            </div>

                            {/* Remaining balance preview & hint */}
                            <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold text-gray-700">
                              <div>
                                {repaymentAmount && Number(repaymentAmount) > 0 ? (
                                  Number(repaymentAmount) < loan.amount ? (
                                    <span>
                                      Remaining debt after payment:{' '}
                                      <strong className="text-[#E74C3C] font-mono-num font-black">
                                        ${(loan.amount - Math.round(Number(repaymentAmount))).toLocaleString()}
                                      </strong>
                                    </span>
                                  ) : (
                                    <span className="text-[#27AE60] font-black">
                                      🎉 Full settlement! This will completely clear the debt ($0 balance).
                                    </span>
                                  )
                                ) : (
                                  <span className="text-gray-500 font-medium">
                                    Type payment amount or tap <strong>Pay Full Amount</strong> to clear.
                                  </span>
                                )}
                              </div>
                              <span className="text-gray-500 text-[10px] hidden sm:inline">
                                Press <strong>Enter ↵</strong> to confirm · <strong>Esc</strong> to cancel
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* ======================================================== */}
          {/* RIGHT COLUMN: TOTAL DEBT TRACKER & 600 LIMIT WATCHLIST */}
          {/* ======================================================== */}
          <div className="lg:col-span-3 flex flex-col gap-5">
            <DebtWatchlist
              players={players}
              loans={loans}
              onDeclareBankruptcy={(player) => setPlayerToBankrupt(player)}
            />
          </div>

        </div>
      </main>

      {/* ============================================================ */}
      {/* MODALS */}
      {/* ============================================================ */}

      {/* -- CONFIRM SPECIFIC BANKRUPTCY MODAL -- */}
      {playerToBankrupt && (
        <div className="modal-overlay fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
          <div className="neo-card bg-[#1a1a1a] max-w-sm w-full p-5 text-center space-y-4 animate-pop border-3 border-black">
            <div className="text-5xl">💀</div>
            <h4 className="font-display text-xl uppercase text-[#E74C3C]">
              Bankrupt {playerToBankrupt.name}?
            </h4>
            <p className="text-xs text-white/70 leading-relaxed">
              This action is <strong className="text-white">permanent</strong>!
              <br />
              <span className="text-[#E74C3C] font-bold block mt-1">
                {playerToBankrupt.name} will be knocked out of the game, and ALL active debt obligations involving them (whether they owe or are owed) will be immediately cleared and written off.
              </span>
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setPlayerToBankrupt(null)}
                className="flex-1 py-3 rounded-xl bg-[#333] hover:bg-[#444] border-2 border-[#555] font-display uppercase text-xs text-white cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={executeBankruptcy}
                className="flex-1 py-3 rounded-xl bg-[#E74C3C] hover:bg-[#C0392B] border-2 border-black shadow-[3px_3px_0px_#000] font-display uppercase text-xs text-white cursor-pointer transition-colors"
              >
                💀 Confirm Bankruptcy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -- EDIT NAMES MODAL -- */}
      {isEditNamesOpen && (
        <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="neo-card bg-[#1a1a1a] max-w-md w-full overflow-hidden animate-pop border-3 border-black">
            <div className="bg-black px-5 py-3 flex items-center justify-between border-b-3 border-[#FFD700]">
              <h3 className="font-display text-sm uppercase text-[#FFD700]">
                ✏️ Customize Player Names
              </h3>
              <button
                onClick={() => setIsEditNamesOpen(false)}
                className="text-white/60 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveNames} className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                {players.map((player, idx) => {
                  const color = PLAYER_COLORS[player.id];
                  return (
                    <div key={player.id}>
                      <label className="flex items-center gap-1.5 text-[10px] font-bold text-white/50 uppercase mb-1">
                        <span
                          className="w-3 h-3 rounded"
                          style={{ backgroundColor: color.bg }}
                        />
                        Player {idx + 1}
                      </label>
                      <input
                        type="text"
                        maxLength={15}
                        placeholder={`Player ${idx + 1}`}
                        value={tempNames[player.id] || ''}
                        onChange={(e) =>
                          setTempNames({ ...tempNames, [player.id]: e.target.value })
                        }
                        className="w-full bg-[#222] border-2 border-[#444] focus:border-[#FFD700] rounded-lg px-3 py-2 text-xs font-bold text-white outline-none transition-colors"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditNamesOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#333] hover:bg-[#444] border-2 border-[#555] font-bold text-xs text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#2ECC71] hover:bg-[#27AE60] border-2 border-black shadow-[3px_3px_0px_#000] font-display uppercase text-xs text-black cursor-pointer"
                >
                  Save Names
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -- RESET CONFIRM MODAL -- */}
      {isResetConfirmOpen && (
        <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="neo-card bg-[#1a1a1a] max-w-sm w-full p-5 text-center space-y-4 animate-pop border-3 border-black">
            <div className="text-5xl">🎲</div>
            <h4 className="font-display text-xl uppercase text-[#FFD700]">
              Start New Game?
            </h4>
            <p className="text-xs text-white/60 leading-relaxed">
              This clears all active debts and history, revives all bankrupt players, and resets player names.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setIsResetConfirmOpen(false)}
                className="flex-1 py-3 rounded-xl bg-[#333] hover:bg-[#444] border-2 border-[#555] font-display uppercase text-xs text-white cursor-pointer"
              >
                Keep Playing
              </button>
              <button
                onClick={resetGame}
                className="flex-1 py-3 rounded-xl bg-[#FFD700] hover:bg-[#F1C40F] border-2 border-black shadow-[3px_3px_0px_#000] font-display uppercase text-xs text-black cursor-pointer"
              >
                🎲 Reset All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
