export default function tyler({ detail, batch, materials }) {
  detail([-697, 20, -2040], [-636, 23, -2004], 85, group => {
    const { box, finish } = batch(group)
    function coping(x, z, endX, endZ, top) {
      const dx = endX - x, dz = endZ - z
      const length = Math.hypot(dx, dz)
      const yaw = Math.atan2(-dz, dx)
      const panels = Math.ceil(length / 2.4)
      for (let i = 0; i < panels; i++) {
        const t = (i + .5) / panels
        box(materials.mortar, x + dx * t, top + .04, z + dz * t,
          length / panels - .012, .12, .32, i % 2 ? 0x6e7373 : 0x73787a, yaw)
      }
    }
    coping(-696, -2039.5, -655, -2015.5, 22.5)
    coping(-655, -2015.5, -636.5, -2004.5, 20.5)
    finish()
  })
}
