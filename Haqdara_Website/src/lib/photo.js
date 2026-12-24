// Reads a chosen photo on the device and makes it a sensible size. It is never uploaded.
export async function readPhoto(file) {
  const url = URL.createObjectURL(file)
  try {
    const im = new Image()
    im.src = url
    await im.decode()
    const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k))
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
    return c
  } finally { URL.revokeObjectURL(url) }
}
