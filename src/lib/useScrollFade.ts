import { useCallback, useEffect, useState } from 'react'
import { cn } from './utils'

type ScrollEdges = {
  start: boolean
  end: boolean
}

/**
 * Tracks whether a horizontal row can still scroll in either direction.
 * Pair the returned ref/className with the share of `.has-scroll-start` and
 * `.has-scroll-end` in styles.css so the row fades at the overflowing edge.
 */
export function useScrollFade<T extends HTMLElement = HTMLDivElement>() {
  const [node, setNode] = useState<T | null>(null)
  const [edges, setEdges] = useState<ScrollEdges>({ start: false, end: false })

  const ref = useCallback((element: T | null) => {
    setNode(element)
  }, [])

  useEffect(() => {
    if (!node) {
      setEdges({ start: false, end: false })
      return
    }

    let frame = 0

    const measure = () => {
      frame = 0
      const max = node.scrollWidth - node.clientWidth
      const start = node.scrollLeft > 6
      const end = max > 6 && node.scrollLeft < max - 6
      setEdges((current) => (current.start === start && current.end === end ? current : { start, end }))
    }

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure)
    }

    measure()
    node.addEventListener('scroll', schedule, { passive: true })

    const resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(node)

    const mutationObserver = new MutationObserver(schedule)
    mutationObserver.observe(node, { childList: true, subtree: true, characterData: true })

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      node.removeEventListener('scroll', schedule)
      resizeObserver.disconnect()
      mutationObserver.disconnect()
    }
  }, [node])

  return {
    ref,
    className: cn(edges.start && 'has-scroll-start', edges.end && 'has-scroll-end'),
  }
}
