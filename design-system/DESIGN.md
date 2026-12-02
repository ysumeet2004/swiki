# Swiki Design System (v2)

## 1. Context and goals
Students upload resumes for a score and book paid, fixed-length mock interviews with experts; experts register, receive requests, and schedule sessions.
Intent: **a confident, friendly, outlined interface — ink lines and hard shadows on white paper, with lime and lavender used as fills — that makes scores and bookings feel concrete and trustworthy.**
Product patterns come from the competitor research; the visual language comes from `resources/` (see RESEARCH.md).

## 2. Tokens and foundations
Source of truth: `tokens.css` / `tokens.json`. Components must use semantic role tokens (`--surface`, `--text`, `--accent`…), not raw hex.

**Color**
| Role | Token | Use | Contrast |
|---|---|---|---|
| Ink | `--color-ink` #121212 | text, every outline, hard shadows, primary button | 18.7:1 white on ink |
| Paper | `--surface-page` #FFFFFF | page background (white, as in all four references) | — |
| White / Cream | `--surface` / `--surface-alt` | cards; cream for secondary cards and the nav pill | muted text 7.7 / 6.2:1 |
| Lime | `--accent` #C6F36B | highlight boxes, selected states, stat tiles, primary tile | ink on lime 14.7:1 |
| Lavender | `--accent-2` #B8A5FF | secondary tiles, illustration fills, secondary CTA | ink on lavender 8.8:1 |
| Lavender 700 | `--focus-ring` #5B3FD6 | focus ring, links, info | 6.3:1 on paper |
| Butter | `--color-butter` | discount/"new" tags, sign-up pill | ink 16:1 |

- Lime and lavender **must** only be fills behind ink text, or shapes with an ink outline. Lime on white is 1.3:1, so it must never be used as text, an icon or an unbordered bar.
- Semantic success/warning/danger fg ≥ 5:1 on white only (4.0:1 on cream — must not be used as text on cream); badges use the tinted bg with ink text and a word; never a status dot.
- Score bands: 0–49 `--score-low`, 50–74 `--score-mid`, 75–100 `--score-high`; always shown with the number and a text label.

**Type**: Bricolage Grotesque for display (headings, stat numbers); Figtree for body. Scale 12/14/16/20/24/32, plus 48 for hero and stat numbers only. Headings are weight 600–700 with a −0.01em letter-spacing.

**Spacing** 4/8/12/16/24/32. Card padding 24px; gap between cards 16px; section gap 32px+.

**Shape & depth**: every card and control has a 1.5px ink border (`--border-width`). Radius: chips 8, inputs 14, cards 24, buttons/nav/tabs pill. Depth comes only from hard shadows: cards `--shadow-hard` (0 4px 0 ink), buttons `--shadow-hard-sm`. Blurred drop shadows are not allowed.

## 3. Components
All interactive components define default, hover, focus-visible, active, disabled, loading and error where relevant.
- **Hover**: lift −2px and grow the hard shadow by 2px.
- **Active**: translate +2px with shadow 0 (it "presses into" the page).
- **Focus-visible**: 3px `--focus-ring` outline at a 3px offset.
- **Disabled**: 45% opacity, no shadow, `cursor:not-allowed`.

| Component | Anatomy | Variants / states | Rules |
|---|---|---|---|
| Button | pill, label, optional trailing arrow-in-circle | primary (ink fill, white text), accent (lime fill, ink text), secondary (white, ink outline), danger (danger fill), ghost; sm 36 / md 44 | One primary per view. Loading keeps width and shows a spinner and "Booking…" |
| Nav bar | logo, link row inside a cream pill, "Log in" text, "Sign up" butter pill | active link = ink pill with white text | Collapses to a menu button below 768px |
| Stat tile | icon in circle, label, big number (48 display) | lime, lavender, ink (white text), white | Used for dashboard KPIs: score, sessions, earnings |
| Score ring | outlined ring, band-colored arc, number, "out of 100" and the band word ("Fair") | sm / lg | `role="img"`, aria-label "Resume score 72 out of 100, fair" |
| Sub-score bar | label, value text, outlined pill track, band fill | by band | The track has an ink outline so the fill does not need contrast |
| Fix list item | priority tag, title, why, "Fix →" | high / med / low | Sorted by impact |
| Upload dropzone | dashed ink outline (radius 24), icon, instruction, types, limit | idle, drag-over (lime fill), uploading, error, done | It is a `<button>` / `<label>`; error names the problem |
| Expert card | avatar (outlined circle), name, role @ company, rating pill, tags, price and duration as words ("₹1,499 for 45 minutes"), CTA | default, unavailable | Card isn't a link; CTA "View profile"; long names truncate with a `title` |
| Filter chips | pill chips | default, selected (lime), disabled | `aria-pressed`; opens in a sheet below 768px |
| Slot picker | date chips row, time chips | available, selected (lime + ✓), taken (struck, disabled) | Timezone label always visible |
| Booking summary | lines, divider, total, "Pay ₹X →" | — | Every fee itemised |
| Session ticket | date row, big time (48), duration, expert, perforated divider, code/barcode | upcoming, live (lime), past | Shown on the student dashboard for confirmed bookings |
| Status badge | pill, label (fill colour plus the word) | pending, confirmed, completed, cancelled | Never color alone |
| Data row | outlined pill row: a label and its values in their own cells | default, hover | For earnings and payout tables |
| Request row (expert) | student, topic, time, badge, Accept / Decline | pending, accepted, declined | Decline asks for an optional reason |
| Tabs | underline text tabs or a pill segment | active, inactive | Arrow keys move between tabs |
| Dashboard shell | top bar (search pill, icon buttons, avatar), tabs, bento grid | student, expert | Sidebar ≥ 1024px optional; bottom tabs below 768px |
| Toast / empty / skeleton | | | Toast = ink pill with `role="status"`; empty state = outlined card + one action |

Responsive: bento grid of 1 column below 640px, 2 columns at 640–1023px, 3–4 columns at 1024px and up; max width 1200px. The hard shadow shrinks to 0 3px 0 below 640px.

## 4. Accessibility (WCAG 2.2 AA) — testable criteria
- Text contrast ≥ 4.5:1 (large ≥ 3:1); every pair in the color table is measured.
- Component boundaries ≥ 3:1. The ink outline satisfies this on all surfaces; lime/lavender alone do not.
- Every interactive element is keyboard-reachable with a visible 3px lavender-700 focus ring.
- Touch targets ≥ 24px (target 44px).
- Status and score are never conveyed by color alone.
- Inputs have visible labels; errors are linked via `aria-describedby`.
- Under `prefers-reduced-motion`, there is no lift/press translation and no skeleton shimmer.

## 5. Content and tone
Confident, encouraging, specific. Short plain headings, no highlighted words ("Know your resume score before recruiters do").
- Do: "Add measurable results to 3 bullet points."
- Don't: "Your resume is bad."
- Buttons are verbs, with an optional arrow: "Upload resume →", "Book session", "Accept request". Avoid "Submit" and "Click here".
- Prices always show currency and duration: "₹1,499 for 45 minutes". Times show the timezone: "11:00 IST".

## 6. Anti-patterns
- Blurred or soft drop shadows; borderless cards; square buttons.
- Lime or lavender text, icons or thin lines on light backgrounds.
- A highlighted or italic word inside a heading, middle-dot meta strings, status dots, eyebrows or tracked capitals, or more than one primary (ink) button per view.
- Mixing radius values on one card (e.g. a 24px card with 4px chips).
- A score without its band label and sub-scores; hidden fees; slots without a timezone.

**Migration from v1** (indigo): replace `--color-brand-*` with `--color-ink` for primary actions and `--accent` for selected states; swap `--shadow-sm/md` for `--shadow-hard*`; add `border: var(--border-width) solid var(--border)` to cards, inputs and chips; change button radius to `--radius-pill`.

## 7. QA checklist
- [ ] Only tokens used (no raw colors/spacing/shadows)
- [ ] Every card and control has an ink outline and a hard shadow (no blur)
- [ ] Lime/lavender only appear as fills with ink text or an ink outline
- [ ] All states implemented: hover lift, active press, focus ring, disabled, loading, error
- [ ] Contrast verified for each new text/background pair
- [ ] Full keyboard pass; focus is visible on ink, lime and cream surfaces
- [ ] Checked at 375, 768 and 1280 widths with long labels and empty states
- [ ] Reduced motion respected

## Changes from the build (v2.1, Hallmark pass)

- Status badges carry the word on a tinted fill; the coloured dot is gone.
- Meta strings use commas and words, never middle dots.
- Headings have no highlighted word.
- Arrows sit in their own `.btn-icon` circle, never glued to link text.
- One icon library: Hugeicons.
- Animated numbers (CountUp) and headings (BlurText) stay readable with scripting off and under reduced motion.
