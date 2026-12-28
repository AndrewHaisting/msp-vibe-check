export const poses = []
function leg(from, to, count) {
  for (let i = 0; i < count; i++) {
    const [x, y, z, yaw, pitch] = from.map((n, k) => n + (to[k] - n) * i / count)
    poses.push({ x, y, z, yaw, pitch })
  }
}
const river = [744, 38, -441, 2.645, -.046]
const lock = [814, 22, -152, 2.82, -.24]
const ruins = [840, 9, -81, 3.3, -.59]
const boardwalk = [858, 2, -43, 2.06, .1]
const walk = [922, 1.7, -68, 2.43, .15]
const climb = [975, 22, -123, 2.56, .12]
const theater = [1021, 24, -201, 2.57, .034]
leg(river, lock, 600)
leg(lock, ruins, 152)
leg(ruins, boardwalk, 88)
leg(boardwalk, walk, 340)
leg(walk, climb, 160)
leg(climb, theater, 184)
leg(theater, [1021, 24, -201, -.54, -.046], 100)
