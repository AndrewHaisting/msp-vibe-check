export { default as skylight } from '../assets/skylight.avif'
import cloudField from '../assets/sky.avif'
import meridian from '../assets/flight/meridian.avif'
import land from '../assets/flight/earth.avif'
import lamps from '../assets/flight/lamps.avif'
import weather from '../assets/flight/clouds.avif'
import cities from '../assets/flight/night.avif'
import surface from '../assets/flight/meridian-overview.avif'
import lights from '../assets/flight/lamps-overview.avif'

export const overview = { meridian: surface, lamps: lights }
export const charts = { cloudField, meridian, land, lamps, weather, cities }
