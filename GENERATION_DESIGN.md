# Generation design

## Identity and development

The generator hashes the string seed, purpose and revision with a 32-bit FNV-style accumulator. Each stream advances a Mulberry32 state independently. The sum of two independent uniform draws minus one produces a symmetric triangular distribution. Fields remain stable when another stream changes. Adding fields within one group can affect later draws in that group.

The identity contains general morphology, local residuals, expression biases, aging rates and grooming traits. Three independent biases affect the upper face, jaw and frame. Masculine and feminine settings shift their means, while neutral uses the signed biases directly. Immaturity attenuates these effects. The model uses stylized artistic assumptions and has no clinical or demographic calibration.

Representative ages are 7, 21, 42 and 78. Piecewise linear weights model childhood, youth and late adulthood with person-specific timing. Growth changes the relative positions of the brow, nose and chin. Youth reduces soft tissue. Late adulthood moves the head forward, changes the angle of the nose, recedes the mouth and adds submental fullness. Hair loss varies with the identity. Female avatars retain their baseline recession and gradually lose a fraction of hair volume above −0.5. Sparser hair keeps its original volume. Age never enters a random stream key. The same signed residual therefore persists as anatomy develops. Override values replace adjusted fields before clamping.

## Profile construction

The left-facing coordinate system has positive y downward. An ellipse defines the skull frame. Posture moves its center relative to the shoulders. Size and aspect affect its radii, while projection shifts the facial plane. Related traits contribute to multiple regions, including strength at the brow, chin, neck and shoulders.

The outline starts at the crown, descends the forehead to the nasal root, follows the nose and lips to the chin, crosses the underside of the jaw and runs down the neck. The chest and shoulder form a horizontal crop at y = 244. The back, nape and occiput return to the crown. Cubic handles provide horizontal tangents at the crown and underside of the chin, vertical tangents at facial extrema and a shared tangent across the nasal bridge. Additional landmarks such as the glabella and orbit are sampled on the resulting curves.

Nose projection and length are separate. Bridge displacement is limited by the available horizontal run, and its tangent scales with root-to-tip height. The tip controls its own descent and radius. Lip balance offsets both thickness and depth. Chin depth depends on the mouth plane and mandible. Jaw pitch, softness and age move the transition to the throat. Minimum spacings guard short faces and thick necks.

## Additional boundaries

Hair follows an angular interval on the skull. Recession, exposure and volume change the start of that interval. A varying radial envelope supports a series of cubic lobes. Directed tufts extend along local tangents according to lift, grooming and curl. Frontal locks descend according to flow and fringe length. Loose lengths start at the widest part of the skull. Length interpolates from the crown's side to the chin landmark and then to the shoulder crop. Volume controls width. Both edges follow the same displacement curve with matching derivatives. A gradual sweep follows the flow parameter and allows the hair to spread over the shoulder. Setting curl to its minimum removes periodic displacement, crown lobes and stray spikes. A separate bottom strip keeps individual tips clear of the waves. Evenness reduces tip variation to zero and levels the fringe. The sides roll into the cut with rounded corners. With sufficient length and volume, a boolean preference enables tying. The binding slides along the rear skull. The gathered fraction contracts the loose locks toward the nape and scales the bundle radius by its square root. Tension compresses the crown and shortens the tail by a quadratic factor as its ends wind into the bun. An independent tail stream preserves the same flow when the last loose lock disappears. Very low volume removes hair.

Facial hair has a maturity and density gate. Local growth values and a common connectivity bias enable four regions near the upper lip, chin, lower jaw and side of the face. Neighboring chin and cheek growth can share a fill. The garment uses neck and shoulder landmarks to set the collar, shoulder padding and a possible folded hood. All layer boundaries are computed at generation time.

The garment maps `hood` continuously from −1 (collar alone) through 0 (a shallow fold) to 1 (a full hood resting on the back). The fold extends along the available shoulder width. A short return curve forms a fabric edge above the shoulder. The separate `drape` value lowers the edge and steepens the fall from the neck. Its influence vanishes at minimum hood size.

## Beasts

Each beast type defines a closed list of outline points, with corners marked explicitly. Smooth points take their tangent from both neighbors, and handle lengths scale with the adjacent segment. Ears, crest feathers and horns are separate pointed shapes rooted inside the head. Fur, feathers and dorsal spines are individual tufts placed along a range of the finished outline, so they follow every change to the head and neck. Tufts overlap as separate paths, which avoids crossings within a single jagged contour. Their bases turn halfway toward the sweep direction to keep both sides apart, and they are flattened at the common y = 244 crop. Pitch rotates and size scales the whole head around the top of the neck, while the lower jaw turns separately around the corner of the mouth. Two traits each select one of three equally likely forms for the crest and coat, so individuals differ in structure as well as proportion. Figures that exceed the viewBox shrink toward the bottom center, which keeps long tips intact.

The worm replaces the head and neck outline with a tube around a spine, which is traced from a heading that changes smoothly between a few key angles. Each pose supplies its own keys. The change between two keys is limited by the thickness of the trunk, so bends stay wider than the body, and outline points that bunch up inside a bend are skipped. The rings bulge between narrow joints, and slits cut into the body mark each joint. The maw is a tilted disk at the end of the spine, with a toothed hole cut out using the even-odd rule. Mouthparts are rooted on its rim and follow the heading of the spine.

## Blades

A weapon is drawn upright in local coordinates, tilted as a whole, then centered and shrunk if needed. Each type supplies two functions for its cutting edge and its back, which share the interval from base to tip. Chips and fractures use this interval and work for every type. Chips replace part of the edge with sharp notches. A fracture cuts the outline along a zigzag, and the remainder becomes a shard moved toward the tip. Chip positions and shard rotation use a separate stream tied to the `wear` revision. Cloth and chains follow a waving line whose direction compensates for the tilt.

Holes belong to the path they pierce and are cut out with the even-odd rule. Other paths can still cover them, so grips and blades stop short of the eye in the guard. Crossing checks cover outer contours only.

## Spirits

Flames, wind bands and broken rings are strips of varying half-width along a parametric curve. Frost uses only straight-edged polygons to contrast with them. The body is the core, the widest wind band or a block of ice. Eyes are holes in the body, so strands of a wisp start on the side opposite to them. Lights come from a separate stream of candidate positions. Candidates inside or close to another shape are skipped, which means that moving a strand can also move some lights. Fading narrows the strands without changing their curves.

## Validation and output

The generator checks anatomical order, finite control coordinates and viewBox limits. The convex hull property bounds a cubic when its controls and endpoints are in bounds. Each closed path is flattened with 12 intervals per cubic. An ordered sweep compares segments with overlapping vertical ranges for strict crossings. The repair pass shortens the offending handles to the endpoints. A persistently invalid accessory path is discarded and logged. An invalid body raises an error. No substitute character is used.

A sampled point of each accessory must lie within the body or a previously accepted path of its own layer, unless the path is marked `free`. Blade and spirit parts use this mark so that shards, chains and lights can float. Different paths intentionally overlap. The exported SVG uses separate closed paths, a common fill and an optional horizontal reflection. This preserves editable geometry and avoids polygon union dependencies. Numerical serialization rounds coordinates to three decimal places. Debug overlays are generated separately from the same geometry.
