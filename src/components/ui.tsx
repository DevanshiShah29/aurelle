import { AlertCircle, Heart, Undo2, X } from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useWardrobe } from '../context/WardrobeContext'
import { cacheImageOffline, extractApiImageHash, getOfflineImageObjectUrl } from '../lib/imageCache'
import { getTrimmedImageUrl } from '../lib/imageTrim'
import { useKeyboardInset } from '../lib/useKeyboardInset'
import { cn } from '../lib/utils'

// Body scroll is locked while any modal is open. Dialogs can stack (e.g. a
// confirm dialog on top of the item editor), so each lock is counted and the
// original overflow is only restored once the last dialog has closed.
let scrollLockCount = 0
let scrollLockOverflow = ''

// Dialogs can stack (a guard guide or confirmation on top of the item editor).
// Only the topmost dialog should answer Escape or trap Tab, otherwise a single
// Escape would close both layers at once.
const modalStack: symbol[] = []

function lockBodyScroll() {
  if (scrollLockCount === 0) {
    scrollLockOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  scrollLockCount += 1

  let released = false
  return () => {
    if (released) return
    released = true
    scrollLockCount = Math.max(0, scrollLockCount - 1)
    if (scrollLockCount === 0) {
      document.body.style.overflow = scrollLockOverflow
    }
  }
}

export function Modal({
  open,
  onClose,
  title,
  kicker,
  headerLeading,
  children,
  footer,
  size = 'medium',
  variant = 'card',
  className,
}: {
  open: boolean
  onClose: () => void
  title: string
  kicker?: ReactNode
  headerLeading?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'small' | 'medium' | 'large'
  variant?: 'card' | 'sheet'
  className?: string
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)
  const keyboardInset = useKeyboardInset(open && variant === 'sheet')

  // Capture the trigger before React's autoFocus moves focus into the dialog.
  if (open && !wasOpenRef.current && typeof document !== 'undefined') {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
  }
  wasOpenRef.current = open

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useLayoutEffect(() => {
    if (!open) return
    const panel = panelRef.current
    if (panel && !panel.contains(document.activeElement)) {
      panel.focus({ preventScroll: true })
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const previouslyFocused = returnFocusRef.current
    const modalId = Symbol('modal')
    modalStack.push(modalId)

    const getFocusable = () =>
      panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((element) => element.offsetParent !== null || element === document.activeElement)
        : []

    const handleKey = (event: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== modalId) return
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const focusable = getFocusable()
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus({ preventScroll: true })
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (document.activeElement === panel) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
        return
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKey)
    const releaseScrollLock = lockBodyScroll()
    return () => {
      const index = modalStack.indexOf(modalId)
      if (index !== -1) modalStack.splice(index, 1)
      document.removeEventListener('keydown', handleKey)
      releaseScrollLock()
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  // Lift a bottom sheet above the iOS on-screen keyboard (see useKeyboardInset).
  const sheetKeyboardStyle: CSSProperties | undefined =
    variant === 'sheet' && keyboardInset > 0
      ? ({ '--keyboard-inset': `${keyboardInset}px` } as CSSProperties)
      : undefined

  return createPortal(
    <div
      className={cn('modal-backdrop', variant === 'sheet' && 'is-sheet')}
      role="presentation"
      onMouseDown={onClose}
      style={sheetKeyboardStyle}
    >
      <div
        ref={panelRef}
        className={cn('modal-panel', `modal-${size}`, variant === 'sheet' && 'modal-sheet', className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {variant === 'sheet' && <div className="modal-grabber" aria-hidden="true" />}
        <div className="modal-header">
          {headerLeading ? (
            <div className="modal-header-main">
              {headerLeading}
              <div className="modal-header-titles">
                {kicker && <p className="eyebrow">{kicker}</p>}
                <h2 id={titleId}>{title}</h2>
              </div>
            </div>
          ) : (
            <div>
              {kicker && <p className="eyebrow">{kicker}</p>}
              <h2 id={titleId}>{title}</h2>
            </div>
          )}
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog">
            <X size={19} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  details,
  confirmLabel = 'Delete',
  cancelLabel = 'Keep it',
  onConfirm,
  onClose,
  tone = 'danger',
}: {
  open: boolean
  title: string
  message: string
  details?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onClose: () => void
  tone?: 'danger' | 'neutral'
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      kicker="Just checking"
      size="small"
      variant="sheet"
      footer={
        <>
          <button type="button" className="button button-quiet" onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={cn('button', tone === 'danger' ? 'button-danger' : 'button-primary')}
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="body-copy">{message}</p>
      {details}
    </Modal>
  )
}

export function Toast() {
  const { toast, dismissToast } = useWardrobe()
  return (
    <>
      <span className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {toast ?? ''}
      </span>
      {toast && (
        <button type="button" className="toast" onClick={dismissToast}>
          <span className="toast-dot" />
          {toast}
        </button>
      )}
    </>
  )
}

/**
 * App-level, in-memory undo offer for Mark as owned. It lives outside the
 * ordinary toast timer so unrelated notices cannot replace or auto-hide it.
 */
export function WishlistUndoNotice() {
  const { state, wishlistUndo, undoWishlistOwned, dismissWishlistUndo, notify } = useWardrobe()
  if (!wishlistUndo) return null
  const currentItem = state.wardrobe.find((item) => item.id === wishlistUndo.itemId)
  const itemName = currentItem?.name ?? wishlistUndo.itemName

  return (
    <div className="undo-notice" role="status" aria-live="polite" aria-atomic="true">
      <span className="undo-notice-dot" aria-hidden="true" />
      <p className="undo-notice-copy">
        <strong>{itemName}</strong> moved to owned.
      </p>
      <div className="undo-notice-actions">
        <button
          type="button"
          className="undo-notice-button"
          aria-label={`Undo moving ${itemName} to owned`}
          onClick={() => {
            const undone = undoWishlistOwned()
            notify(
              undone
                ? `${itemName} is back on your wishlist`
                : 'No change was made — that piece can no longer be undone.',
            )
          }}
        >
          <Undo2 size={14} aria-hidden="true" />
          Undo
        </button>
        <button
          type="button"
          className="undo-notice-dismiss"
          onClick={dismissWishlistUndo}
          aria-label="Dismiss undo notice"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export function EmptyState({
  icon,
  eyebrow,
  title,
  copy,
  action,
}: {
  icon: ReactNode
  eyebrow?: string
  title: string
  copy: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <div className="empty-illustration">
        <span className="empty-orbit empty-orbit-one" />
        <span className="empty-orbit empty-orbit-two" />
        <div className="empty-icon">{icon}</div>
      </div>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h3>{title}</h3>
      <p>{copy}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  )
}

export function Photo({
  src,
  alt,
  className,
  fallback,
  width,
  height,
  trimTransparent = false,
}: {
  src: string
  alt: string
  className?: string
  fallback?: ReactNode
  width?: number
  height?: number
  /** Crop transparent padding so the visible garment controls its own size. */
  trimTransparent?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const [resolvedSrc, setResolvedSrc] = useState(src)
  const [trimmedSrc, setTrimmedSrc] = useState<string | null>(null)
  const [trimPending, setTrimPending] = useState(false)
  const triedOffline = useRef(false)

  useEffect(() => {
    setFailed(false)
    setResolvedSrc(src)
    setTrimmedSrc(null)
    setTrimPending(false)
    triedOffline.current = false
  }, [src])

  useEffect(() => {
    if (!trimTransparent || !resolvedSrc || failed) {
      setTrimmedSrc(null)
      setTrimPending(false)
      return
    }
    let active = true
    setTrimPending(true)
    void getTrimmedImageUrl(resolvedSrc).then((url) => {
      if (!active) return
      setTrimmedSrc(url)
      setTrimPending(false)
    })
    return () => {
      active = false
    }
  }, [trimTransparent, resolvedSrc, failed])

  const handleLoad = () => {
    if (extractApiImageHash(src)) {
      void cacheImageOffline(src)
    }
  }

  const handleError = () => {
    if (!triedOffline.current && extractApiImageHash(src)) {
      triedOffline.current = true
      void getOfflineImageObjectUrl(src).then((offlineUrl) => {
        if (offlineUrl) {
          setResolvedSrc(offlineUrl)
        } else {
          setFailed(true)
        }
      })
      return
    }
    setFailed(true)
  }

  if (!src || failed) {
    return <div className={cn('photo-fallback', className)}>{fallback ?? <span>No photo</span>}</div>
  }

  return (
    <img
      src={trimmedSrc ?? resolvedSrc}
      alt={alt}
      className={cn(className, trimPending && 'photo-trim-pending')}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      draggable={false}
      onLoad={handleLoad}
      onError={handleError}
    />
  )
}

export type StatusTone = 'complete' | 'partial' | 'empty'

export function StatusDot({ status }: { status: StatusTone }) {
  return <span className={cn('status-dot', `status-${status}`)} />
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p className="form-error" role="alert">
      <AlertCircle size={14} aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export function StatusLabel({
  tone,
  children,
  className,
}: {
  tone: StatusTone
  children: ReactNode
  className?: string
}) {
  return (
    <span className={cn('status-label', `status-label-${tone}`, className)}>
      <StatusDot status={tone} />
      {children}
    </span>
  )
}

/**
 * A quiet, repeated marker for pieces that are saved for inspiration but are
 * not physically in the wardrobe. Ownership never replaces favourite or any
 * other wardrobe status, so this badge only ever describes ownership.
 */
export function OwnershipBadge({
  compact = false,
  className,
}: {
  compact?: boolean
  className?: string
}) {
  return (
    <span
      className={cn('ownership-badge', compact && 'is-compact', className)}
      title="Wishlist piece — kept for inspiration, not in your wardrobe yet"
    >
      <Heart size={compact ? 9 : 11} fill="currentColor" aria-hidden="true" />
      Wishlist
    </span>
  )
}

export function FilterChip({
  active,
  count,
  leading,
  onClick,
  children,
  className,
}: {
  active?: boolean
  count?: number
  leading?: ReactNode
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      className={cn('filter-chip', active && 'is-active', className)}
      aria-pressed={active}
      onClick={onClick}
    >
      {leading}
      {children}
      {count != null && <span>{count}</span>}
    </button>
  )
}
