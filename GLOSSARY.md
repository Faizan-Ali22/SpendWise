# SpendWise glossary

The words SpendWise uses for money, budgets and sync, as the code and the screens use them. Use these terms in issues, pull requests, tests and the wiki. Code names are in brackets.

## Money and entries

- **Entry** (`Transaction`): one line in Activity. Always has a date, an amount, an account and, except transfers, a category. Avoid "transaction" in text people read.
- **Expense / Income**: money going out of or coming into one of your accounts.
- **Transfer**: money moved between two of your own accounts (`toAccountId`). Never counts as spending or income.
- **Adjustment**: an entry that makes an account match its real balance. Can be negative, and is kept out of stats and budgets.
- **Account**: where money sits (bank, cash, wallet, savings). Archived accounts are hidden and don't count.
- **Spendable** (`Account.spendable`): an account whose money counts toward "Spendable now" on Home. A savings account usually isn't.
- **Spendable now**: the total of spendable accounts. **Total** includes every account that isn't archived.
- **Category**: what an entry was for, expense or income. Can sit inside a parent category (`parentId`); a parent counts its subcategories.
- **Repeating entry** (`Recurring`, "rule" in code comments): a weekly or monthly entry SpendWise adds by itself when it comes due. The entries it adds are **auto-posted entries** with ids `r-<ruleId>-<date>`.
- **Last day of the month**: a monthly repeating entry set to day 31. A month without the chosen day uses its last day.

## Budgets

- **Period budget** (`PeriodBudget`): a budget for a date range you pick, such as "until payday". The one covering today is the **active period**.
- **Line** (`BudgetLine`): one part of a period budget with an amount and the categories it covers.
- **Catch-all line** (`catchAll`): a line for every category no other line covers.
- **Fixed bill** (`fixed`): a line reserved up front, such as rent. It isn't part of the daily allowance.
- **Keep** (`keep`): in a budget that follows the balance, a line that stays at its set amount instead of growing or shrinking with the balance.
- **Follows the balance** (default; `fixedTotal` unset): the budget's total is what you own now, plus what you already spent in the period, minus the minimum emergency. Lines that aren't fixed or kept share it in proportion to their set amounts. **Fixed total** (`fixedTotal: true`) uses the line amounts as set.
- **Set-aside list** (`SetAside`): expenses put aside on the Budget tab on 28 December 2026, before that moved into the monthly plan. Shown under the period budget only while some are left; the daily allowance keeps money for them.
- **Minimum emergency** (`buffer`, default 500): money a balance-based budget leaves out, and the amount Home warns you about when your total drops under it.
- **Daily allowance** (`todayAllowance`): what you can spend today. In a budget that follows the balance it leaves out unpaid bills, repeating expenses due before the budget ends and the set-aside list. Set at the start of the day, so spending today doesn't change it.
- **Monthly plan** (`MonthlyPlan`): a salary split into lines with two versions, **Plan A** and **Plan B** (names can be changed), one of them active. **Savings lines** are targets, not spending.
- **Left in hand** (`planSum`): the monthly plan's salary minus its ticked expenses, using planned amounts. The savings goal comes off after it. An unticked line (`PlanLine.skip`) isn't set aside.

## Sync and safety

- **Sync code**: the 16-character code that links devices. It is the only key: whoever has it can read and change the synced data.
- **Synced copy**: the encrypted data stored on the sync service (see [ADR 0003](docs/adr/0003-textdb-as-sync-store.md)).
- **Stamp**: the time an item was last edited on any device (`collection:id`). The newer stamp wins in a merge.
- **Deletion mark** ("dead" in code): a note that an item was deleted and when, so other devices delete it too. Kept 90 days.
- **Backup**: a JSON file downloaded from Settings. Importing one can **add missing entries** or **replace everything**.
- **Erase this device**: clears SpendWise on one device only; other synced devices keep their data.
