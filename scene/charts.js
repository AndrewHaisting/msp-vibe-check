// The build emits one packet per image, with the sky first and the
// large flight maps last. Imports are promises for their data URLs.
import cloudField from './assets/sky.avif'
import meridian from './assets/flight/meridian.avif'
import land from './assets/flight/earth.avif'
import lamps from './assets/flight/lamps.avif'
import weather from './assets/flight/clouds.avif'
import cities from './assets/flight/night.avif'

export const charts = { cloudField, meridian, land, lamps, weather, cities }
