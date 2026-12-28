export async function captureNear(page) {
  const value = process.env.RIVER_CAPTURE_NEAR
  if (value === undefined) return
  const limit = Number(value)
  if (!(limit > 0 && Number.isFinite(limit))) throw Error('Expected a positive near distance in metres')
  await page.evaluate(limit => {
    const { districts } = window.riverBench.world
    const near = districts.near.bind(districts)
    districts.near = point => Math.min(near(point), limit)
  }, limit)
  return limit
}
