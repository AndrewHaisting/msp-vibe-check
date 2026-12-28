const shared = 'scene/library/suspension/'
const cement = 'scene/assets/concrete_wall_007_diff.webp'
const steel = 'scene/assets/rusty_metal_02_diff.webp'
const reflected = { reflect: true }

function finish(surface, texture, file = 'materials', flags) {
  return { surface, texture, shader: shared + file + '.js', ...flags }
}

function lamp(surface) {
  return { surface, texture: 'Tinted glass', shader: 'scene/library/lamp-light.js', reflect: true }
}

export const coatings = {
  dark: { surface: 'roofVent', shader: 'scene/model.js', texture: 'Dark steel' },
  rust: finish('railRust', 'Rust'),
  rail: finish('saddleRail', steel),
  girder: finish('bearingSteel', steel),
  deck: finish('deckConcrete', cement, 'finishes', { ...reflected, cast: 'both' }),
  stripe: finish('laneStripe', cement, 'finishes'),
  enamel: finish('deckEnamel', steel, 'finishes'),
  railZinc: finish('handrailZinc', 'Zinc'),
  framing: finish('girderPaint', steel, 'steel-light'),
  column: finish('pierStone', cement, 'limestone', reflected),
  trim: finish('stairTrim', 'Paint'),
  approach: finish('islandRail', 'Metal'),
  tower: finish('towerStone', cement, 'tower-light', reflected),
  bronze: finish('plaqueBronze', 'Bronze'),
  brass: finish('plaqueBrass', 'Brass'),
  glass: finish('crownGlass', 'Turquoise glass', 'materials', reflected),
  towerZinc: finish('towerZinc', 'Zinc'),
  cable: {
    casing: finish('cableJacket', steel, 'cable-light', reflected),
    paint: finish('cableBand', steel, 'cable-light'),
    oxide: finish('cableOxide', 'Rust'),
    iron: finish('cableSwivel', 'Iron'),
    zinc: finish('cableZinc', steel, 'cable-light'),
    lantern: lamp('cableLantern'),
  },
  lens: lamp('lampLens'),
  plate: lamp('lampPlate'),
  pole: finish('poleBronze', 'Bronze'),
  flood: finish('floodZinc', 'Zinc'),
  shield: finish('lampShield', 'Bronze'),
}
