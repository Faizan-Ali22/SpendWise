---
title: Budgets
category: systems
summary: The left-in-hand sum and set-aside list, period budgets (until payday), lines, balance-following totals, the daily allowance, and the monthly A/B plan.
sources:
  - src/lib/period.ts, src/lib/calc.ts, src/views/Budget.tsx (2026-12-16)
  - src/lib/period.ts, src/views/budget/LeftInHand.tsx (2026-12-27)
related:
  - architecture-overview
  - repeating-entries
updated: 2026-12-27
---

# Budgets

SpendWise has two kinds of budget, both on the Budget tab. The words used here are defined in [GLOSSARY.md](../../GLOSSARY.md).

## Left in hand (`handStats()` in `src/lib/period.ts`)

The first thing on the tab is a sum: money you have now, minus everything set aside, equals **left in hand**; minus the minimum emergency equals **free to spend**. Faizan asked for it on 2026-12-27 because the old screen showed several "left" figures and never how they came about.

- Set aside, each once: the unpaid part of fixed bills, repeating expenses due before the budget ends (`comingRepeats()`, skipping those a fixed bill covers), and his own list (`AppData.setAside`). The first two need a budget running today; his own list works without one.
- A set-aside expense is not an entry. **Paid** opens New entry filled in with it; saving marks the entry `planned` and takes the item off the list, so what's left in hand doesn't move.
- In a budget that follows the balance, the daily allowance leaves out set-aside money and coming repeats. `planned` entries and repeats paid today still count as set aside until tomorrow, so paying one doesn't raise today's amount. Deleting an item instead of tapping Paid, after logging it by hand, does raise it for that day.
- His own list is also taken out before the lines share the rest. A budget with a fixed total isn't changed by any of this.

## Period budgets (`src/lib/period.ts`)

- `activePeriod()` picks the period covering today, else the next upcoming one, else the last one.
- A period follows the live balance unless `fixedTotal` is set: total = everything owned now + already spent in the period - buffer (default 500). Fixed bills and lines marked `keep` stay as set; the other lines share the rest in proportion to their set amounts.
- Today's allowance is fixed at the start of the day, so spending today doesn't change it.
- The Budget tab and the budget editor both show this one daily amount (`todayAllowance`). `perDay` (what is left after bills, divided by days left) also counts today's spending, so it drops while you spend; no screen shows it as "a day" while a period is running.
- Lines cover categories; a parent category covers its subcategories. Each expense counts toward the first line that covers its category, or the catch-all line if none does (`lineSpending()` in `src/lib/calc.ts`). Transfers, income and adjustments never count.
- Fixed bills are reserved up front: what is left on them (`reserved`) is taken out before the per-day amount, and they're not part of the daily allowance.
- Home warns when your total drops under the minimum emergency, and the entry editor asks before saving an expense that would take you under it.
- Repeating entries that haven't been added yet show as planned on the Activity calendar and day sheets (`scheduledIn()`); they count as spent only once added, though the left-in-hand sum and the daily allowance already keep money for them.

## Monthly plan

`MonthlyPlan` splits a salary into lines with two sets of amounts, Plan A and Plan B, one of them active. Savings lines are targets, not spending. The Budget tab compares each line with what was spent in the chosen month.

## Where the code is

| File | What it does |
|---|---|
| `src/lib/period.ts` | `handStats`, `comingRepeats`, `activePeriod`, `effectiveLines` (balance-following amounts), `periodStats` (spent, left, per day, today's allowance). |
| `src/lib/calc.ts` | `lineSpending`, `balances`, totals. |
| `src/views/Budget.tsx` | The tab. Editors in `src/views/budget/`. |

Tests: `src/lib/period.test.ts`, `src/lib/calc.test.ts`.
