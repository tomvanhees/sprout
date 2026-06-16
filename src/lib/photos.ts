// Plant/note photos are copied out of the image-picker cache (which the OS can
// purge) into the app's document directory, and cleaned up on delete. A GC
// sweep reconciles files on disk against the URIs still referenced.

import * as FileSystem from 'expo-file-system/legacy';
import { newId } from '@/lib/id';

const PHOTO_DIR = `${FileSystem.documentDirectory}photos/`;

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(PHOTO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
  }
}

function extFromUri(uri: string): string {
  const m = uri.match(/\.(\w{2,4})(\?|$)/);
  return m ? `.${m[1].toLowerCase()}` : '.jpg';
}

/** Copy a picked image into durable storage; returns the stored file URI. */
export async function savePhoto(srcUri: string): Promise<string> {
  await ensureDir();
  const dest = `${PHOTO_DIR}${newId()}${extFromUri(srcUri)}`;
  await FileSystem.copyAsync({ from: srcUri, to: dest });
  return dest;
}

/** Delete a stored photo (no-op if it isn't one of ours or doesn't exist). */
export async function deletePhoto(uri?: string | null): Promise<void> {
  if (!uri || !uri.startsWith(PHOTO_DIR)) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // ignore
  }
}

/** Remove stored photos no longer referenced by any plant/event. */
export async function gcOrphans(referenced: (string | null | undefined)[]): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(PHOTO_DIR);
    if (!info.exists) return;
    const keep = new Set(referenced.filter(Boolean) as string[]);
    const files = await FileSystem.readDirectoryAsync(PHOTO_DIR);
    await Promise.all(
      files
        .map((f) => `${PHOTO_DIR}${f}`)
        .filter((uri) => !keep.has(uri))
        .map((uri) => FileSystem.deleteAsync(uri, { idempotent: true }))
    );
  } catch {
    // best-effort
  }
}

/** Read a stored photo as base64 (for export). */
export async function photoToBase64(uri?: string | null): Promise<string | null> {
  if (!uri) return null;
  try {
    const data = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `${extFromUri(uri)}|${data}`;
  } catch {
    return null;
  }
}

/** Write a base64 payload (from export) back to a stored file; returns the URI. */
export async function base64ToPhoto(payload?: string | null): Promise<string | null> {
  if (!payload) return null;
  await ensureDir();
  const sep = payload.indexOf('|');
  const ext = sep > 0 ? payload.slice(0, sep) : '.jpg';
  const data = sep > 0 ? payload.slice(sep + 1) : payload;
  const dest = `${PHOTO_DIR}${newId()}${ext}`;
  try {
    await FileSystem.writeAsStringAsync(dest, data, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return dest;
  } catch {
    return null;
  }
}
