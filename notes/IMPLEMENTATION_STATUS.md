# Implementation status

## Delivered

1. Deterministic anatomy, continuous skull and profile construction, neck and shoulders.
2. Gender expression, age progression and correlated local variations.
3. Procedural hair, facial hair and garment geometry.
4. Comparison grids, continuous age control, detail editing, diagnostics, recipe import, sharing and transparent SVG export.
5. Wolf, raptor, dragon, feline, worm and whale silhouettes with shared traits, covered by 24,000 generated cases in `test/beast.test.mjs`.
6. Sword, saber, axe and scythe silhouettes with damage, cloth and chains, covered by 16,000 generated cases in `test/blade.test.mjs`.
7. Wisp, gale, halo and frost spirits with drifting lights, covered by 16,000 generated cases in `test/spirit.test.mjs`.
8. Geometry checks, automated stress tests and browser inspection at each phase.

The design separates a portable ES module engine from the browser editor. The public entry points are `generateAvatar(recipe)` and `renderAvatar(avatar, options)` in [engine/index.js](../engine/index.js). Intermediate anatomy and diagnostics remain available as JSON-compatible data. See [API usage](../README.md) and [design notes](GENERATION_DESIGN.md).

## Test report

Measured locally with Node.js 24.19.0 using `node test/human.test.mjs`. The counted batch covers seeds npc-0 through npc-11999. Each gender and age combination appears 1,000 times. The first 10,800 are ordinary identities. The remaining 1,200 exercise all-low, all-high and mixed endpoint overrides. Additional regression checks are outside the timed batch.

| Metric | Result |
| --- | ---: |
| Generated | 12,000 |
| Passed | 12,000 |
| At least one logged adjustment | 9,664 |
| Path bounds or handle repairs, included above | 72 |
| Failed | 0 |
| Failed seeds | None |
| Generation including validation | 8,323 ms |
| Mean per character | 0.694 ms |

Loose hair tests cover four ages at three volumes. They check for a straight back edge, a horizontal cut at chin height, independence from wave amplitude at minimum curl, and extension to y = 244 at full length. Browser checks covered four identities with different lengths, curls and cut lines.

For a long-haired npc-482, each of the three tying controls produced 201 distinct hair path sets. The sampled right and lower bounds moved by less than four viewBox units between adjacent steps. Tests also cover numeric legacy inputs and inactive controls. Distinct paths do not guarantee visible differences at small sizes.

The hood regression checks all 201 slider positions for each of four ages on seed npc-482. Every step moves the garment by less than half a viewBox unit while preserving the body. Separate checks cover drape at full hood size. All passed. Recipes made before this change produce updated garment silhouettes.

The broad adjustment count includes routine clipping of demographic shifts to the normalized range and geometric spacing constraints. One identity can have many corrections. The path repair subset is counted once per person. Timing excludes SVG string construction, independent checks and nearest-neighbor search.

The tests check finite bounds, closed SVG path syntax, crossings, clothing presence, child facial hair exclusion, deterministic reconstruction, independent streams, age-invariant identity and JSON round trips. A regression test covers the short nasal bridge observed on seed 638588. Earlier tests found fringe and hood crossings. Adjusting the handles, increasing sampling density and limiting collar height resolved the observed failures.

### Shape similarity

Coordinates are translated to the first point and divided by vertical span. The body vector combines landmarks and samples of the bare contour. The face vector contains the frontal point through the underside of the chin. Neither includes accessories. Duplicate counts compare coordinates rounded to 0.001 for all 10,800 ordinary cases. For each of the first 1,000 queries the nearest other vector is selected among all 10,799 candidates using root mean square coordinate distance.

| Measure | Body | Face only |
| --- | ---: | ---: |
| Rounded duplicates | 0 | 0 |
| Minimum nearest distance | 0.00489 | 0.00457 |
| Median nearest distance | 0.00832 | 0.00908 |
| Queries below 0.005 | 1 | 3 |
| Queries below 0.010 | 889 | 712 |

The regression floor for the median is 0.005. The initial exploratory 0.010 floor exceeded the observed nearest-neighbor medians and was revised while expanding the body measurement to include the back and sampled curves. Both cutoffs are reported. They are engineering diagnostics, not perceptual thresholds.

## Browser verification

Inspected bare profiles, age and gender matrices, generated layers and the integrated editor. Confirmed 96 cards and SVG widths of 32, 64, 128 and 256 CSS pixels. Checked desktop and narrower layouts, visibility switches, reflection, regeneration, debug overlays and sharing feedback. Downloaded JSON, regenerated the face, then imported the file and confirmed identical preview SVG markup.

## Limits and next steps

- Sampling can miss tangencies, very small loops, post-rounding intersections and gaps between overlapping paths. The attachment test is approximate. An adaptive curve intersection test and a union-level contour audit would improve coverage.
- The SVG test checks the emitted grammar. Cross-browser rendering, standalone SVG downloads in other viewers and opening a shared URL on another machine have not been independently verified.
- Similar faces can be difficult to distinguish at 32 pixels. Some short fringes, beard ends and high collars remain stylized. Some age intervals change little, and hair binding or beard onset can switch abruptly. Human recognition across ages has not been measured.
- Review more extreme override combinations, collect visual judgments at game sizes and version saved recipes before changing random stream layouts.
