# 0004: Dark theme only

- Status: accepted
- Date: 2026-12-14

## Context

The design is a glass look (frosted, layered tiles over a dark animated background) chosen when SpendWise was built. Supporting a light theme would mean a second set of colours for every glass surface, chart and warning, and checking contrast twice.

## Decision

SpendWise ships one dark theme. `index.html` sets `color-scheme: dark` and a dark `theme-color`, and `src/index.css` defines the colours once.

## Consequences

- One set of colours to keep readable; less CSS.
- People who prefer a light screen in daylight don't get one. Adding it later means theme tokens for every surface in `src/index.css` and `src/components/ui.tsx`.
