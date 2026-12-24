// Links people send, and saving and sharing the pictures they make

// Inside socialimpression.co the page is always /haqdara, so links stay clean and show the Haqdara preview
export const pageUrl = () => location.origin + (document.documentElement.classList.contains('haqdara-active') ? '/haqdara' : location.pathname)
// opens WhatsApp with the message ready; the person picks who gets it
export const whatsapp = text => 'https://wa.me/?text=' + encodeURIComponent(text)

const blobOf = canvas => new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(Error('no picture'))), 'image/png'))

export async function savePicture(canvas, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(await blobOf(canvas)); a.download = name + '.png'; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

// opens the phone's share sheet, or saves the picture where there is none. Returns what to tell the person
export async function sharePicture(canvas, name) {
  try {
    const file = new File([await blobOf(canvas)], name + '.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return '' }
    await savePicture(canvas, name)
    return 'Saved. Now add it to your Story.'
  } catch (e) {
    return e?.name === 'AbortError' ? '' : 'Sharing did not open. Take a screenshot instead.'
  }
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return 'Link copied.' } catch { return text }
}
