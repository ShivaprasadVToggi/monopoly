# 🎩 Monopoly Loan Tracker

A responsive, neo-brutalist single-page React web application styled with Tailwind CSS to track loans, calculate automatic debt netting, and monitor mortgage debt limits during a game of Monopoly.

---

## 🎲 Layout & Architecture

### 1. Wide 3-Column Desktop Layout
- **Left Column (Debt Tree):**
  - Clean tree visualization showing who owes whom.
  - Parent nodes are debtors; child nodes are specific creditors with loan amounts and 1-tap **Settle** buttons.
  - **Zero-clutter rule:** Only players with active debts appear in the tree; empty nodes never appear.
  - Collapsible audit trail of cleared/settled loans.

- **Center Column (Action Hub & Ledger):**
  - **Quick-Tap Loan Interface:** 7 large player tiles (The Bank + 6 Players). Tap Debtor (Red) → Tap Creditor (Green) → Enter Amount → Confirm.
  - **Keyboard Accessibility:** Press **Enter ↵** on any amount input to immediately submit without clicking buttons.
  - **Quick Presets:** `$50`, `$100`, `$200`, `$500`, and `$1,000`.
  - **Active Debts Ledger:** Shows `[Debtor] OWES $Amount TO [Creditor]`.
  - **Partial Repayments:** Click **Pay / Settle ▾** to open an inline repayment tray. Pay any custom amount (e.g., $150 towards a $200 debt to leave $50), or click **Pay Full Amount** to clear immediately. Full Enter key and Esc key support included.

- **Right Column (Debt Watchlist & Soft Limit):**
  - **Soft Limit Rule ($600):** Visual progress bars showing each player's debt relative to the $600 soft mortgage threshold.
  - **Mortgage Warning:** If a player exceeds $600, their card flashes red with a `🚨 MORTGAGE REQUIRED` alert.
  - **Bankruptcy Court:** Quick access to declare bankruptcy and wipe all associated debts.

---

## ⚡ Game Logic & Netting

1. **Automatic Debt Consolidation (Netting):**
   - **Partial Reduction:** If B owes L $500, and B lends L $200, the existing loan reduces to $300.
   - **Debt Reversal:** If B lends L $700, the $500 debt is wiped, and a $200 loan flips in the opposite direction.
   - **Cancellation:** If B lends L $500, the debt is completely cleared ($0).
   - **Same-Direction Addition:** Adds to existing loan balance.

2. **Bankruptcy:**
   - Permanent knockout. All active loans involving the bankrupt player are instantly cleared and logged as written off.

---

## 🚀 How to Run

```bash
# Start local dev server
npm run dev

# Or build for production
npm run build
npm run preview
```
