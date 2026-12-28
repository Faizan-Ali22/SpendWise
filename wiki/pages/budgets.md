---
title: Budgets
category: systems
summary: Period budgets (until payday), lines, balance-following totals, the daily allowance, and the monthly A/B plan.
sources:
  - src/lib/period.ts, src/lib/calc.ts, src/views/Budget.tsx (2026-12-16)
  - src/lib/period.ts, src/lib/calc.ts, src/views/budget/PlanSum.tsx (2026-12-28)
related:
  - architecture-overview
  - repeating-entries
updated: 2026-12-28
---

# Budgets

SpendWise has two kinds of budget, both on the Budget tab. The words used here are defined in [GLOSSARY.md](../../GLOSSARY.md).

## Period budgets (`src/lib/period.ts`)

- `activePeriod()` picks the period covering today, else the next upcoming one, else the last one.
- A period follows the live balance unless `fixedTotal` is set: total = everything owned now + already spent in the period - buffer (default 500). Fixed bills and lines marked `keep` stay as set; the other lines share the rest in proportion to their set amounts.
- Today's allowance is fixed at the start of the day, so spending today doesn't change it.
- The Budget tab and the budget editor both show this one daily amount (`todayAllowance`). `perDay` (what is left after bills, divided by days left) also counts today's spending, so it drops while you spend; no screen shows it as "a day" while a period is running.
- Lines cover categories; a parent category covers its subcategories. Each expense counts toward the first line that covers its category, or the catch-all line if none does (`lineSpending()` in `src/lib/calc.ts`). Transfers, income and adjustments never count.
- Fixed bills are reserved up front: what is left on them (`reserved`) is taken out before the per-day amount, and they're not part of the daily allowance.
- Home warns when your total drops under the minimum emergency, and the entry editor asks before saving an expense that would take you under it.
- Repeating entries that haven't been added yet show as planned on the Activity calendar and day sheets (`scheduledIn()`); they count as spent only once added, though the daily allowance already keeps money for them.

## Monthly plan

`MonthlyPlan` splits a salary into lines with two sets of amounts, Plan A and Plan B, one of them active. The Budget tab shows it as one sum (`planSum()` in `src/lib/calc.ts`, drawn by `src/views/budget/PlanSum.tsx`): salary, minus each ticked expense, equals **left in hand**; the savings goal comes off after that. Faizan asked for this on 2026-12-28 because he couldn't tell what the plan left him with.

- The sum uses planned amounts only. Under each expense, a small line and bar compare it with what was spent in the chosen month.
- Unticking an expense (`PlanLine.skip`) takes it out of the sum, in both plans, and is saved with the plan.
- The plan and the period budget are separate: the plan is about a month's salary, the period budget about the money you have now.

## The old set-aside list

PR #46 put a left-in-hand sum and a set-aside list at the top of the tab. Faizan meant the monthly plan, so the sum moved there. `AppData.setAside` stays so nothing already on the list is lost: `src/views/budget/SetAsideList.tsx` shows it only while it has items, with Paid (opens New entry filled in; the saved entry is marked `planned`) and remove. In a budget that follows the balance, the daily allowance leaves out that list and repeating expenses due before the budget ends (`comingRepeats()`), as well as unpaid bills.

## Where the code is

| File | What it does |
|---|---|
| `src/lib/period.ts` | `comingRepeats`, `activePeriod`, `effectiveLines` (balance-following amounts), `periodStats` (spent, left, per day, today's allowance). |
| `src/lib/calc.ts` | `lineSpending`, `balances`, `planSum`, totals. |
| `src/views/Budget.tsx` | The tab. Editors in `src/views/budget/`. |

Tests: `src/lib/period.test.ts`, `src/lib/calc.test.ts`.
