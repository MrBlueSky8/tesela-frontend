/**
 * Reduccion de fotos en el navegador antes de subirlas (S5, Hito 5): las
 * fotos del celular pesan varios MB y el trabajo en campo suele tener mala
 * senal. Se dejan en un lado mayor de 1600 px, en JPEG.
 */

export const MAX_SIDE = 1600;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Medidas finales conservando la proporcion; sin cambio si ya entra. */
export function targetSize(width: number, height: number, maxSide = MAX_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide || longest === 0) {
    return { width, height };
  }
  const scale = maxSide / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Nombre del archivo reducido: misma base, extension .jpg. */
export function reducedName(original: string): string {
  const base = original.replace(/\.[^.]+$/, '') || 'foto';
  return `${base}.jpg`;
}

/**
 * Devuelve la foto lista para subir. Si el navegador no puede reducirla, o
 * ya es chica, va tal cual (el backend valida tipo y tamaño de todos modos).
 */
export async function prepareImage(file: File): Promise<{ blob: Blob; name: string }> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    return { blob: file, name: file.name };
  }
  try {
    const bitmap = await createImageBitmap(file);
    const size = targetSize(bitmap.width, bitmap.height);
    if (size.width === bitmap.width && file.size <= 1024 * 1024) {
      bitmap.close();
      return { blob: file, name: file.name };
    }
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    return blob ? { blob, name: reducedName(file.name) } : { blob: file, name: file.name };
  } catch {
    return { blob: file, name: file.name };
  }
}
