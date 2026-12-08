import type { ImagePayload } from '../types';

export interface UploadedImageItem extends ImagePayload {
  id: string;
  name: string;
  previewUrl: string;
}

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.86;

export async function processImageFile(file: File): Promise<UploadedImageItem> {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!validTypes.includes(file.type.toLowerCase())) {
    throw new Error('Zəhmət olmasa yalnız JPG, PNG və ya WEBP formatında şəkil seçin.');
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Şəkil ölçüsü 15 MB-dan böyük olmamalıdır.');
  }

  const dataUrl = await readFileAsDataUrl(file);
  const compressed = await resizeImageIfNeeded(dataUrl, file.type);

  const [header, base64Data] = compressed.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    mimeType,
    data: base64Data,
    previewUrl: compressed,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Şəkil oxunarkən xəta baş verdi.'));
      }
    };
    reader.onerror = () => reject(new Error('Şəkil faylı oxuna bilmədi.'));
    reader.readAsDataURL(file);
  });
}

function resizeImageIfNeeded(dataUrl: string, originalMime: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { width, height } = img;
      const needsResize = width > MAX_DIMENSION || height > MAX_DIMENSION;

      if (!needsResize && dataUrl.length < 1_500_000) {
        resolve(dataUrl);
        return;
      }

      const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const outputMime = originalMime === 'image/png' && !needsResize ? 'image/png' : 'image/jpeg';
      const result = canvas.toDataURL(outputMime, JPEG_QUALITY);
      resolve(result);
    };
    img.onerror = () => reject(new Error('Şəkil emal edilə bilmədi.'));
    img.src = dataUrl;
  });
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}
