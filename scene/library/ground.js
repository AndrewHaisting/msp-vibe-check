import { landform } from '../river/landform.js'
import { floorHeight } from '../river/ground.js'

let shaped = false

export function groundHeight(x, z) {
  if (!shaped) landform()
  shaped = true
  return floorHeight(x, z)
}
