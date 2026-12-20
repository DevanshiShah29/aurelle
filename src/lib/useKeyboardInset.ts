import { useEffect, useState } from 'react'

// iOS Safari ignores `interactive-widget=resizes-content`, so opening the
// on-screen keyboard overlays the bottom of a fixed bottom sheet instead of
// shrinking the layout viewport. We measure the overlap through the visual
// viewport and expose it so the sheet can lift itself above the keyboard.
//
// Android Chrome honours `interactive-widget=resizes-content` and resizes the
// layout viewport (so `window.innerHeight` already tracks the visual viewport),
// and desktop has no software keyboard. Both therefore read a 0 inset and are
// left untouched.
//
// No double-counting: the inset is `window.innerHeight - visualViewport.height`.
// On iOS the layout viewport does not resize when the keyboard opens, so this is
// exactly the keyboard height, counted once. If a browser ever *does* resize the
// layout viewport for the keyboard, the same subtraction collapses toward 0 and
// the lift self-neutralises. On dismissal the inset returns to 0 and the sheet
// falls back to its original height with no leftover spacing.

function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

function readKeyboardInset(): number {
  if (!isIOS()) return 0
  const vv = window.visualViewport
  if (!vv) return 0
  const inset = window.innerHeight - vv.height
  return inset > 0 ? Math.round(inset) : 0
}

/**
 * Returns the height of the on-screen keyboard currently covering the bottom of
 * the viewport, in CSS pixels (0 when closed or on non-iOS browsers). Listens
 * only while `active` is true so no listeners run when no sheet is open.
 */
export function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0)

  useEffect(() => {
    if (!active) {
      setInset(0)
      return
    }
    const vv = window.visualViewport
    if (!vv) return

    const update = () => setInset(readKeyboardInset())
    update()

    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [active])

  return inset
}
