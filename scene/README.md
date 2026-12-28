# Add to Minneapolis

You describe a place once, in real metres. The build turns it into tiles
for every distance, lights it, and streams it to the viewer. You never write
a far version, a loading step or a shader.

## Your first place

Save this as `scene/places/corner-diner/place.js`, then add its path to
`places` in [`compile/compile.mjs`](compile/compile.mjs).

```js
import { fittings } from '../../library/fittings.js'
import { groundHeight } from '../../library/ground.js'
import { BRICK, GLASS } from '../../library/finishes.js'

export default function cornerDiner(city) {
  const origin = [-140, -1500], floor = groundHeight(...origin)
  const { make, light, letters, grow } = city.place('corner-diner', { origin, heading: .4 })
  const { signboard } = fittings({ make, light, letters })

  make.box(BRICK, -6, 6, floor - .5, floor + 4.5, -8, 0, 0x8a4a36)
  make.box(GLASS, -4, 4, floor + .7, floor + 2.6, 0, .05, 0x9fb4b8)
  signboard({ at: [0, floor + 3.6, 0], width: 5, height: 1.1, text: 'DINER' })
  light.lamp([0, floor + 3, 1.2], 0xffc98a, 40, 9)

  grow('sugarMaple', 9, floor, 3, 11)
  for (let i = 0; i < 12; i++) grow('blackEyedSusan', -5 + i * .4, floor, 1, .7, { yaw: i, tone: i / 12 })
}
```

`npm run viewer` shows it. Edit and reload. In a place, x runs right, y is
height above the river at the Grain Belt sign, and z comes toward you.

## Find what already exists

Point at anything in the local viewer and press **I**. You get the file and
line that made it. For a plant you also get its species, bloom dates, sources
and whether it was observed there. From a terminal, use
`npm run trace -- X,Y,Z,YAW,PITCH`.

| To make | Use | See it working |
| --- | --- | --- |
| Walls, beams, pipes | `make.box`, `beam`, `tube`, `face`, `drum`, `ball` in [`soup.js`](compile/soup.js) | [Livefront windows](districts/tyler/front.js) |
| Brick, steel, glass | [`library/finishes.js`](library/finishes.js) | [Tyler Street walls](districts/tyler/wall.js) |
| Signs with bulbs, tubes and bolts | [`library/fittings.js`](library/fittings.js) | [A block of 1,024 signs](../performance/headroom.mjs) |
| Lettering | `letters.write` | [Tyler Street signs](districts/tyler/works.js) |
| Lamps | `light.lamp` | [Lot light](districts/tyler/yard.js) |
| Plants | `grow` with a name from [`library/species.js`](library/species.js) | [Recorded street trees](districts/tyler/around.js) |

A shape or material that appears in two places belongs in `library/`. Improve
it there and every use improves.

## Give a surface its own character

The shared finishes suit most walls and roads. When a landmark needs its own
stains, seams or night light, describe a **craft**: a short piece of GLSL that
runs in the landmark's own coordinates. It streams with the tiles and stays
the same at every distance.

```js
const craft = workshop({ origin: [60.7, 0, 0], turn })
const deck = craft({
  photo: 'cement', scale: 3.8, strength: .56, roughness: .9, ownLight: true,
  coat: `vec3 stone=texture2D(map,vMapUv).rgb;
    diffuseColor.rgb*=.4+1.6*stone.r;`,
  glow: `outgoingLight+=isDark*diffuseColor.rgb*vec3(1.,.6,.3)*exp(-abs(stationP.z));`,
})
soup.vertex(point, normal, color, deck.finish, deck.seed)
```

| Name | Meaning |
| --- | --- |
| `photo`, `scale`, `strength` | A picture from [`library/photos.js`](library/photos.js), metres per repeat and depth of its bumps |
| `coat` | Runs before lighting. Change `diffuseColor`, `roughnessFactor` or the bump `dent` |
| `glow` | Runs after lighting. Add to `outgoingLight`; `isDark` is 0 by day and 1 at night |
| `ownLight` | `glow` replaces the nearby lamps, so light is not counted twice |
| `helpers`, `textures` | Shared GLSL functions, and pictures such as baked bulb light |
| `stationP`, `map`, `vMapUv` | The point in your coordinates in metres, the photo and where to sample it |

The [bridge finishes](finishes.js), [tower light](tower-light.js) and
[porcelain sign](porcelain.js) are complete examples. For a dense field of
bulbs, bake their light into a picture with [`spillMap`](sign-light.js); a
surface can take light from at most eight separate lamps. Add `halo(spot,
light, size)` for the visible flare around a lamp.

Each origin and turn becomes one shader, so give a landmark one frame, not one
per part.

## Plants

`library/species.js` lists each species with its scientific name, habit, bloom
dates and sources. Its `model` names a shape in
[`library/plants.js`](library/plants.js), and several species can share one. Height, spread, turn and
tone vary each plant. For anything unnamed, grow `tree`, `shrub` or `grass`.

Set `observed` only when a record puts that species on that spot, and write the
record in it. [Riverfront flowers](places/riverfront/sightings.js) show how. Leave it out for your own choices.

## Before you commit

1. Look from the sidewalk, from 40, 150 and 400 m, by day and at night.
   The clock button sets any date and time.
2. Run `npm run viewer:test`.
3. Compare [frame cost and memory](../performance/README.md#before-and-after-a-change)
   with the previous commit.
4. Add your references to [Sources](SOURCES.md).

If far views lose something important, call `place.emphasize(x, z, radius, weight)`,
as the [Grain Belt sign](places/riverfront/place.js) does.
