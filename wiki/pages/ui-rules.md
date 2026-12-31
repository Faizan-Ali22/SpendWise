---
title: UI rules
category: architecture
summary: Rules every screen follows (one daily amount, 44 px taps, 12 px text, errors beside the button, one alert, glass depths, keyboard support) and where each lives in code.
sources:
  - src/views/Budget.tsx, src/views/budget/PlanSum.tsx (2026-12-28)
  - src/views/Stats.tsx, src/components/SliceEntries.tsx (2026-12-20)
  - src/index.css, src/components/ui.tsx, src/App.tsx (2026-12-31)
  - src/index.css, src/components/ui.tsx, src/views/Home.tsx, src/components/TxEditor.tsx (2026-12-16)
  - docs/adr/0006-ui-rules-for-small-screens.md (2026-12-16)
related:
  - architecture-overview
  - budgets
  - decisions
updated: 2026-12-31
---

# UI rules

SpendWise is used mostly on a phone, in one hand. These rules came out of the December 2026 UI review (PRs #26 to #35). The reasons are in [decision 0006](../../docs/adr/0006-ui-rules-for-small-screens.md).

## Numbers

- **One daily amount.** The Budget tab and the budget editor both show `todayAllowance` from `src/lib/period.ts`, fixed at the start of the day. Don't show `perDay` as "per day" anywhere; it moves as you spend and disagreed with Home. See [Budgets](budgets.md).
- Money goes through `money()` in `src/lib/format.ts` (whole rupees, sign kept with the amount). Counts go through `plural()` so it says "1 entry", not "1 entries".

- **The monthly plan reads as a sum:** salary, each expense with a minus, set aside in total, left in hand, then the savings goal. "Left in hand" is used only there. The period budget shows days left, the daily amount with what it leaves out, and what was spent.

## Size

- **Taps:** anything tappable is at least 44 by 44 px (`min-h-11`, or `h-11 w-11` for an icon button).
- **Text:** at least 12 px (`text-xs`). The tab labels in the dock are the one exception, at 11 px.
- **Dock:** five tabs and the add button (Home, Activity, add, Stats, Budget, Invest). Settings is the 44 px gear at the top right, so the dock fits a 320 px screen ([decision 0007](../../docs/adr/0007-invest-tab-and-settings-gear.md)).
- `--faint` text in `src/index.css` is 0.58 white, not lower, so it stays readable on the glass. `.tile-label` is 12 px.

## Glass and light

Five depths, back to front. All of it is in `src/index.css`; asked for by Faizan on 2026-12-31.

1. **Ambient light:** `Background` in `src/components/ui.tsx`. Three soft lights every tab shares, plus one layer per tab (`.ambient-home` and so on). A tab's light fades in and settles once, then stops. On phones nothing in the background keeps moving; cards slide over a still light as you scroll.
2. **Cards:** `.glass`. A clear tint, a lit top edge, and a second pane showing 7 px under the card, drawn with `--under-pane` (a box shadow). Leave at least 8 px between stacked cards so it isn't covered.
3. **Panes in a card or sheet:** `.pane`, for a row or box grouped inside one. Don't use a bare `bg-white/[.04]` box.
4. **Floating controls:** `.liquid`, plus `.floating` for the dock and toasts, which have a darker lens so their text stays readable.
5. **Sheets:** `.glass.sheet`. Solid, with their own light painted in, so the screen behind never shows through.

- **No blur on cards on phones.** The light behind them is already soft, so a clear tint looks frosted and scrolling stays smooth. Only the dock, toasts and gear blur.
- **Text stays at 4.5:1 or better** for `--faint` on a card, and `--muted` on a pane or the bare background, at the brightest point of every tab's light. Making a light or the card tint brighter lowers this, so work it out again after a change.
- `prefers-reduced-motion` stops the settling, and `prefers-reduced-transparency` makes cards and the dock solid.

## Messages

- **Errors** show next to the button that caused them, not in a toast: see the inline error above Add in `src/components/TxEditor.tsx`.
- **Home's big number** is everything you own now minus the minimum emergency set on the budget (`bufferOf`). The line under it gives the total with the emergency included, and every account is listed under that, always open, with no fold. Faizan asked for this on 2026-12-16 in place of the daily amount.
- **New entry sheet fits the screen.** The keypad sits in the sheet's footer with Add, so the 0 row and Add never scroll off; only the form above it can scroll on very short phones. The keypad steps aside while the note is being typed. Spacing in `src/index.css` (`.ed-*`) is sized for a phone of about 800px tall, and keys stay 44px or more.
- **New category from New entry.** The category grid ends with a dashed "+ New" tile after every category, never in place of one. It opens `src/components/NewCategorySheet.tsx`, which makes a category of the entry's kind (expense or income), optionally inside a parent, and selects it. While you type the name, `src/lib/emoji.ts` picks an emoji from a word list (English and Roman Urdu) and fills the quick-pick row; picking or typing an emoji yourself stops that. Add words to a group in that file to teach it more. Deleting categories stays in Settings.
- **Stats shows the entries behind a figure.** Tapping a sub category, or a category with no sub categories, opens its entries under the row (`src/components/SliceEntries.tsx`): entry count, days and biggest day, a running-total chart for the month, then every entry by day, oldest first, with the day's amount, its share and the total so far. Each entry shows its time, note (or category name), account and amount, and opens the editor when tapped. A category with sub categories still opens those first. `sliceEntries` in `src/lib/calc.ts` picks the entries the same way `byCategory` adds them up, so the list always matches the row's figure.
- **One alert at a time** on Home, and each can be hidden until the app is opened again. The minimum emergency warning comes before the backup reminder. The Update banner is separate: it sits above every tab and only shows when a new version is ready.
- Toasts are for confirmations ("Saved", with Undo). The toast stack is announced to screen readers (`role="status"`).

## Motion

- Tiles animate in only on a tab's first visit after the app loads (`EntranceCtx` in `src/components/ui.tsx`). `prefers-reduced-motion` turns motion down in `src/index.css`.

## Keyboard and screen readers

- A `Tile` with `onClick` acts as a button: it takes focus and opens with Enter or Space.
- Keyboard focus shows a cyan ring (`:focus-visible` in `src/index.css`); mouse and touch taps don't.
- Icon-only buttons have an `aria-label`. Calendar days are read as dates ("Wednesday 3 December").

## Destructive actions

- Erasing data sits in its own section at the bottom of Settings and asks a second time inside the app.
