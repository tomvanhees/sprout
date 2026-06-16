// Versioned JSON backup: a single self-contained file (photos embedded as
// base64) that can be shared and re-imported, including across schema versions.

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { z } from 'zod';
import Constants from 'expo-constants';
import { CareEvent, Plant, Settings } from '@/types';
import { exportAll, replaceAll } from '@/db/repositories';
import { SCHEMA_VERSION } from '@/db/migrations';
import { CATALOG_VERSION } from '@/data/plants';
import { base64ToPhoto, photoToBase64 } from '@/lib/photos';
import { nowTimestamp } from '@/lib/dates';

const BACKUP_NAME = 'sprout-backup.json';

const envelopeSchema = z.object({
  app: z.string().optional(),
  schemaVersion: z.number(),
  catalogVersion: z.number().optional(),
  exportedAt: z.string().optional(),
  data: z.object({
    rooms: z.array(z.record(z.string(), z.any())),
    plants: z.array(z.record(z.string(), z.any())),
    tasks: z.array(z.record(z.string(), z.any())),
    events: z.array(z.record(z.string(), z.any())),
    settings: z.object({
      hemisphere: z.enum(['north', 'south']),
      notificationsEnabled: z.boolean(),
      reminderHour: z.number(),
    }),
  }),
});

export type Envelope = z.infer<typeof envelopeSchema>;

/** Build the backup file and open the OS share sheet. */
export async function exportData(): Promise<void> {
  const all = exportAll();

  const plants = await Promise.all(
    all.plants.map(async (p) => ({ ...p, photoData: await photoToBase64(p.photoUri) }))
  );
  const events = await Promise.all(
    all.events.map(async (e) => ({ ...e, photoData: await photoToBase64(e.photoUri) }))
  );

  const envelope: Envelope & { data: any } = {
    app: Constants.expoConfig?.version ?? '1.0.0',
    schemaVersion: SCHEMA_VERSION,
    catalogVersion: CATALOG_VERSION,
    exportedAt: nowTimestamp(),
    data: { rooms: all.rooms, plants, tasks: all.tasks, events, settings: all.settings },
  };

  const path = `${FileSystem.documentDirectory}${BACKUP_NAME}`;
  await FileSystem.writeAsStringAsync(path, JSON.stringify(envelope));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: 'Export Sprout data' });
  }
}

export interface ImportResult {
  rooms: number;
  plants: number;
}

/** Pick a backup file, validate, auto-backup current data, then replace-all. */
export async function importData(): Promise<ImportResult | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
  });
  if (picked.canceled || !picked.assets?.length) return null;

  const raw = await FileSystem.readAsStringAsync(picked.assets[0].uri);
  const parsed = envelopeSchema.parse(JSON.parse(raw)); // throws on invalid

  // Auto-backup current DB before we overwrite it (rollback safety net).
  try {
    const current = exportAll();
    await FileSystem.writeAsStringAsync(
      `${FileSystem.documentDirectory}sprout-backup-before-import.json`,
      JSON.stringify({ schemaVersion: SCHEMA_VERSION, data: current })
    );
  } catch {
    // non-fatal
  }

  // Restore photos from base64 to disk and rewrite the URIs.
  const plants: Plant[] = await Promise.all(
    parsed.data.plants.map(async (p: any) => {
      const { photoData, ...rest } = p;
      const photoUri = photoData ? await base64ToPhoto(photoData) : (rest.photoUri ?? null);
      return { ...rest, photoUri } as Plant;
    })
  );
  const events: CareEvent[] = await Promise.all(
    parsed.data.events.map(async (e: any) => {
      const { photoData, ...rest } = e;
      const photoUri = photoData ? await base64ToPhoto(photoData) : (rest.photoUri ?? null);
      return { ...rest, photoUri } as CareEvent;
    })
  );

  const settings: Settings = parsed.data.settings;
  replaceAll({
    rooms: parsed.data.rooms as any,
    plants,
    tasks: parsed.data.tasks as any,
    events,
    settings,
  });

  return { rooms: parsed.data.rooms.length, plants: plants.length };
}
