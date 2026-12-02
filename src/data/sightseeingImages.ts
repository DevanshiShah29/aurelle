import type { SightImage } from '../types'
import { SEEDED_SIGHT_IMAGES } from './mediaManifest'

/**
 * Reference photos for the Uttarakhand itinerary, keyed by the scene name used
 * in DAY_SCENES (src/data/route.ts). All photos are WebP binaries stored in
 * Neon (`aurelle_images`) and served via `/api/images/:hash`.
 */
export const SIGHT_IMAGES: Record<string, SightImage[]> = SEEDED_SIGHT_IMAGES

export function sightImagesFor(
  sceneName: string,
  sightImages?: Record<string, SightImage[]>,
): SightImage[] {
  return (sightImages ?? SIGHT_IMAGES)[sceneName] ?? SIGHT_IMAGES[sceneName] ?? []
}
