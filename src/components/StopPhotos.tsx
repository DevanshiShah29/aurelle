import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, MapPin, Sparkles } from 'lucide-react'
import { ROUTE_TRIP_ID, SCENE_META, scenesForDay } from '../data/route'
import { sightImagesFor } from '../data/sightseeingImages'
import { useScrollFade } from '../lib/useScrollFade'
import { cn } from '../lib/utils'
import type { DayScene, SightImage } from '../types'
import { Modal, Photo } from './ui'

export interface DayStopPhotoEntry {
  scene: DayScene
  sceneNumber: number
  images: SightImage[]
}

/**
 * Returns the day's stops that have reference photos, preserving each stop's
 * 1-based sequence number so badges stay aligned with the map and stylist.
 */
export function stopPhotosForDay(
  tripId: string | undefined,
  dayNumber: number,
  sightImages?: Record<string, SightImage[]>,
): DayStopPhotoEntry[] {
  if (tripId !== ROUTE_TRIP_ID) return []
  return scenesForDay(dayNumber)
    .map((scene, index) => ({
      scene,
      sceneNumber: index + 1,
      images: sightImagesFor(scene.name, sightImages),
    }))
    .filter((entry) => entry.images.length > 0)
}

export function StopPhotosStrip({
  stops,
  compact = false,
  onOpenModal,
}: {
  stops: DayStopPhotoEntry[]
  compact?: boolean
  onOpenModal: (sceneNumber: number, imageIndex: number) => void
}) {
  const scroller = useScrollFade<HTMLDivElement>()
  const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({})

  useEffect(() => {
    setImageIndexes({})
  }, [stops])

  if (stops.length === 0) return null

  const stepPhoto = (sceneName: string, total: number, delta: number) => {
    setImageIndexes((current) => {
      const prev = current[sceneName] ?? 0
      const next = (prev + delta + total) % total
      return { ...current, [sceneName]: next }
    })
  }

  return (
    <div className={cn('stop-photos-strip', compact && 'is-compact')}>
      <div
        ref={scroller.ref}
        className={cn('stop-photos-rail', scroller.className)}
        role="list"
        aria-label="Photos of each stop today"
      >
        {stops.map(({ scene, sceneNumber, images }) => {
          const meta = SCENE_META[scene.kind]
          const activeIndex = Math.min(imageIndexes[scene.name] ?? 0, images.length - 1)
          const activeImage = images[activeIndex]

          return (
            <article key={scene.name} className="stop-photo-card" role="listitem">
              <div className="stop-photo-media">
                <button
                  type="button"
                  className="stop-photo-open"
                  onClick={() => onOpenModal(sceneNumber, activeIndex)}
                  aria-label={`View larger photos of ${scene.name} (${activeIndex + 1} of ${images.length})`}
                >
                  <Photo
                    src={activeImage.src}
                    alt={`${scene.name} — ${activeImage.title || meta.label}`}
                    className="stop-photo-img"
                    fallback={<MapPin size={20} />}
                  />
                </button>

                <span
                  className="stop-photo-index"
                  style={{ background: meta.textColor }}
                  aria-hidden="true"
                >
                  {sceneNumber}
                </span>

                <span
                  className="stop-photo-kind"
                  style={{ color: meta.textColor, background: meta.softColor }}
                >
                  {meta.label}
                </span>

                {images.length > 1 && (
                  <div className="stop-photo-pager" aria-label={`Cycle photos of ${scene.name}`}>
                    <button
                      type="button"
                      className="stop-photo-pager-btn"
                      onClick={() => stepPhoto(scene.name, images.length, -1)}
                      aria-label={`Previous photo of ${scene.name}`}
                    >
                      <ChevronLeft size={12} />
                    </button>
                    <span>
                      {activeIndex + 1}/{images.length}
                    </span>
                    <button
                      type="button"
                      className="stop-photo-pager-btn"
                      onClick={() => stepPhoto(scene.name, images.length, 1)}
                      aria-label={`Next photo of ${scene.name}`}
                    >
                      <ChevronRight size={12} />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="stop-photo-caption"
                onClick={() => onOpenModal(sceneNumber, activeIndex)}
              >
                <strong>{scene.name}</strong>
                {!compact && <span title={scene.style}>{scene.style}</span>}
              </button>
            </article>
          )
        })}
      </div>
    </div>
  )
}

export function StopPhotoModal({
  open,
  stops,
  initialSceneNumber,
  initialImageIndex = 0,
  dayTitle,
  onClose,
}: {
  open: boolean
  stops: DayStopPhotoEntry[]
  initialSceneNumber: number | null
  initialImageIndex?: number
  dayTitle: string
  onClose: () => void
}) {
  const [selectedSceneNumber, setSelectedSceneNumber] = useState<number>(
    () => initialSceneNumber ?? stops[0]?.sceneNumber ?? 1,
  )
  const [imageIndex, setImageIndex] = useState<number>(initialImageIndex)

  useEffect(() => {
    if (!open) return
    setSelectedSceneNumber(initialSceneNumber ?? stops[0]?.sceneNumber ?? 1)
    setImageIndex(initialImageIndex)
  }, [open, initialSceneNumber, initialImageIndex, stops])

  const activeEntry = useMemo(
    () => stops.find((entry) => entry.sceneNumber === selectedSceneNumber) ?? stops[0] ?? null,
    [stops, selectedSceneNumber],
  )

  const activeImagesLength = activeEntry?.images.length ?? 0

  useEffect(() => {
    if (!open || activeImagesLength <= 1) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setImageIndex((prev) => (prev - 1 + activeImagesLength) % activeImagesLength)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        setImageIndex((prev) => (prev + 1) % activeImagesLength)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, activeImagesLength])

  if (!activeEntry) return null

  const { scene, sceneNumber, images } = activeEntry
  const safeImageIndex = Math.min(imageIndex, Math.max(0, images.length - 1))
  const currentImage = images[safeImageIndex]
  const meta = SCENE_META[scene.kind]

  const selectStop = (nextSceneNumber: number) => {
    setSelectedSceneNumber(nextSceneNumber)
    setImageIndex(0)
  }

  const step = (delta: number) => {
    if (images.length <= 1) return
    setImageIndex((safeImageIndex + delta + images.length) % images.length)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={scene.name}
      kicker={`${dayTitle} · Stop ${sceneNumber} · ${meta.label}`}
      size="large"
    >
      <div className="stop-modal-body">
        {stops.length > 1 && (
          <div className="stop-modal-tabs" role="tablist" aria-label="Stops today">
            {stops.map((entry) => {
              const entryMeta = SCENE_META[entry.scene.kind]
              const active = entry.sceneNumber === sceneNumber
              return (
                <button
                  key={entry.scene.name}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={cn('stop-modal-tab', active && 'is-active')}
                  onClick={() => selectStop(entry.sceneNumber)}
                  style={
                    active
                      ? { borderColor: entryMeta.color, background: entryMeta.softColor }
                      : undefined
                  }
                >
                  <span style={{ background: entryMeta.textColor }}>{entry.sceneNumber}</span>
                  <span>{entry.scene.name}</span>
                </button>
              )
            })}
          </div>
        )}

        <div className="stop-modal-stage">
          <Photo
            src={currentImage.src}
            alt={`${scene.name} — ${currentImage.title || meta.label}`}
            className="stop-modal-img"
            fallback={<MapPin size={32} />}
          />
          {images.length > 1 && (
            <>
              <button
                type="button"
                className="stop-modal-nav is-prev"
                onClick={() => step(-1)}
                aria-label="Previous photo"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="stop-modal-nav is-next"
                onClick={() => step(1)}
                aria-label="Next photo"
              >
                <ChevronRight size={18} />
              </button>
              <span className="stop-modal-counter">
                {safeImageIndex + 1} / {images.length}
              </span>
            </>
          )}
        </div>

        {images.length > 1 && (
          <div className="stop-modal-thumbs" role="group" aria-label={`All photos of ${scene.name}`}>
            {images.map((img, idx) => (
              <button
                key={`${img.src}-${idx}`}
                type="button"
                className={cn('stop-modal-thumb', idx === safeImageIndex && 'is-active')}
                onClick={() => setImageIndex(idx)}
                aria-label={`Photo ${idx + 1} of ${scene.name}`}
                aria-pressed={idx === safeImageIndex}
              >
                <Photo
                  src={img.src}
                  alt={img.title || scene.name}
                  className="stop-modal-thumb-img"
                  fallback={<MapPin size={14} />}
                />
              </button>
            ))}
          </div>
        )}

        <div className="stop-modal-details">
          <p className="stop-modal-note">{scene.note}</p>
          <p className="stop-modal-style">
            <Sparkles size={13} aria-hidden="true" />
            <span>{scene.style}</span>
          </p>
          <div className="stop-modal-credit">
            <span>{currentImage.credit || 'Wikimedia Commons'}</span>
            {currentImage.page && (
              <a href={currentImage.page} target="_blank" rel="noreferrer noopener">
                Open photo source
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
