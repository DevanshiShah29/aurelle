import { useLayoutEffect, type RefObject } from 'react'

/**
 * Scroll-reveal for the public landing page.
 *
 * Elements opt in with `data-reveal`. The hidden starting state is scoped to
 * `.lp-motion-ready`, which is only added here, so content stays visible when
 * JavaScript fails or reduced motion is requested. Anything already in view
 * on mount is revealed before the first paint, so visitors never wait on it.
 */
export function useReveal(rootRef: RefObject<HTMLElement | null>, revision?: unknown) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!targets.length) return

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce || typeof IntersectionObserver === 'undefined') {
      targets.forEach((target) => target.classList.add('is-revealed'))
      return
    }

    const viewportHeight = window.innerHeight
    const belowFold: HTMLElement[] = []

    root.classList.add('lp-motion-ready')
    targets.forEach((target) => {
      if (target.classList.contains('is-revealed')) return
      const rect = target.getBoundingClientRect()
      // Anything already on screen at load (or met via a deep link) appears
      // immediately; only elements below the fold wait for the observer.
      const inView = rect.top < viewportHeight * 0.92 && rect.bottom > 0
      if (inView) target.classList.add('is-revealed')
      else belowFold.push(target)
    })

    if (!belowFold.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-revealed')
          // One reveal per page visit — never replay when scrolling back up.
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
    )

    belowFold.forEach((target) => observer.observe(target))
    return () => observer.disconnect()
  }, [rootRef, revision])
}
