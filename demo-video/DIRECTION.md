# Direction: "The margin note that wins"

Film: product demo for Knova (Track 01, Test Something Real) and the Flagsmith agent skill (Track 04). English only, 1920x1080, 30 fps, about 2:50. Platform: Toggle Wars hackathon submission.
Narration: Sarvam `bulbul:v4-flash`, speaker `kalpit_en_edtech`, pace 1.0. Captions burned in. Timings come from `assets/vo/manifest.json`; `make-plan.mjs` lays shots and sound out from them.
Domain shown: every `localhost` URL is rewritten to `knova.sukhjitsingh.tech` during capture.

## 1. What the judges asked for (wemakedevs.org/hackathons/flagsmith)
- Demo video must show the problem, what was built and how Flagsmith fits → hook (problem), product flow (built), flag + experiment + rollout chapters (Flagsmith).
- Track 01: a clear hypothesis, versions behind a flag, a metric from real events, results you can explain. Simulated traffic allowed → `scripts/simulate-traffic.mjs` (seeded), labelled "Simulated traffic" on screen and in narration.
- Track 04: an agent skill → closing chapter on `.agents/skills/flagsmith` with its safety workflow.

## 2. Product feel
- Who: university students reading course notes; editors reviewing reader rewrites.
- Feel: calm, literate, quietly confident. A study desk, not a dashboard.
- Design language (repo style): sage canvas `#f5f6f2`, paper `#fdfefb`, ink `#202820`, moss accent `#365b42`, Instrument Serif display with Inter text. Pen-nib mark.
- Motifs from the product: the **struck-through original / highlighted rewrite**, the **pen nib**, the **trial bar** (share of readers), the **quick check** answer.

## 3. Directions considered
| | A. Margin note (chosen) | B. Lab report | C. Night study |
|---|---|---|---|
| Axis | Editorial paper | Scientific charts | Dark, cinematic |
| Why not | — | Hides the reading experience behind numbers | Fights the product's light sage design |
A wins because the product *is* a page that gets corrected; the film keeps everything on paper, in the product's own palette and type.

## 4. Signature devices (because the product has X, we use Y)
1. Because edits are strikes and highlights, the hook shows a real 8085 paragraph being struck and rewritten in place, word by word.
2. Because the brand mark is a pen nib, chapter cards are drawn with a nib stroke that underlines the serif title.
3. Because rollout is a share of readers, the experiment explainer splits a field of 100 reader dots into two halves that fill at the measured pass rates (42.4% vs 46.2%).
4. Because the product is a browser app, every feature shot is a real recording in a paper browser window at `knova.sukhjitsingh.tech`, with a slow camera push to the interaction.
5. Because the skill is a file, the skill chapter is a typed `SKILL.md` page with its production-safety table highlighted.
Not reused from the previous film (kiroween "Receipt Pop"): no iris wipes, no stickers, no confetti, no hard offset shadows. Transitions here are paper slides and cross-fades with a soft blur.

## 5. Frame design system
- 1920x1080, 30 fps. Captions in a band y 960–1040, Inter 34 px on a paper pill. Important content above y 940.
- Browser window 1560x880 at (180, 52) on canvas, radius 22, layered soft shadow; title bar shows the URL in Inter 20 px.
- Recordings: 1280x720 CSS px upscaled to 1920 (UI text ≈ 1.5x), shown at 0.81 scale, camera 1.0–1.5x.
- Type: Instrument Serif 84–180 px for titles, Inter 400/500 for text, JetBrains Mono for code.
- Motion: power3.out entrances 0.6–0.9 s; slides 0.7 s power2.inOut; reduced decoration.
- Palette: canvas `#f5f6f2`, paper `#fdfefb`, ink `#202820`, muted `#7a8577`, rule `#dbe0d6`, moss `#365b42`, rose `#e7a3a3`, mint `#cfe8d6`.

## 6. Shot table
| # | Shot | Hero | Picture and action | Narration | Sound |
|---|---|---|---|---|---|
| 1 | hook | Dense paragraph | Original 8085 paragraph on paper; phrase struck, rewrite typed in | c01 c02 | pen scratch (sweep), typing |
| 2 | title | Knova wordmark | Nib draws underline under "Knova"; tagline | c03 | whoosh, ding |
| 3 | k_home | Landing page | Hero, scroll to library | c04 | whoosh |
| 4 | k_course | Course page | Click subject, curriculum | c05 | click |
| 5 | k_chapter | Chapter reader | Serif heading, rendered math | c06 | — |
| 6 | k_community | Community edit | Show original, back, vote Yes | c07 | click, pop |
| 7 | k_check | Quick check | Pick answer, Correct | c08 | click, success |
| 8 | k_edit | Edit components | Click paragraph, type rewrite, Done | c09 c10 | typing, success |
| 9 | k_bottom | Chapter end | Yes, Star, Mark as read | c11 | pops |
| 10 | ch_admin | Card "The admin side" | Nib card | — (short) | whoosh |
| 11 | a_patches | Patch inbox | Status tabs, date filter | c12 | click |
| 12 | a_diff | Preview + diff | Split then unified diff | c13 | click |
| 13 | a_rollout | Rollout control | Manual, 50%, save | c14 | toggle, success |
| 14 | exp_card | The experiment | Hypothesis card; 100 dots split by flag | c15 c16 | sweep, pops |
| 15 | a_experiment | Results | Table, chance to win, chart | c17 | pop |
| 16 | a_ship | Ship winner | Roll out button, published | c18 | success |
| 17 | a_settings | Rollout settings | Autonomous on, policy, collapse sidebar | c19 | toggle |
| 18 | skill | Agent skill | SKILL.md page, route table, safety table highlight | c20 c21 c22 | typing, pops |
| 19 | outro | Knova | Wordmark, URL, track labels | c23 | ding-dong |

## 7. Facts on screen
- Experiment numbers from `src/data/simulated-traffic.json` (seed 20261126): 2,412 readers, original 512/1,207 = 42.4%, rewrite 557/1,205 = 46.2%, chance to win 97%.
- All admin patches, authors, votes and stars are simulated and shown with a "Simulated traffic" badge.
- Skill text quoted from `.agents/skills/flagsmith/SKILL.md`.
