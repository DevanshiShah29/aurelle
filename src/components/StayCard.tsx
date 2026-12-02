import { useEffect, useState } from 'react'
import { BedDouble, ChevronLeft, ChevronRight, Clock, ExternalLink, MapPin } from 'lucide-react'
import type { DayStayEntry } from '../types'
import { cn } from '../lib/utils'
import { Modal, Photo } from './ui'

export function StayCard({
  entry,
  dayTitle,
}: {
  entry: DayStayEntry
  dayTitle: string
}) {
  const { stay, role, label } = entry
  const [imageIndex, setImageIndex] = useState(0)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    setImageIndex(0)
  }, [stay.id])

  const images = stay.images
  const safeIndex = Math.min(imageIndex, Math.max(0, images.length - 1))
  const currentImage = images[safeIndex]

  const stepPhoto = (delta: number) => {
    if (images.length <= 1) return
    setImageIndex((safeIndex + delta + images.length) % images.length)
  }

  return (
    <section className="day-stay-section" aria-labelledby="day-stay-title">
      <div className="day-stops-head">
        <span className="day-context-label" id="day-stay-title">
          {role === 'check-out' ? "Morning check-out" : "Tonight's stay"}
        </span>
        <span className="day-stops-hint">{label}</span>
      </div>

      <article className="stay-card">
        {currentImage && (
          <div className="stay-card-media">
            <button
              type="button"
              className="stay-photo-open"
              onClick={() => setModalOpen(true)}
              aria-label={`View larger photos of ${stay.name} (${safeIndex + 1} of ${images.length})`}
            >
              <Photo
                src={currentImage.src}
                alt={currentImage.title || stay.name}
                className="stay-card-img"
                fallback={<BedDouble size={24} />}
              />
            </button>

            <span className={cn('stay-role-badge', `is-${role}`)}>{label}</span>

            {images.length > 1 && (
              <div className="stop-photo-pager" aria-label={`Cycle photos of ${stay.name}`}>
                <button
                  type="button"
                  className="stop-photo-pager-btn"
                  onClick={() => stepPhoto(-1)}
                  aria-label={`Previous photo of ${stay.name}`}
                >
                  <ChevronLeft size={12} />
                </button>
                <span>
                  {safeIndex + 1}/{images.length}
                </span>
                <button
                  type="button"
                  className="stop-photo-pager-btn"
                  onClick={() => stepPhoto(1)}
                  aria-label={`Next photo of ${stay.name}`}
                >
                  <ChevronRight size={12} />
                </button>
              </div>
            )}
          </div>
        )}

        <div className="stay-card-body">
          <div className="stay-card-top">
            <div>
              <h3>{stay.name}</h3>
              <p className="stay-card-location">
                <MapPin size={13} />
                <span>{stay.address}</span>
              </p>
            </div>
            <a
              href={stay.website}
              target="_blank"
              rel="noreferrer noopener"
              className="stay-card-link"
            >
              Resort website
              <ExternalLink size={12} />
            </a>
          </div>

          <p className="stay-card-note">{stay.note}</p>

          <div className="stay-card-meta">
            {stay.highlights.map((highlight) => (
              <span key={highlight} className="activity-pill">
                {highlight}
              </span>
            ))}
            {(stay.checkIn || stay.checkOut) && (
              <span className="stay-card-timing">
                <Clock size={11} />
                {role === 'check-out' && stay.checkOut
                  ? `Check-out ${stay.checkOut}`
                  : stay.checkIn && stay.checkOut
                    ? `Check-in ${stay.checkIn} · Check-out ${stay.checkOut}`
                    : stay.checkIn
                      ? `Check-in ${stay.checkIn}`
                      : `Check-out ${stay.checkOut}`}
              </span>
            )}
          </div>
        </div>
      </article>

      {currentImage && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={stay.name}
          kicker={`${dayTitle} · ${label} · ${stay.location}`}
          size="large"
        >
          <div className="stop-modal-body">
            <div className="stop-modal-stage">
              <Photo
                src={currentImage.src}
                alt={currentImage.title || stay.name}
                className="stop-modal-img"
                fallback={<BedDouble size={32} />}
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="stop-modal-nav is-prev"
                    onClick={() => stepPhoto(-1)}
                    aria-label="Previous photo"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    className="stop-modal-nav is-next"
                    onClick={() => stepPhoto(1)}
                    aria-label="Next photo"
                  >
                    <ChevronRight size={18} />
                  </button>
                  <span className="stop-modal-counter">
                    {safeIndex + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="stop-modal-thumbs" role="group" aria-label={`All photos of ${stay.name}`}>
                {images.map((img, idx) => (
                  <button
                    key={`${img.src}-${idx}`}
                    type="button"
                    className={cn('stop-modal-thumb', idx === safeIndex && 'is-active')}
                    onClick={() => setImageIndex(idx)}
                    aria-label={`Photo ${idx + 1} of ${stay.name}`}
                    aria-pressed={idx === safeIndex}
                  >
                    <Photo
                      src={img.src}
                      alt={img.title || stay.name}
                      className="stop-modal-thumb-img"
                      fallback={<BedDouble size={14} />}
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="stop-modal-details">
              <p className="stop-modal-note">{stay.note}</p>
              <p className="stop-modal-style">
                <MapPin size={13} aria-hidden="true" />
                <span>{stay.address}</span>
              </p>
              <div className="stop-modal-credit">
                <span>{currentImage.credit || stay.name}</span>
                <a href={stay.website} target="_blank" rel="noreferrer noopener">
                  Open resort website
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
