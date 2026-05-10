# PROTEIN HULK Design Brief

## Visual Direction

Premium, minimal drink ordering app with member scheduling layer. Cream + green + dark green aesthetic. Additive feature design — no existing screens redesigned.

## Color Palette (OKLCH)

| Token | OKLCH | RGB (Approx) | Purpose |
|-------|-------|--------------|---------|
| `background` | `0.95 0.03 85` | #F5EDD8 | Page base (cream) |
| `foreground` | `0.28 0.07 145` | #2C3E2D | Text (dark brown) |
| `card` | `1 0 0` | #FFFFFF | Card surfaces |
| `primary` | `0.56 0.12 145` | #3F8F57 | Brand green (CTA, highlights) |
| `secondary` | `0.93 0.03 85` | #F0F0F0 | Light neutral |
| `muted` | `0.93 0.02 85` | #F0F0F0 | Disabled, secondary text |
| `destructive` | `0.577 0.245 27.325` | #D32F2F | Cancel, error states |
| `warning` | `0.75 0.15 65` | #D4AF37 | Reminder banners (new) |
| `success` | `0.65 0.18 145` | #4CAF50 | Confirmation actions (new) |
| `border` | `0.88 0.03 85` | #E8E8E8 | Subtle dividers |
| `surface-subtle` | `0.97 0.02 85` | #F8F8F8 | Calendar/slot backgrounds |
| `surface-hover` | `0.92 0.03 85` | #ECECEC | Hover states for interactive elements |

## Typography

**Font**: Poppins (400, 500, 600, 700, 800, 900)
**Hierarchy**: Display (28–32px, 700), Heading (20px, 600), Body (16px, 400), Caption (12px, 500)

## Structural Zones

| Zone | Background | Border | Treatment |
|------|------------|--------|-----------|
| Header | `background` | bottom `1px solid border` | Clean divider |
| Content | `background` | none | Full bleed |
| Cards | `card` | `1px solid border` | Rounded 1rem, soft shadow |
| Modals | `card` overlay | `1px solid border` | Centered, drop shadow |
| Reminder Banner | `warning/10%` | `4px solid warning` (left) | Dismissible, action buttons |

## Scheduling UI Components

### Calendar Picker Modal
- Month grid: 7 columns, available days in `surface-subtle`, selected in `primary`, disabled (past dates) in `muted`
- Time slots: 3–4 slots (Morning/Afternoon/Evening), unselected in `surface-subtle`, selected in `primary`
- Confirm button: `primary` with `primary-foreground`
- Modal backdrop: Transparent black overlay (80% opacity)

### Reminder Notification Banner
- Background: `warning` color at reduced opacity (~10% blend)
- Left border: `4px solid warning`
- Content: Drink name (bold), countdown timer (medium), Pick up message (caption)
- Actions: Side-by-side buttons — "Cancel Order" (destructive) and "Confirm Pickup" (primary)
- Dismissible via X icon (optional) or by action

### Scheduled Orders Card
- Header: Pickup time (bold), Status badge (Pending/Confirmed/Ready)
- Items list: Drink name, quantity, separator lines
- Footer: Two buttons — "View Details" (secondary) and "Cancel" (destructive)
- Card shadows: Consistent `shadow-card` from system

## Spatial Composition

- **Padding**: 16px body, 4px grid gaps
- **Border radius**: 1rem cards, 8px buttons, 4px calendar cells
- **Shadows**: `0 4px 20px rgba(31,61,43,0.10)` for cards
- **Density**: Compact but breathing — 8px minimum gaps between interactive elements

## Motion & Interaction

- **Transitions**: 0.2s ease-out for all interactive elements
- **Calendar**: Smooth date navigation, instant selection feedback
- **Reminder banner**: Slide in from top with 0.3s ease-out, auto-dismiss after action
- **Scheduled card**: Hover lift effect (subtle shadow increase)

## Component Patterns

| Pattern | Usage | Tokens |
|---------|-------|--------|
| Primary Button | "Confirm", "Schedule", "Confirm Pickup" | `bg-primary text-primary-foreground` |
| Secondary Button | "Cancel", "Back", "View Details" | `bg-muted text-muted-foreground border` |
| Destructive Button | "Cancel Order", "Delete Scheduled" | `bg-destructive text-destructive-foreground` |
| Banner Alert | Reminder notifications | `bg-warning/10 border-l-4 border-warning` |
| Card Surface | Scheduled order, checkout extension | `bg-card border shadow-card` |

## Member Scheduling Layer

**Entry Point**: Checkout screen — "Schedule for Later" button below "Make Payment"
**Calendar Modal**: Month view + time slot picker, opens on button tap
**Confirmation**: Displays "Scheduled ✓" or returns to payment
**Reminders**: Dismissible in-app banners at 1hr and 30min before pickup
**Management**: "Scheduled Orders" screen showing all upcoming pickups with countdown, cancel, or confirm actions

## Feature Constraints

- Members only — no guest scheduling
- Max 7 days ahead (calendar disabled after)
- Time slots: 3–5 per day (configurable)
- Reminder banners: Auto-dismiss or manual via action
- Cancellation: Allowed until 1hr before pickup

## Out of Scope

- Real notifications (push, SMS) — in-app banner only
- Email confirmations — in-app UI + optional future integration
- Recurring orders — single-order model only
- Location-specific slots — generic time availability

## Accessibility

- Calendar: Full keyboard navigation (arrow keys, Enter to select)
- Reminder banner: High contrast (warning color meets WCAG AA)
- Buttons: 44px min touch target, clear focus rings
- Time slots: Label elements for screen readers

## Differentiation

Scheduling adds **perceived value** for members without adding visual clutter. The premium feel is preserved through minimal design, clear hierarchy, and soft interactions. Reminder banners use warm amber (non-alarming) to feel helpful, not intrusive.
