# 0006: UI rules for a phone held in one hand

- Status: accepted
- Date: 2026-12-16

## Context

SpendWise is used mostly on a phone, often while paying. The December UI review found the same problems in many places: two different daily numbers on different screens, buttons smaller than a fingertip, 10 and 11 px text, faint grey text that was hard to read on the glass, and errors shown in a pop-up far from the field.

## Decision

Every screen follows the rules in `wiki/pages/ui-rules.md`: one daily amount (`todayAllowance`) everywhere, tap targets at least 44 px, text at least 12 px, errors next to the button that caused them, one alert at a time, and keyboard and screen reader support for anything tappable.

## Consequences

- A new screen or button has a checklist to meet, and a reviewer can point to it.
- Some screens are a little taller than before, because bigger buttons and text take room.
- The dock labels are the one place text is 11 px, so five tabs fit on a 320 px screen.
