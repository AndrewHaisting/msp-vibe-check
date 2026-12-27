const day = (month, date) => Math.round((Date.UTC(2026, month - 1, date) - Date.UTC(2026, 0, 0)) / 864e5)

const wildflowers = 'https://minnesotawildflowers.info/'
const forestry = 'https://trees.umn.edu/'
const campus = 'https://campustrees.umn.edu/'

export const species = {
  rock: { model: 'rock', leaf: 0x7d7566, autumn: 0x7d7566, height: [.1, 2], identity: 'generic' },
  tree: { model: 'oval', leaf: 0x5c7046, autumn: 0xb08a3a, bark: 0x5f564a, height: [6, 16], identity: 'generic' },
  bankTree: { model: 'spreading', leaf: 0x5a6e3c, autumn: 0xb59a40, bark: 0x5a5246, height: [6, 22], identity: 'generic' },
  shrub: { model: 'shrub', leaf: 0x63703c, autumn: 0x8f5a34, bark: 0x5f564a, height: [.5, 3], identity: 'generic' },
  grass: { model: 'grass', leaf: 0x7f8a48, autumn: 0xa08c50, height: [.1, 1.2], identity: 'generic' },
  americanElm: {
    model: 'vase', leaf: 0x55693a, autumn: 0xc4a037, bark: 0x5d5850, height: [18, 30], identity: 'named',
    scientificName: 'Ulmus americana', commonName: 'American elm', inventory: 'Ulmus americana',
    habit: 'Vase-shaped, broad-rounded crown, 60–100 ft tall and 30–60 ft wide',
    sources: [forestry + 'american-elm-ulmus-americana', 'https://u.osu.edu/plants/ulmus-americana'],
  },
  cottonwood: {
    model: 'spreading', leaf: 0x6b7d3e, autumn: 0xd1ab35, bark: 0x6e675b, height: [18, 30], identity: 'named',
    scientificName: 'Populus deltoides', commonName: 'Plains cottonwood',
    habit: 'Floodplain tree, 80–100 ft tall and 35–60 ft wide',
    sources: [forestry + 'eastern-cottonwood-populus-deltoides', 'https://www.minnesotaseasons.com/Plants/plains_cottonwood.html'],
  },
  honeyLocust: {
    model: 'oval', leaf: 0x7f9142, autumn: 0xd9b23a, bark: 0x4f463d, height: [9, 18], identity: 'named',
    scientificName: 'Gleditsia triacanthos var. inermis', commonName: 'Thornless honey locust', inventory: 'Gleditsia triacanthos',
    habit: 'Street tree with golden yellow autumn leaves',
    sources: [campus + 'honey-locust', 'https://www.stonybrook.edu/arboretum/tree_collection/gleditsia_triacanthos_f_inermis.html'],
  },
  sugarMaple: {
    model: 'oval', leaf: 0x4f6a35, autumn: 0xd0722a, bark: 0x625a50, height: [4, 30.5], identity: 'named',
    scientificName: 'Acer saccharum', commonName: 'Sugar maple', inventory: 'Acer saccharum',
    habit: 'Dense oval crown, 75–100 ft tall and 50–75 ft wide',
    bloom: { from: day(4, 1), to: day(6, 15), color: 0xb5bd55, share: 0 },
    sources: [campus + 'sugar-maple', wildflowers + 'tree/sugar-maple'],
  },
  redMaple: {
    model: 'oval', leaf: 0x5b7440, autumn: 0xb8361f, bark: 0x77706a, height: [4, 30.5], identity: 'named',
    scientificName: 'Acer rubrum', commonName: 'Red maple', inventory: 'Acer rubrum',
    habit: 'Oval crown, 40–100 ft tall and 15–75 ft wide',
    bloom: { from: day(4, 1), to: day(5, 15), color: 0xa8402f, share: 0 },
    sources: [campus + 'red-maple'],
  },
  hackberry: {
    model: 'spreading', leaf: 0x6a7f45, autumn: 0xc9b04a, bark: 0x736b60, height: [4, 30.5], identity: 'named',
    scientificName: 'Celtis occidentalis', commonName: 'Hackberry', inventory: 'Celtis occidentalis',
    habit: 'Broad crown, 40–60 ft tall in the wild and up to 100 ft in the open',
    bloom: { from: day(4, 15), to: day(5, 31), color: 0x9ba65a, share: 0 },
    sources: [campus + 'hackberry', wildflowers + 'tree/hackberry'],
  },
  swampWhiteOak: {
    model: 'spreading', leaf: 0x5d7346, autumn: 0xa9803f, bark: 0x6b645a, height: [3, 21.3], identity: 'named',
    scientificName: 'Quercus bicolor', commonName: 'Swamp white oak', inventory: 'Quercus bicolor',
    habit: 'Rounded crown, 50–60 ft tall and as wide',
    bloom: { from: day(5, 10), to: day(5, 20), color: 0xa7ab5a, share: 0 },
    sources: [campus + 'swamp-white-oak', wildflowers + 'tree/swamp-white-oak'],
  },
  crabapple: {
    model: 'multistem', leaf: 0x587040, autumn: 0xb99a3d, bark: 0x6a5c50, height: [2, 7.6], identity: 'named',
    scientificName: "Malus 'Spring Snow'", commonName: 'Spring Snow crabapple', inventory: "Malus 'Spring Snow'",
    habit: 'Small, dense tree, 20–25 ft tall and 15–20 ft wide',
    bloom: { from: day(4, 25), to: day(5, 20), color: 0xfaf6f2, share: 0.85 },
    sources: ['https://www.arboretum.purdue.edu/explorer/?p=11818'],
  },
  serviceberry: {
    model: 'multistem', leaf: 0x66793f, autumn: 0xc0562c, bark: 0x7d766c, height: [2, 12], identity: 'named',
    scientificName: 'Amelanchier laevis', commonName: 'Smooth serviceberry',
    habit: 'Narrow, multistemmed shrub or small tree, 6–45 ft tall',
    bloom: { from: day(4, 20), to: day(5, 20), color: 0xf4f1ea, share: .8 },
    sources: ['https://www.minnesotawildflowers.info/shrub/smooth-serviceberry', 'https://mastergardener.extension.wisc.edu/files/2017/05/Amelanchier.pdf'],
  },
  purpleConeflower: {
    model: 'daisy', leaf: 0x5f7440, autumn: 0x7b6a45, height: [.61, 1.22], identity: 'named',
    scientificName: 'Echinacea purpurea', commonName: 'Eastern purple coneflower',
    habit: 'Upright, 2–4 ft tall',
    bloom: { from: day(7, 1), to: day(10, 31), color: 0xc06aa6, share: 1 }, heart: 0x6a3216,
    sources: [wildflowers + 'flower/eastern-purple-coneflower'],
  },
  wildBergamot: {
    model: 'daisy', leaf: 0x6b7d50, autumn: 0x7b6a45, height: [.61, 1.22], identity: 'named',
    scientificName: 'Monarda fistulosa', commonName: 'Wild bergamot',
    habit: 'Upright, 2–4 ft tall',
    bloom: { from: day(6, 1), to: day(8, 31), color: 0xb58fce, share: 1 }, heart: 0x8a6a92,
    sources: [wildflowers + 'flower/wild-bergamot'],
  },
  blackEyedSusan: {
    model: 'daisy', leaf: 0x64793a, autumn: 0x7b6a45, height: [.3, .91], identity: 'named',
    scientificName: 'Rudbeckia hirta', commonName: 'Black-eyed Susan',
    habit: 'Upright, 1–3 ft tall',
    bloom: { from: day(6, 1), to: day(10, 31), color: 0xe7a912, share: 1 }, heart: 0x24150d,
    sources: [wildflowers + 'flower/black-eyed-susan'],
  },
}

export const speciesNames = Object.keys(species)
