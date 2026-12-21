import { Photo } from '../../components/ui'
import { useWardrobe } from '../../context/WardrobeContext'
import { SCENE_META, scenesForDay } from '../../data/route'
import { sightImagesFor } from '../../data/sightseeingImages'
import { stayForDay } from '../../data/stays'
import type { Trip } from '../../types'

export function TripInspirationSection({ trip }: { trip: Trip }) {
  const { state } = useWardrobe()
  return (
    <section className="trip-section sightseeing-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Before you pack</p>
          <h2>Every stop &amp; stay, at a glance</h2>
        </div>
        <p className="section-aside">
          <span className="hand-arrow">↘</span>
          Real photos of each stop and resort, so you can read the light, the ground and the
          setting before choosing an outfit.
        </p>
      </div>

      <div className="sight-days">
        {trip.days.map((day) => {
          const stopScenes = scenesForDay(day.dayNumber)
            .map((scene) => ({ scene, images: sightImagesFor(scene.name, state.sightImages) }))
            .filter((entry) => entry.images.length > 0)
          const stayEntry = stayForDay(trip.id, day.dayNumber, state.stays)
          if (stopScenes.length === 0 && !stayEntry) return null

          return (
            <div key={day.id} className="sight-day">
              <div className="sight-day-head">
                <span className="sight-day-label">
                  Day {String(day.dayNumber).padStart(2, '0')}
                </span>
                <span className="sight-day-title">{day.title}</span>
                {day.weather.low != null && day.weather.high != null && (
                  <span className="sight-day-weather">
                    {day.weather.low}° / {day.weather.high}°
                  </span>
                )}
              </div>

              <div className="sight-grid">
                {stopScenes.map(({ scene, images }) => (
                  <a
                    key={scene.name}
                    className="sight-card"
                    href={images[0].page}
                    target="_blank"
                    rel="noreferrer noopener"
                    title={`${scene.name} — open photo source`}
                  >
                    <span className="sight-card-media">
                      <Photo src={images[0].src} alt={scene.name} />
                      <span
                        className="sight-card-kind"
                        style={{
                          background: SCENE_META[scene.kind].softColor,
                          color: SCENE_META[scene.kind].textColor,
                        }}
                      >
                        {SCENE_META[scene.kind].label}
                      </span>
                    </span>
                    <span className="sight-card-body">
                      <strong>{scene.name}</strong>
                      <span className="sight-card-style">{scene.style}</span>
                      <span className="sight-card-credit">
                        {images[0].credit}
                        {images.length > 1 ? ` · +${images.length - 1} more` : ''}
                      </span>
                    </span>
                  </a>
                ))}

                {stayEntry && stayEntry.stay.images.length > 0 && (
                  <a
                    className="sight-card sight-card--stay"
                    href={stayEntry.stay.website}
                    target="_blank"
                    rel="noreferrer noopener"
                    title={`${stayEntry.stay.name} — open resort website`}
                  >
                    <span className="sight-card-media">
                      <Photo
                        src={stayEntry.stay.images[0].src}
                        alt={stayEntry.stay.name}
                      />
                      <span className="sight-card-kind sight-card-kind--stay">
                        {stayEntry.label}
                      </span>
                    </span>
                    <span className="sight-card-body">
                      <strong>{stayEntry.stay.name}</strong>
                      <span className="sight-card-style">{stayEntry.stay.location}</span>
                      <span className="sight-card-credit">
                        {stayEntry.stay.highlights.slice(0, 2).join(' · ')}
                      </span>
                    </span>
                  </a>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
