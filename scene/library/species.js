const day = (month, date) => Math.round((Date.UTC(2026, month - 1, date) - Date.UTC(2026, 0, 0)) / 864e5)

const wildflowers = 'https://minnesotawildflowers.info/'
const forestry = 'https://trees.umn.edu/'

export const species = {
  rock: { model: 'rock', leaf: 0x7d7566, autumn: 0x7d7566, height: [.1, 2], identity: 'generic' },
  tree: { model: 'oval', leaf: 0x5c7046, autumn: 0xb08a3a, bark: 0x5f564a, height: [6, 16], identity: 'generic' },
  bankTree: { model: 'spreading', leaf: 0x5a6e3c, autumn: 0xb59a40, bark: 0x5a5246, height: [6, 22], identity: 'generic' },
  shrub: { model: 'shrub', leaf: 0x63703c, autumn: 0x8f5a34, bark: 0x5f564a, height: [.5, 3], identity: 'generic' },
  grass: { model: 'grass', leaf: 0x7f8a48, autumn: 0xa08c50, height: [.1, 1.2], identity: 'generic' },
  americanElm: {
    model: 'vase', leaf: 0x55693a, autumn: 0xc4a037, bark: 0x5d5850, height: [18, 30], identity: 'named',
    scientificName: 'Ulmus americana', commonName: 'American elm',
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
    scientificName: 'Gleditsia triacanthos var. inermis', commonName: 'Thornless honey locust',
    habit: 'Street tree with golden yellow autumn leaves',
    sources: ['https://campustrees.umn.edu/honey-locust', 'https://www.stonybrook.edu/arboretum/tree_collection/gleditsia_triacanthos_f_inermis.html'],
  },
  serviceberry: {
    model: 'multistem', leaf: 0x66793f, autumn: 0xc0562c, bark: 0x7d766c, height: [2, 12], identity: 'named',
    scientificName: 'Amelanchier laevis', commonName: 'Smooth serviceberry',
    habit: 'Narrow, multistemmed shrub or small tree, 6–45 ft tall',
    bloom: { from: day(4, 20), to: day(5, 20), color: 0xf4f1ea, share: .8 },
    sources: ['https://www.minnesotawildflowers.info/shrub/smooth-serviceberry', 'https://mastergardener.extension.wisc.edu/files/2017/05/Amelanchier.pdf'],
  },
  coneflower: {
    model: 'daisy', leaf: 0x5f7440, autumn: 0x7b6a45, height: [.3, .61], identity: 'named',
    scientificName: 'Echinacea angustifolia', commonName: 'Narrow-leaved purple coneflower',
    habit: 'Upright, 1–2 ft tall, mostly basal leaves',
    bloom: { from: day(6, 1), to: day(10, 31), color: 0xc06aa6, share: 1 }, heart: 0x6a3216,
    sources: [wildflowers + 'flower/narrow-leaved-purple-coneflower'],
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
