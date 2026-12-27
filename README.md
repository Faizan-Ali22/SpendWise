# SpendWise

A private, fast expense tracker with a glassy bento-grid interface. Log expenses, income and transfers day to day, see where your money goes each month, and keep a budget until your next payday.

**Live:** https://faizan-ali22.github.io/SpendWise/

## Features

- **Add in seconds:** tactile keypad, category chips with subcategories, and smart suggestions from your past notes (tap one to fill the category, account and amount).
- **Quick-add:** one-tap buttons on Home for things you log often.
- **Accounts:** bank, wallet, cash and savings. Transfers move money between your own accounts and never count as spending. "Match" an account to its real balance with a labeled adjustment that stays out of your stats.
- **Monthly stats:** donut chart with drill-down into subcategories, change vs last month, spending per day, fixed vs everyday split.
- **Left in hand:** set aside expenses you haven't paid yet and see what is left of your money after them.
- **Budget until payday:** a budget for any date range, with fixed bills kept aside and a daily allowance that updates as you spend.
- **Monthly plan:** two plans side by side (A/B) against your salary, with planned vs actual per line.
- **Repeating entries:** weekly or monthly bills are added automatically on the day.
- **Backup:** export and import JSON, export CSV.

## Privacy

All data stays in your browser's local storage on your device, and no personal data is stored in this repository. Back up from **Settings → Back up (JSON)** now and then.

### Sync across devices (optional)

**Settings → Sync across devices → Create a code** gives a 16-character code. Enter it on any other phone or browser with **I have a code** to share the same entries; there is no limit on devices.

- The storage address and the encryption key are both derived from the code (PBKDF2-SHA256), so the code is the only secret.
- Data is gzip-compressed and encrypted with AES-256-GCM in the browser before upload. The storage service ([textdb.dev](https://textdb.dev)) only sees ciphertext.
- Each item is merged by its last edit time, deletions included, so edits made on different devices are combined instead of overwritten.
- Every device keeps its own full copy, so the app keeps working offline and nothing is lost if the service is down.
- Anyone with the code can read and change the entries, so keep it private.

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4 and Framer Motion. Deployed to GitHub Pages by the workflow in `.github/workflows/deploy.yml` on every push to `main`.

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```
