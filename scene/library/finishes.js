export const PLAIN = 0, BRICK = 1, CONCRETE = 2, RIBBED = 3, STEEL = 4, GLASS = 5, ASPHALT = 6, CORTEN = 7, WOOD = 8,
  GLOW = 9, MEMBRANE = 10, GRANITE = 11, PAINT = 12, STONE = 13, BLOCK = 14, SOIL = 15, TURF = 16, BALLAST = 17, LEAF = 18,
  BLADE = 19, BARK = 20, MESH = 21, GROUND = 22, FACADE = 23, WATER = 24, PATH = 25, RIVETED = 26, FOAM = 27, PETAL = 28

export const CRAFTED = 64
export const layers = ['solid', 'decal', 'glass', 'cut', 'water']
export const looks = { filament: 1, frosted: 2, coated: 3, quiet: 4 }
const layerOf = new Map([[PAINT, 1], [PATH, 1], [GLASS, 2], [FACADE, 2], [MESH, 3], [LEAF, 3], [BLADE, 3], [PETAL, 3], [WATER, 4], [FOAM, 4]])
export const layerFor = finish => finish >= CRAFTED ? layers.length + finish - CRAFTED : layerOf.get(finish) ?? 0
