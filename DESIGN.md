# Trace — Design System Specification (`DESIGN.md`)

A quiet, precision research workspace anchored in **Architectural Plaster, Deep Carbon, and Verdigris Spruce** (derived directly from the Trace logo).

## Anti-Slop Principles
- **Zero purple/indigo gradients.** No neon glows, no glassmorphism blur soup.
- **Zero fake telemetry or filler cards.** Every number comes from real dataset state.
- **One primary accent only:** Verdigris Spruce (`#0D6B5E` light / `#3DA594` dark).
- **Hairline structure over heavy shadows.** Solid surfaces separated by crisp `1px` borders.
- **Tabular numerals (`tabular-nums`)** for every metric, rating, date, and count.

## Color Tokens

### Light Mode (Architectural Plaster & Spruce)
| Role | Token | Hex |
|---|---|---|
| App Canvas | `--bg-canvas` | `#F2F3F0` |
| Sidebar / Inset | `--bg-inset` | `#EAECE8` |
| Card Surface | `--bg-surface` | `#FFFFFF` |
| Hairline Border | `--border-default` | `#DCE0DB` |
| Strong Border | `--border-strong` | `#C5CBC4` |
| Primary Ink | `--text-primary` | `#141918` |
| Secondary Text | `--text-secondary` | `#535E5B` |
| Muted Label | `--text-muted` | `#7E8A87` |
| Brand Accent | `--accent` | `#0D6B5E` |
| Brand Accent Hover | `--accent-hover` | `#0A544A` |
| Brand Accent Tint | `--accent-tint` | `#E6F2F0` |

### Dark Mode (Architectural Carbon & Spruce)
| Role | Token | Hex |
|---|---|---|
| App Canvas | `--bg-canvas` | `#0D1110` |
| Sidebar / Inset | `--bg-inset` | `#111614` |
| Card Surface | `--bg-surface` | `#161D1B` |
| Hairline Border | `--border-default` | `#242E2B` |
| Strong Border | `--border-strong` | `#34423E` |
| Primary Ink | `--text-primary` | `#EBF0EE` |
| Secondary Text | `--text-secondary` | `#9EACA8` |
| Muted Label | `--text-muted` | `#6F7E7A` |
| Brand Accent | `--accent` | `#3DA594` |
| Brand Accent Hover | `--accent-hover` | `#4EB8A6` |
| Brand Accent Tint | `--accent-tint` | `#162C28` |

### Semantic Status (Desaturated, Print-Grade)
- **Success:** `#1E6B45` on `#E7F3EC`
- **Warning:** `#9A5B13` on `#FBF1E3`
- **Error:** `#9E2A2B` on `#FBEAE9`

## Typography
- **Headings / UI:** `Plus Jakarta Sans` (`-0.025em` tracking on headings)
- **Metrics / Dates / Code:** `JetBrains Mono` (`font-variant-numeric: tabular-nums`)

## Layout & Spacing
- **Sidebar:** Fixed `216px` solid inset rail (`--bg-inset`)
- **Content max-width:** `1040px` (`max-w-5xl`) with generous vertical rhythm (`space-y-7`)
- **Card radius:** `14px` outer, `10px` inner controls, `9999px` pills & primary buttons
