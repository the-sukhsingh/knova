# Design System & Taste Guidelines (Fanout / Hallmark Standard)

<!-- Derived from user feedback and Fanout course reference screenshots -->

## 1. Core Visual Principles
- **Quiet Chrome, Rich Content:** The navigation, sidebars, borders, and header must stay restrained and calm in tinted neutrals (graphite/zinc). Color and richness live exclusively in educational diagrams, interactive code runners, and formula illustrations.
- **Free-Flowing Content:** Core explanations, text, and derivations flow freely on the clean reading page background without an enclosing card or box border, matching the Hallmark/Fanout reader standard.
- **Off-White / Zinc-50 Interactive Widget Panels:** Isolated interactive diagrams, hardware decoders, and self-checks are framed in calm, light off-white panels (`bg-[#fafafa] dark:bg-[#18181b]/70 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-5 md:p-6`).
- **No AI Slop:** Strictly NO neon glows, NO purple-to-blue gradients, NO shiny blobs, NO uppercase tracked small caps, NO decorative emoji headers. Everything is deliberate, calm, and purposeful.
- **Nested Radii Hierarchy:** Outer container `rounded-2xl` (16px), inner cards/panels `rounded-xl` (12px), buttons/inputs `rounded-lg` (8px).

## 2. Typography
- **Families:** Clean sans-serif for UI, interface headers, and explanations (`Geist Sans`, `Inter`, or system-ui). Monospace (`Geist Mono`, `JetBrains Mono`) for assembly mnemonics, hex memory addresses, opcodes, and register names.
- **Weights:** 400 (regular body text), 500 (medium labels, table headers), 600 (chapter titles, section headings). Never 800 or 900 bold headings.
- **Hierarchy:**
  - Chapter Title: `text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mb-3`
  - Subtitle: `text-base text-zinc-600 dark:text-zinc-400 leading-relaxed mb-6`
  - Section Heading: `text-xl font-semibold text-zinc-900 dark:text-zinc-100 mt-8 mb-4`
  - Body Text: `text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300`

## 3. Topbar & Navigation
- **Header:** Quiet hairline border at bottom (`border-b border-zinc-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur`).
- **Breadcrumbs:** `Course Name / Active Module / Active Chapter` with clean subtle divider `/`.
- **User Profile Pill:** Top right pill showing `user@email · Plan` or user avatar with clean border.
- **Presence Indicator:** Subtle pill at bottom right of viewport: `🟢 70 recently active`.

## 4. Chapter Reader & Progress Ribbon
- **Back Navigation:** `<- Course Name` with subtle left arrow.
- **Action Bar:** `Download notes v` dropdown on top right.
- **Step-by-Step Progress Ribbon:**
  - "Step X of Y · Step Title" on left, "X of Y completed" on right.
  - Discrete segmented pill indicators across the top of the chapter: `1 Title`, `2 Title`, `3 Title`, showing active progress.
- **Bottom Navigation Bar:**
  - Fixed or sticky footer with `<- Back`, `O Mark step complete`, `Next ->` (high-contrast primary pill button).

## 5. Technical Illustrations & Animated Simulators
- **Minimalist Vector Aesthetics:** Thin 1.5px lines, clear geometric boxes with rounded corners, subtle muted neutral fills, and crisp monospace labels.
- **Animated Dataflow:** Clear animated pulses traveling along bus paths showing Opcode Fetch, Memory Read/Write, and Register Transfers.
- **Real-time Pedagogical Controls:** Every simulator must provide `Play`, `Pause`, `Step Forward`, `Step Back`, and `Reset` controls with an active step indicator explaining *what each phase is built for*.
