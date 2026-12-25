# Silhouette Lab

A standalone Japanese profile editor and a portable, dependency-free SVG generator. Serve the repository root over HTTP so the browser can load ES modules.

```sh
python3 -m http.server 8173 --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8173/). Run the tests with Node.js 24 using `node test.mjs`. No installation or build step is required.

## Using the app

- Select 人間 (human) or ロボット (robot) next to the page title. Each category remembers its last edited selection for this session. Robot comparisons show three uses for each seed or three armor levels for the same machine.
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

## Inspection

Both generators use [shared modules](engine/common/) for seeded sampling, cubic paths, geometry checks, debug overlays and SVG rendering. The following anatomy stages apply to humans.

- `identity(seed, revisions)`, `adjust(base, gender, age)` and `constrain(aged, overrides)` are exported by [model.js](engine/model.js).
- `anatomy(p, corrections)` in [shape.js](engine/shape.js) builds landmarks, skull and body. [layers.js](engine/layers.js) builds the other paths.
- `generateAvatar` returns the intermediate stages as `base`, `sex`, `aged`, `p`, `L`, `skull`, `body`, `guide`, `paths` and `corrections`. Each correction records the field or layer, original value or segment indices, and resolution.
- Pass a `debug` object to `renderAvatar` with any of these boolean flags enabled — `skull`, `lines`, `points`, `names`, `controls`, `handles`, `outline`, `guide`, `layers`, `box`.

See [generation design](GENERATION_DESIGN.md) and [implementation status](IMPLEMENTATION_STATUS.md).
