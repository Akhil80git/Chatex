const MAX_AVATAR_DATA_URL_LENGTH = 36_000;

export function sanitizeAvatarUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > MAX_AVATAR_DATA_URL_LENGTH) return '';
  if (
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/webp;base64,') ||
    trimmed.startsWith('/src/assets/images/')
  ) {
    return trimmed;
  }
  return '';
}

/**
 * Center-crops and compresses a user-selected image file into a compact square JPEG data URL
 * so it saves cleanly in localStorage and syncs reliably to online peers.
 */
export async function compressAvatarFile(file: File, targetSize = 180): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick a photo under 15 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image. Try another photo.'));
      el.src = objectUrl;
    });

    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, ((img.naturalWidth || img.width) - side) / 2);
    const sy = Math.max(0, ((img.naturalHeight || img.height) - side) / 2);

    const sizesToTry = [targetSize, 144, 112];
    const qualities = [0.8, 0.65, 0.5];

    for (const size of sizesToTry) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Image processing is not supported in this browser.');
      }
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

      for (const quality of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= MAX_AVATAR_DATA_URL_LENGTH) {
          return dataUrl;
        }
      }
    }

    throw new Error('Could not compress this photo small enough. Try another image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
