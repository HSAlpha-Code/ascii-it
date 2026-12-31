function inspect(buf) {
  const v = new DataView(buf),
    b = (i) => v.getUint8(i),
    word = (i) => v.getUint16(i),
    tag = (i) => v.getUint32(i)
  if (tag(0) === 0x89504e47 && tag(4) === 0x0d0a1a0a && tag(12) === 0x49484452)
    return ['image/png', tag(16), tag(20)]
  if (word(0) === 0xffd8) {
    let p = 2
    while (p < v.byteLength - 8 && b(p) === 255) {
      while (b(p) === 255) p++
      const type = b(p++),
        size = word(p)
      if (size < 2 || type === 218) break
      if ([192, 193, 194].includes(type)) return ['image/jpeg', word(p + 5), word(p + 3)]
      p += size
    }
  }
  if (tag(0) === 0x52494646 && tag(8) === 0x57454250) {
    const le = (i) => v.getUint32(i, true)
    if (tag(12) === 0x56503858)
      return ['image/webp', 1 + (le(24) & 0xffffff), 1 + (le(27) & 0xffffff)]
    if (tag(12) === 0x5650384c) {
      const d = le(21)
      return ['image/webp', 1 + (d & 16383), 1 + ((d >>> 14) & 16383)]
    }
    if (tag(12) === 0x56503820)
      return ['image/webp', v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383]
  }
}
export async function readPhoto(file) {
  if (file.size > 25 * 1024 * 1024) throw Error('File too large. Choose a photo under 25 MB.')
  const buffer = await file.arrayBuffer()
  let info
  try {
    info = inspect(buffer)
  } catch {}
  if (!info) throw Error('Choose a valid JPG, PNG or WebP image.')
  const [type, w, h] = info
  if (!w || !h || w * h > 50000000 || Math.max(w, h) > 16384)
    throw Error('Use a photo under 50 MP and 16,384 px per side.')
  if (Math.max(w / h, h / w) > 10) throw Error('Crop this image to a shape between 1:10 and 10:1.')
  try {
    return await createImageBitmap(new Blob([buffer], { type }), { imageOrientation: 'from-image' })
  } catch {
    throw Error('Could not read that photo. Try saving it as a new JPG or PNG.')
  }
}
