const speedLabel = document.querySelector('#speed')
const headingLabel = document.querySelector('#heading')
const needle = document.querySelector('#needle')
const elevationLabel = document.querySelector('#elevation')
const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

export function instruments(camera, speed) {
  const degrees = -camera.rotation.y * 180 / Math.PI
  const bearing = (Math.round(degrees) % 360 + 360) % 360
  const cardinal = bearings[Math.round(bearing / 45) % 8]
  const heading = String(bearing).padStart(3, '0') + '° ' + cardinal
  if (headingLabel.textContent !== heading) {
    headingLabel.textContent = heading
    needle.style.transform = 'rotate(' + bearing + 'deg)'
  }
  const elevation = Number(camera.position.y.toFixed(1)) + ' m'
  if (elevationLabel.textContent !== elevation) elevationLabel.textContent = elevation
  const reading = Number((speed * 2.236936292).toFixed(1)) + ' mph'
  if (speedLabel.textContent !== reading) speedLabel.textContent = reading
}
