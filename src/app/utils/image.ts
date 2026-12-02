const MAX_BYTES = 2 * 1024 * 1024; // the server accepts images up to 2 MB
const MAX_SIDE = 1600;             // pixels (longest side)

/**
 * Makes a photo ready to upload.
 * Phone photos are often bigger than 2 MB, so they are resized and saved as JPG.
 * A small JPG, PNG or WEBP is returned as it is.
 */
export async function prepareImage(file: File): Promise<File> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];

  if (allowed.includes(file.type) && file.size <= MAX_BYTES) {
    return file;
  }

  if (!file.type.startsWith('image/') || typeof createImageBitmap !== 'function') {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const context = canvas.getContext('2d');
    if (!context) {
      return file;
    }

    // JPG has no transparency: use a white background
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    for (const quality of [0.85, 0.75, 0.65, 0.5]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));

      if (blob && blob.size <= MAX_BYTES) {
        const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
        return new File([blob], name, { type: 'image/jpeg' });
      }
    }
  } catch {
    // If the image cannot be processed, the server will answer with a clear error
  }

  return file;
}
