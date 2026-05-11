// ─── File size limit: 3.5 MB ─────────────────────────────────────────────────
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024   // 15 MB
export const MAX_FILE_SIZE_LABEL = '15 MB'

/**
 * Read a File object as a base64 data URL string.
 * Rejects if the file exceeds MAX_FILE_SIZE_BYTES.
 */
export const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      reject(new Error(`File is too large. Maximum allowed size is ${MAX_FILE_SIZE_LABEL}.`))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })

/**
 * Trigger a browser download from a base64 data URL.
 */
export const downloadBase64File = (dataUrl, fileName) => {
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = fileName || 'download'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Open a base64 data URL in a new tab (good for PDFs & images).
 */
export const openBase64InNewTab = (dataUrl) => {
  const win = window.open()
  if (!win) {
    alert('Popup blocked. Please allow popups to view the file.')
    return
  }
  win.document.write(
    `<html><body style="margin:0;background:#222">
      ${dataUrl.startsWith('data:image')
        ? `<img src="${dataUrl}" style="max-width:100%;display:block;margin:auto;" />`
        : `<iframe src="${dataUrl}" style="width:100%;height:100vh;border:none;"></iframe>`}
    </body></html>`
  )
  win.document.close()
}

export const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export const ACCEPTED_FILE_TYPES = '.pdf,image/*'
export const ACCEPTED_FILE_MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp']

export const isAcceptedFileType = (file) =>
  ACCEPTED_FILE_MIME.some((mime) => {
    if (mime.endsWith('/*')) return file.type.startsWith(mime.replace('/*', '/'))
    return file.type === mime
  })
