# Silhouette Lab

A standalone Japanese profile editor and a portable, dependency-free SVG generator. Serve the repository root over HTTP so the browser can load ES modules.

```sh
python3 -m http.server 8173 --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8173/). Run the tests with Node.js 24 using `node test.mjs`. No installation or build step is required.

## Using the app

- Enter a master seed and submit to derive 96 portrait seeds. Submitting the unchanged seed picks a new master. The dice button also randomizes it. The small circular arrow rerolls one identity, including its variants in comparison rows.
- Open a card to edit it. The editor works on a separate copy of the selection. Use the age and gender controls to compare a specific identity. The comparison tabs use the first nine seed slots. Horizontal scrolling preserves the comparison order on narrow displays.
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

## Inspection

- `identity(seed, revisions)`, `adjust(base, gender, age)` and `constrain(aged, overrides)` are exported by [model.js](engine/model.js).
- `anatomy(p, corrections)` in [shape.js](engine/shape.js) builds landmarks, skull and body. [layers.js](engine/layers.js) builds the other paths.
- `generateAvatar` returns the intermediate stages as `base`, `sex`, `aged`, `p`, `L`, `skull`, `body`, `guide`, `paths` and `corrections`. Each correction records the field or layer, original value or segment indices, and resolution.
- Pass a `debug` object to `renderAvatar` with any of these boolean flags enabled — `skull`, `lines`, `points`, `names`, `controls`, `handles`, `outline`, `guide`, `layers`, `box`.

See [generation design](GENERATION_DESIGN.md) and [implementation status](IMPLEMENTATION_STATUS.md).
