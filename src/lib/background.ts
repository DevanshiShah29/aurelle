const MAX_IMAGE_DIMENSION = 1500
const MAX_FILE_BYTES = 25 * 1024 * 1024

export type RemovalStage = 'downloading' | 'processing'

export interface RemovalProgress {
  stage: RemovalStage
  percent: number
}

function assertImageFile(file: File) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.')
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('That image is larger than 25 MB. Please choose a smaller photo.')
  }
}

function parseHttpUrl(value: string): URL {
  const trimmed = value.trim()
  if (!trimmed) throw new Error('Paste an image link first.')

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    throw new Error('Please paste a full image link that starts with http:// or https://.')
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only http and https image links are supported.')
  }

  return url
}

async function fetchImageBlob(value: string): Promise<Blob> {
  const url = parseHttpUrl(value)

  let response: Response
  try {
    response = await fetch(url.toString(), { mode: 'cors', credentials: 'omit' })
  } catch {
    throw new Error(
      'That image link could not be fetched — the site may block direct downloads. Try right-click → “Copy image”, then upload it instead.',
    )
  }

  if (!response.ok) {
    throw new Error(`That image link returned an error (${response.status}).`)
  }

  const blob = await response.blob()
  if (blob.size === 0) {
    throw new Error('That image link was empty.')
  }
  if (blob.size > MAX_FILE_BYTES) {
    throw new Error('That image is larger than 25 MB. Please use a smaller image.')
  }

  const looksLikeImage =
    blob.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif)$/i.test(url.pathname)
  if (!looksLikeImage) {
    throw new Error(
      'That link does not look like an image. Paste a direct link to a .jpg, .png or .webp file.',
    )
  }

  return blob
}

async function resizeImageBlob(
  blob: Blob,
  maxDimension = MAX_IMAGE_DIMENSION,
  quality = 0.92,
): Promise<Blob> {
  const objectUrl = URL.createObjectURL(blob)

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () =>
        reject(new Error('This image could not be opened. Try a JPG, PNG or WebP image.'))
      element.src = objectUrl
    })

    const naturalWidth = image.naturalWidth || image.width
    const naturalHeight = image.naturalHeight || image.height
    if (!naturalWidth || !naturalHeight) {
      throw new Error('This image has no dimensions.')
    }

    const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight))
    const width = Math.max(1, Math.round(naturalWidth * scale))
    const height = Math.max(1, Math.round(naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser could not process the image.')
    context.drawImage(image, 0, 0, width, height)

    const output = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/webp', quality)
    })
    if (!output) throw new Error('Your browser could not process the image.')

    return output
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Your browser could not read that image.'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Resizes an uploaded image file on-device and encodes it as a WebP data URL.
 */
export async function fileToImageDataUrl(
  file: File,
  maxDimension = MAX_IMAGE_DIMENSION,
  quality = 0.86,
): Promise<string> {
  assertImageFile(file)
  const resized = await resizeImageBlob(file, maxDimension, quality)
  return blobToDataUrl(resized)
}

/**
 * Downloads/covers an image (from a file or a direct http(s) URL) and stores it
 * as a compressed data URL, without touching its background.
 */
export async function imageUrlToDataUrl(
  value: string,
  maxDimension = MAX_IMAGE_DIMENSION,
): Promise<string> {
  const blob = await fetchImageBlob(value)
  const resized = await resizeImageBlob(blob, maxDimension)
  return blobToDataUrl(resized)
}

/**
 * Runs the on-device background remover on a file or a direct image URL and
 * returns the cut-out as a transparent data URL.
 */
export async function removeImageBackground(
  source: File | string,
  onProgress?: (progress: RemovalProgress) => void,
): Promise<string> {
  let rawBlob: Blob
  if (source instanceof File) {
    assertImageFile(source)
    rawBlob = source
  } else {
    rawBlob = await fetchImageBlob(source)
  }

  const prepared = await resizeImageBlob(rawBlob)

  // Loaded lazily so the heavy model/runtime never touches the initial bundle.
  let removeBackground: typeof import('@imgly/background-removal')['removeBackground']
  try {
    ;({ removeBackground } = await import('@imgly/background-removal'))
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : ''
    if (/Failed to fetch dynamically imported module|Importing a module script failed/i.test(message)) {
      throw new Error(
        import.meta.env.DEV
          ? 'The background remover could not load its dev bundle. Refresh the page and try again, or turn off “Remove background” to save the photo as-is.'
          : 'The background remover could not load. Check your connection and try again, or turn off “Remove background” to save the photo as-is.',
      )
    }
    throw caught
  }

  const result = await removeBackground(prepared, {
    model: 'isnet_fp16',
    device: 'cpu',
    output: { format: 'image/webp', quality: 0.9 },
    progress: (key, current, total) => {
      if (!onProgress) return
      const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0
      onProgress({ stage: key.startsWith('fetch') ? 'downloading' : 'processing', percent })
    },
  })

  return blobToDataUrl(result)
}
