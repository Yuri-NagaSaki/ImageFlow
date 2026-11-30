const MIME_EXTENSION_MAP: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'image/svg+xml': 'svg',
}

const GENERIC_PASTED_FILENAME_REGEX = /^image\.(png|jpe?g|webp|gif|bmp)$/i

function pad2(value: number): string {
  return value.toString().padStart(2, '0')
}

/**
 * Resolve a file extension from an image MIME type.
 */
export function getImageExtensionFromMime(mimeType: string): string {
  const normalized = mimeType.trim().toLowerCase().split(';')[0]
  if (MIME_EXTENSION_MAP[normalized]) {
    return MIME_EXTENSION_MAP[normalized]
  }
  if (normalized.startsWith('image/')) {
    const subtype = normalized.slice('image/'.length).split('+')[0]
    if (subtype) {
      return subtype
    }
  }
  return 'png'
}

/**
 * Generate a unique timestamped filename for pasted clipboard images.
 */
export function createPastedFilename(
  mimeType: string,
  index: number,
  now: Date = new Date()
): string {
  const datePart = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`
  const timePart = `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`
  const suffix = index > 0 ? `-${index + 1}` : ''
  const ext = getImageExtensionFromMime(mimeType)
  return `pasted-${datePart}_${timePart}${suffix}.${ext}`
}

/**
 * Check whether an event target or active element is a text-editable control.
 */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tagName = target.tagName
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true
  }
  if (target.isContentEditable) {
    return true
  }
  return Boolean(target.closest('[contenteditable="true"]'))
}

/**
 * Extract image files from clipboardData, normalizing generic pasted filenames.
 */
export function extractClipboardImageFiles(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) {
    return []
  }

  const collected: File[] = []

  const items = Array.from(clipboardData.items || [])
  for (const item of items) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) {
        collected.push(file)
      }
    }
  }

  if (collected.length === 0) {
    const files = Array.from(clipboardData.files || [])
    for (const file of files) {
      if (file.type.startsWith('image/')) {
        collected.push(file)
      }
    }
  }

  const now = new Date()
  return collected.map((file, index) => {
    if (!file.name || GENERIC_PASTED_FILENAME_REGEX.test(file.name)) {
      const mimeType = file.type || 'image/png'
      return new File([file], createPastedFilename(mimeType, index, now), {
        type: mimeType,
        lastModified: file.lastModified || now.getTime(),
      })
    }
    return file
  })
}
