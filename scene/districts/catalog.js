import { Box3, Vector3 } from 'three'
import tyler from './tyler.js?district'

export const catalog = {
  tyler: {
    bounds: new Box3(new Vector3(-1010, -10, -2290), new Vector3(-330, 75, -1650)),
    load: tyler,
  },
}
