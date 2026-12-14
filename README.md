# SpendWise

A private, fast expense tracker with a glassy bento-grid interface. Log expenses, income and transfers day to day, see where your money goes each month, and keep a budget until your next payday.

**Live:** https://faizan-ali22.github.io/SpendWise/

## Features

- **Add in seconds:** tactile keypad, category chips with subcategories, and smart suggestions from your past notes (tap one to fill the category, account and amount).
- **Quick-add:** one-tap buttons on Home for things you log often.
- **Accounts:** bank, wallet, cash and savings. Transfers move money between your own accounts and never count as spending. "Match" an account to its real balance with a labeled adjustment that stays out of your stats.
- **Monthly stats:** donut chart with drill-down into subcategories, change vs last month, spending per day, fixed vs everyday split.
- **Budget until payday:** a budget for any date range, with fixed bills kept aside and a daily allowance that updates as you spend.
- **Monthly plan:** two plans side by side (A/B) against your salary, with planned vs actual per line.
- **Repeating entries:** weekly or monthly bills are added automatically on the day.
- **Backup:** export and import JSON, export CSV.

## Privacy

All data stays in your browser's local storage on your device. Nothing is sent to a server, and no personal data is stored in this repository. Back up from **Settings → Back up (JSON)** now and then.

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4 and Framer Motion. Deployed to GitHub Pages by the workflow in `.github/workflows/deploy.yml` on every push to `main`.

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```
