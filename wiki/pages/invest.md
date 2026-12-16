---
title: Invest
category: systems
summary: The Invest tab: a dated guide to growing money in Pakistan with official sources, a calculator that reads entries on the device, and how to refresh the figures.
sources:
  - src/lib/invest.ts, src/lib/invest-guide.ts, src/views/Invest.tsx (2026-12-16)
  - docs/adr/0007-invest-tab-and-settings-gear.md (2026-12-16)
  - SBP, National Savings, MUFAP, PSX, SECP, FBR pages listed in src/lib/invest-guide.ts (read 2026-12-16)
related:
  - architecture-overview
  - ui-rules
  - decisions
updated: 2026-12-16
---

# Invest

The Invest tab explains ways to grow money in Pakistan for someone starting small, with a source for every figure. It is general information, not personal advice, and says so on the screen. Why it has a dock tab is in [decision 0007](../../docs/adr/0007-invest-tab-and-settings-gear.md).

## What's on the tab

1. **Tip of the day:** one short lesson from `lib/invest-tips.ts`, a new one each day (`tipIndex`), with a Next tip button.
1. **Today's figures:** policy rate and inflation, with the date they were read.
2. **Your month:** money in, money out and left over, scaled to a month from the last 90 days of entries (`monthlyPace`). It needs at least 14 days of entries. Transfers and balance adjustments don't count. Emergency money (`emergencyStatus`) compares everything owned with 3 months of spending.
3. **What it could grow to:** a monthly amount over 1, 3 or 5 years at today's fixed rates (`growth`), with the value in today's prices after inflation. Shares have no fixed rate, so they aren't shown.
4. **If you had started back then:** what Rs 1 lakh became in real Meezan funds over 10 and 5 years (`grownBy`, `neededFor`), and why timing mattered. Past results, not a forecast.
4. **What today means for the years ahead:** SBP's latest outlook and how rates usually affect each option. No stock picks.
4. **A simple order:** become a filer, build emergency money, then invest for the long run. Step 2 is ticked when emergency money is met.
5. **Options:** money market funds, Sarwa Islamic Savings Account, Short Term Savings Certificates, index funds and ETFs, dividend shares, and pension funds (VPS), each with risk, Shariah, minimum, returns, steps, tax and sources. A filter shows Shariah options only.
6. **Scams to avoid** and **Sources**.

## Where it lives

| File | What it holds |
|---|---|
| `lib/invest.ts` | Pure math: `monthlyPace`, `growth`, `emergencyStatus`, `grownBy`, `neededFor`, `isStale`. Tested in `lib/invest.test.ts`. |
| `lib/invest-guide.ts` | All guide text, rates, past results, outlook and sources, with `GUIDE.asOf` as the date they were read. |
| `lib/invest-tips.ts` | The daily tips. Any figure in a tip must match a source in the guide. Tested in `lib/invest-tips.test.ts`. |
| `views/Invest.tsx` | The tab. Loaded on demand from `App.tsx`; the offline worker stores its file. |
| `views/invest/` | The option sheet and the risk and Shariah badges. |

## Privacy

The tab reads entries with `useData()` while it runs and keeps nothing. Never put real balances, entries or amounts in the guide, tests or this wiki: the repository is public. Tests use made-up numbers.

## Refreshing the figures

The tab shows a warning when `GUIDE.asOf` is more than 90 days old (`isStale`). To refresh:

1. Read each source in `lib/invest-guide.ts` again, including the fund manager reports for the past results and SBP's latest statement for the outlook: SBP for the policy rate, PBS or SBP for inflation, National Savings for Sarwa and certificate rates, MUFAP for fund returns, FBR for tax.
2. Update the figures and each source's `read` date, then set `GUIDE.asOf` to that day.
3. Run `npm test`; the guide tests check dates, links and that every rate points to a real option.
