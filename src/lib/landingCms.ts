import { useEffect, useState } from 'react'
import { fileToImageDataUrl } from './background'
import {
  DEFAULT_LANDING_CONTENT,
  mergeLandingContent,
  type LandingContent,
} from './landingContent'

const API_PATH = '/api/landing'
const UPLOAD_PATH = '/api/landing/upload'
const CACHE_KEY = 'aurelle:landing-content:v1'
const PREVIEW_KEY = 'aurelle:landing-preview:v1'
const CONTENT_EVENT = 'aurelle:landing-content-change'
const PREVIEW_EVENT = 'aurelle:landing-preview-change'
const READ_TIMEOUT_MS = 8_000
const WRITE_TIMEOUT_MS = 30_000

export interface LandingSnapshot {
  content: LandingContent
  revision: number
  updatedAt: string | null
}

export interface LandingImage {
  id: string
  url: string
  mime: string
  byteSize: number
  label: string | null
  width: number | null
  height: number | null
  createdAt: string
}

export type SaveLandingResult =
  | ({ ok: true } & LandingSnapshot)
  | { ok: false; conflict?: boolean; unauthorized?: boolean; error: string }

export type UploadLandingResult =
  | { ok: true; image: LandingImage }
  | { ok: false; error: string }

let cachedSnapshot: LandingSnapshot | null = null

function parseCachedContent(raw: string | null): LandingContent | null {
  if (!raw) return null
  try {
    return mergeLandingContent(JSON.parse(raw))
  } catch {
    return null
  }
}

function readCachedContent(): LandingContent | null {
  try {
    return parseCachedContent(window.localStorage.getItem(CACHE_KEY))
  } catch {
    return null
  }
}

function writeCachedContent(content: LandingContent): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(content))
  } catch {
    // Private mode or full storage: the in-memory cache still works.
  }
  window.dispatchEvent(new CustomEvent(CONTENT_EVENT, { detail: content }))
}

/** Updates live landing-page consumers when content changes in another tab. */
export function subscribeLandingContent(
  listener: (content: LandingContent) => void,
): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== CACHE_KEY && event.key !== null) return
    const content = parseCachedContent(event.newValue)
    if (content) listener(content)
  }
  const onLocal = (event: Event) => {
    const detail = (event as CustomEvent<LandingContent>).detail
    if (detail) listener(mergeLandingContent(detail))
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CONTENT_EVENT, onLocal)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CONTENT_EVENT, onLocal)
  }
}

/**
 * Loads the published landing page content. Returns null when the API is
 * unreachable so the caller can keep showing the bundled defaults.
 */
export async function fetchLandingSnapshot(): Promise<LandingSnapshot | null> {
  try {
    const response = await fetch(API_PATH, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    })
    if (!response.ok) return null

    const payload = (await response.json()) as {
      content?: unknown
      revision?: unknown
      updatedAt?: unknown
    }
    const content =
      payload.content === null || payload.content === undefined
        ? DEFAULT_LANDING_CONTENT
        : mergeLandingContent(payload.content)
    const snapshot: LandingSnapshot = {
      content,
      revision: Number(payload.revision) || 0,
      updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : null,
    }
    cachedSnapshot = snapshot
    writeCachedContent(content)
    return snapshot
  } catch {
    return null
  }
}

/** Public landing page content: cached default first, then live content. */
export function useLandingContent(enabled = true): LandingContent {
  const [content, setContent] = useState<LandingContent>(
    () => cachedSnapshot?.content ?? readCachedContent() ?? DEFAULT_LANDING_CONTENT,
  )

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    const applyContent = (next: LandingContent) => {
      if (cancelled) return
      if (cachedSnapshot) cachedSnapshot = { ...cachedSnapshot, content: next }
      setContent(next)
    }
    const unsubscribe = subscribeLandingContent(applyContent)
    void fetchLandingSnapshot().then((snapshot) => {
      if (!cancelled && snapshot) applyContent(snapshot.content)
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [enabled])

  return content
}

export async function saveLandingContent(
  content: LandingContent,
  expectedRevision: number,
): Promise<SaveLandingResult> {
  try {
    const response = await fetch(API_PATH, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, expectedRevision }),
      signal: AbortSignal.timeout(WRITE_TIMEOUT_MS),
    })
    const payload = (await response.json().catch(() => null)) as {
      content?: unknown
      revision?: number
      updatedAt?: string
      error?: string
    } | null

    if (response.status === 409) {
      return {
        ok: false,
        conflict: true,
        error: 'This page was updated in another tab or device. Load the latest version before saving.',
      }
    }
    if (response.status === 401) {
      return {
        ok: false,
        unauthorized: true,
        error: 'Your session has expired. Please sign in again to save changes.',
      }
    }
    if (!response.ok) {
      return { ok: false, error: payload?.error ?? 'Could not save your changes. Please try again.' }
    }

    const savedContent = payload?.content ? mergeLandingContent(payload.content) : content
    const snapshot: LandingSnapshot = {
      content: savedContent,
      revision: Number(payload?.revision) || expectedRevision + 1,
      updatedAt: typeof payload?.updatedAt === 'string' ? payload.updatedAt : null,
    }
    cachedSnapshot = snapshot
    writeCachedContent(savedContent)
    return { ok: true, ...snapshot }
  } catch {
    return {
      ok: false,
      error: 'Could not reach the server. Check your connection and try again.',
    }
  }
}

const MAX_UPLOAD_DATA_URL_LENGTH = 3_500_000

export async function uploadLandingImage(file: File): Promise<UploadLandingResult> {
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Please choose an image file.' }
  }

  let dataUrl: string
  try {
    dataUrl = await fileToImageDataUrl(file, 1800, 0.86)
    if (dataUrl.length > MAX_UPLOAD_DATA_URL_LENGTH) {
      dataUrl = await fileToImageDataUrl(file, 1400, 0.78)
    }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Your browser could not process that image.',
    }
  }

  if (dataUrl.length > MAX_UPLOAD_DATA_URL_LENGTH) {
    return {
      ok: false,
      error: 'That image is still too large after compression. Please choose a smaller image.',
    }
  }

  try {
    const response = await fetch(UPLOAD_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, label: file.name }),
      signal: AbortSignal.timeout(60_000),
    })
    const payload = (await response.json().catch(() => null)) as {
      image?: LandingImage
      error?: string
    } | null

    if (response.status === 401) {
      return {
        ok: false,
        error: 'Your session has expired. Please sign in again to upload images.',
      }
    }
    if (!response.ok || !payload?.image?.url) {
      return { ok: false, error: payload?.error ?? 'Could not upload that image. Please try again.' }
    }
    return { ok: true, image: payload.image }
  } catch {
    return {
      ok: false,
      error: 'Could not reach the server. Check your connection and try again.',
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Draft preview hand-off (admin editor -> preview tab)                       */
/* -------------------------------------------------------------------------- */

function readPreviewRaw(): string | null {
  try {
    const local = window.localStorage.getItem(PREVIEW_KEY)
    if (local) return local
  } catch {
    // Storage can be unavailable in private mode.
  }
  try {
    return window.sessionStorage.getItem(PREVIEW_KEY)
  } catch {
    return null
  }
}

export function savePreviewDraft(content: LandingContent): void {
  const serialized = JSON.stringify(content)
  try {
    window.localStorage.setItem(PREVIEW_KEY, serialized)
  } catch {
    try {
      window.sessionStorage.setItem(PREVIEW_KEY, serialized)
    } catch {
      // The preview falls back to the published page if storage is unavailable.
    }
  }
  window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: content }))
}

export function readPreviewDraft(): LandingContent | null {
  try {
    const raw = readPreviewRaw()
    if (!raw) return null
    return mergeLandingContent(JSON.parse(raw))
  } catch {
    return null
  }
}

/** Keeps an open preview tab in sync as the editor draft changes. */
export function subscribePreviewDraft(
  listener: (content: LandingContent | null) => void,
): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PREVIEW_KEY && event.key !== null) return
    try {
      listener(event.newValue ? mergeLandingContent(JSON.parse(event.newValue)) : null)
    } catch {
      listener(null)
    }
  }
  const onLocal = (event: Event) => {
    const detail = (event as CustomEvent<LandingContent>).detail
    listener(detail ? mergeLandingContent(detail) : readPreviewDraft())
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(PREVIEW_EVENT, onLocal)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(PREVIEW_EVENT, onLocal)
  }
}
