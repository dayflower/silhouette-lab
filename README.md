# Silhouette Lab

A standalone profile avatar editor and a portable, dependency-free SVG generator.

[Try the live demo](https://dayflower.github.io/silhouette-lab/).

Serve the repository root over HTTP so the browser can load ES modules.

```sh
python3 -m http.server 8173 --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8173/). Run the tests with Node.js 24 using `npm test`, which runs every file in `test/` in parallel. To run one, use for example `node test/beast.test.mjs`. No installation or build step is required.

## Using the app

- Select Human, Robot, Beast, Spirit or Weapon (`blade` in recipes) next to the page title. Each category remembers its last edited selection for this session. Robot comparisons show three uses for each seed or three armor levels for the same machine. Beast comparisons show five species for each seed or three coat volumes for the same animal. Spirit comparisons show four kinds for each seed or three stages of fading for the same spirit. Weapon comparisons show four weapons for each seed or three states of damage for the same weapon.
- Enter a master seed and submit to derive 96 portrait seeds. Submitting the unchanged seed picks a new master. The dice button also randomizes it. The small circular arrow rerolls one identity, including its variants in comparison rows.
- Open a card to edit it. The editor works on a separate copy of the selection. For humans, use the age and gender controls to compare a specific identity. The comparison tabs use the first nine seed slots. Horizontal scrolling preserves the comparison order on narrow displays.
- Changes are local to the page. Save JSON or copy a share URL before selecting another portrait. The URL fragment stores generation and rendering settings. Recipients need access to the same application version at the URL's origin.
- JSON includes the input recipe, rendering options and a snapshot of final normalized parameters. Loading edited snapshot values applies them as overrides. Remove the snapshot when editing only the recipe by hand. SVG export omits background and diagnostic overlays.

## Embedding

Copy the entire `engine/` folder. Its modules run in a browser, worker or Node.js without DOM access.

```js
import { generateAvatar, renderAvatar } from './engine/index.js'

const recipe = {
  seed: 'npc-482',
  gender: 'neutral',
  age: 'adult',
  revisions: { hair: 2 },
  overrides: { bridge: 0.35, volume: 0.6 }
}
const avatar = generateAvatar(recipe)
const svg = renderAvatar(avatar, {
  direction: 'left',
  color: '#202124',
  showHair: true,
  showFacialHair: true,
  showClothing: true
})
const saved = JSON.stringify(recipe)
const restored = generateAvatar(JSON.parse(saved))
```

Use string seeds to preserve leading zeros. Defaults are `npc-482`, `neutral`, `adult`, left, #292d34 and all three visible layers. Supported genders are `male`, `neutral` and `female`. Ages are `child`, `young`, `adult`, `elderly` or numeric years from 4 to 95. Colors accept three or six hex digits with a leading #. Render only trusted generator output. Rebuild imported recipes with `generateAvatar`.

Each revision is a numeric stream counter. Increment `hair`, `facialHair` or `clothing` independently. Change `face`, `nose`, `mouth` and `jaw` together to reroll the face while preserving general anatomy. Overrides are absolute values after demographic adjustments. See `groups` in [model.js](engine/model.js) for keys. Inspect `avatar.p` for the actual values. Most range from −1 to 1. Derived age weights range from 0 to 1.

### Loose hair

Turn tying off and use `curl: -1` for straight strands. The `flow` value controls the sweep and `evenness` adjusts the ends from broken tips (−1) to a horizontal cut (1). Try `overrides: { tie: false, curl: -1, flow: 0, hairLength: 0, evenness: 1, fringe: 0.95 }` for a straight bob. Increase `hairLength` to 1 to reach the shoulder crop. Volume influences width, and the nape trait can vary the length of uneven cuts. The new hair geometry changes the appearance of earlier recipes.

### Tied hair

Use `overrides: { hairLength: 1, volume: 0.3, tie: true, tieY: -0.3, gather: 0.6, tension: 0 }` to try a high ponytail. The editor disables tying when length or volume is insufficient and remembers the setting. The three sliders are active when hair is tied.

- `tieY` moves the binding from high (−1) to low (1).
- `gather` varies the fraction gathered from 20% (−1) to 100% (1).
- `tension` progressively winds the free ends into a bun.

`avatar.p.tie` is a boolean preference. Older numeric inputs still use the original threshold of greater than −0.06. Tied silhouettes change with this version of the engine.

### Robots

Omit `kind` or use `human` for existing human recipes. Select `robot` to use the [robot generator](engine/robot.js). The default type is `worker`. The other types are `combat` and `scout`. Legacy `humanoid` recipes load as workers with the original seed and explicit edits.

```js
const machine = generateAvatar({
  kind: 'robot',
  type: 'scout',
  seed: '0034',
  revisions: { sensors: 1 },
  overrides: { antenna: 0.8, rounding: -0.4 }
})
const machineSvg = renderAvatar(machine, { showArmor: false })
```

The seed produces the same base traits across types. Each type has its own body outline, even with all optional parts hidden. The worker has a variable head shape and broad base. The combat unit leans forward under swept fins. The scout carries a telescopic lens on a jointed neck. Earlier robot recipes use these new outlines when regenerated. Overrides set absolute values from −1 to 1. Each revision counter changes only its group's random values. Attached parts follow the chassis when its dimensions change.

| Revision | Parameters |
| --- | --- |
| `head` | width, height, slope, rounding, jaw |
| `visor` | reach, thickness, tilt |
| `sensors` | antenna, angle, spacing, pack |
| `armor` | neck, shoulders, plating, neckLength (worker only) |

For workers, `neckLength` moves the shoulders without changing the head. Set it to −1 to seat the head directly on the torso, 0 for the original clearance, or 1 for twice that clearance. The separate `neck` control sets the width. Recipes without `neckLength` derive it from the armor seed.

For workers, `rounding` blends a box-shaped head (−1) into a dome (1). The sensor controls adjust the carrying handle. An `antenna` value of zero or less removes the handle while retaining the rear unit. Positive values set its height. Use `angle` to move the handle and `spacing` to adjust its width. For example, `overrides: { rounding: 1, antenna: 0 }` gives a round head without a handle.

Use `showVisor`, `showSensors` and `showArmor` to hide optional parts. The structural neck and shoulders remain visible. Robot results include `base`, `p`, `L`, `body`, `paths` and `corrections`. Skull, facial reference lines and hair guides apply only to humans.

### Beasts

Select `beast` to use the [beast generator](engine/beast.js). The types are `wolf` (default), `raptor`, `dragon`, `feline`, `worm` and `whale`.

```js
const beast = generateAvatar({
  kind: 'beast',
  type: 'dragon',
  seed: '0034',
  revisions: { crest: 1 },
  overrides: { crestLength: 0.8, posture: -0.4 }
})
const beastSvg = renderAvatar(beast, { showMane: false })
```

All types share the same parameters and seeded values, which each outline interprets in its own way. Overrides set absolute values from −1 to 1.

| Revision | Parameters | Wolf | Raptor | Dragon | Feline | Worm | Whale |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `head` | size, brow, jaw, pitch | head | head | head | head | maw size and rim | head |
| `muzzle` | length, depth, hook, mouth | muzzle | beak | snout and fang | muzzle and fang | reach, lips and teeth | upper jaw and gape |
| `crest` | crestLength, angle, curve, crestForm | ears | crest feathers | horns | ears | mouthparts | spout |
| `mane` | volume, spike, flow, coat | fur | feathers | dorsal spines | fur | plates, spines or bristles | baleen or teeth |
| `frame` | neck, chest, posture | neck and chest | neck and chest | neck and chest | neck and chest | trunk | body and tail |

`crestForm` and `coat` select distinct shapes. Values below −1/3, up to 1/3 and above 1/3 choose the first, second and third form. Controls with four forms divide the range into equal quarters.

| Type | `crestForm` | `coat` |
| --- | --- | --- |
| Wolf | upright, pinned, large ears | short, regular, heavy fur |
| Raptor | swept crest, ear tufts, long plumes | sleek, regular, collar |
| Dragon | swept, ram, multiple horns | spines, fin, mane |
| Feline | round, pointed, flattened ears | short fur, cheek ruff, mane |
| Worm | mandibles, feelers, petal jaws | ring plates, spines, bristles |
| Whale | no spout, twin jets, fountain, fan | bare mouth, baleen, teeth, tusks |

Worms add four traits of their own to the `frame` group. `girth` and `extent` set the thickness and length of the whole trunk, and `rings` its number of segments from 5 to 14. `poseForm` selects a hooked neck, a double bend or an upward strike. Thick or short worms bend less than slender ones. Use `groupsForBeast(type)` to list the traits of a type.

Whales add `pleats`, `fluke` and `tail` to the same group for the number of throat grooves, the size of the tail fin (or the length of a finless tail) and its height. Five more traits select structures. Their mouths always stay open, and `mouth` widens the gape. Controls of absent parts are listed in `inactive`.

| Whale trait | Forms |
| --- | --- |
| `headForm` | flat, blunt, round |
| `pleatForm` | none, long, short |
| `flukeForm` | forked, broad fork, none (a long serpent-like tail) |
| `finForm` | none, dorsal fin, knuckles |
| `poseForm` | raised tail, trailing tail, rearing head |

Combine feline forms to suggest a species. Round ears with a cheek ruff resemble a tiger, round ears with a mane a lion, and pointed ears with short fur a domestic cat. Stripes are not drawn. High `hook` values grow saber-like fangs.

Use `showCrest` and `showMane` to hide the optional parts. Results have the same fields as robots.

### Spirits

Select `spirit` to use the [spirit generator](engine/spirit.js) for formless beings. The types are `wisp` (default), `gale`, `halo` and `frost`.

```js
const recipe = { kind: 'spirit', type: 'wisp', seed: '0034' }
const idle = generateAvatar(recipe)
const guarding = generateAvatar({ ...recipe, overrides: { fade: 1 } })
```

A `fade` of 1 thins the strands and adds lights, which gives the same individual a guarding pose. Overrides set absolute values from −1 to 1.

| Revision | Parameters |
| --- | --- |
| `core` | size, aspect, eyes, gaze |
| `flow` | flowForm, strands, length, wave |
| `drift` | lean, spread |
| `motes` | moteForm, amount, scatter |
| `fade` | fade |

`eyes`, `flowForm` and `moteForm` select one of three forms, using the same thresholds as beasts. The eyes are none, single or paired. The lights are orbs, stars or droplets.

| Type | `flowForm` |
| --- | --- |
| Wisp | rising flame, surrounding flames, trailing comet |
| Gale | spiral, whirlwind, streams |
| Halo | single ring, double ring, rays |
| Frost | snowflake, crystal cluster, icicles |

For frost, `wave` opens the branches of a snowflake and makes other ice uneven. `spread` lengthens the branches or widens the fan.

Use `showFlow` and `showMotes` to hide optional parts. Results have the same fields as beasts plus `inactive`, which lists the parameters without effect in the selected forms.

### Blades

Select `blade` to use the [blade generator](engine/blade.js) for sentient weapons. The types are `sword` (default), `saber`, `axe` and `scythe`. The whole weapon floats in the center of the frame.

```js
const recipe = { kind: 'blade', type: 'axe', seed: '0034' }
const idle = generateAvatar(recipe)
const guarding = generateAvatar({ ...recipe, overrides: { tilt: -1 } })
```

A `tilt` of −1 raises the weapon upright, which gives the same individual a guarding pose. Overrides set absolute values from −1 to 1.

| Revision | Parameters |
| --- | --- |
| `edge` | length, width, curve, point |
| `wear` | damage, depth |
| `guard` | guardForm, span, sweep |
| `grip` | gripLength, thickness, pommelForm, pommel |
| `wrap` | wrapForm, trail, wave |
| `pose` | tilt |

Four parameters select one of three forms, using the same thresholds as beasts.

| Parameter | Forms |
| --- | --- |
| `damage` | intact, chipped, broken with floating shards |
| `guardForm` | bar, wings, ring (sword and saber). Hammer, spike, twin blade (axe). Finial, vane, ring (scythe) |
| `pommelForm` | orb, ring, spike |
| `wrapForm` | none, cloth, chain |

Use `showHilt` and `showWrap` to hide optional parts. Shards always remain visible. Results have the same fields as spirits.

## Inspection

All generators use [shared modules](engine/common/) for seeded sampling, cubic paths, geometry checks, debug overlays and SVG rendering. The following anatomy stages apply to humans.

- `identity(seed, revisions)`, `adjust(base, gender, age)` and `constrain(aged, overrides)` are exported by [model.js](engine/model.js).
- `anatomy(p, corrections)` in [shape.js](engine/shape.js) builds landmarks, skull and body. [layers.js](engine/layers.js) builds the other paths.
- `generateAvatar` returns the intermediate stages as `base`, `sex`, `aged`, `p`, `L`, `skull`, `body`, `guide`, `paths` and `corrections`. Each correction records the field or layer, original value or segment indices, and resolution.
- Pass a `debug` object to `renderAvatar` with any of these boolean flags enabled — `skull`, `lines`, `points`, `names`, `controls`, `handles`, `outline`, `guide`, `layers`, `box`.

See [generation design](notes/GENERATION_DESIGN.md) and [implementation status](notes/IMPLEMENTATION_STATUS.md).

## License

[MIT](LICENSE)
