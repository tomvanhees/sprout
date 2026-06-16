import { create } from 'zustand';
import {
  CareEvent,
  CareTask,
  LightLevel,
  MoistureFeedback,
  Plant,
  Room,
  Settings,
  SoilType,
  TaskKind,
  ThirstLevel,
} from '@/types';
import * as repo from '@/db/repositories';
import { completeTask as engineComplete, computeNextDue, deferTask as engineDefer, suggestTask, tasksDueWithin } from '@/lib/careEngine';
import { taskDef } from '@/lib/taskDefinitions';
import { DEFAULT_TASK_KINDS } from '@/lib/taskDefinitions';
import { DateOnly, todayISO, nowTimestamp } from '@/lib/dates';
import { newId } from '@/lib/id';
import { deletePhoto, gcOrphans } from '@/lib/photos';
import { rescheduleAll } from '@/lib/notifications';
import { exportData as backupExport, importData as backupImport } from '@/lib/backup';

export interface AddPlantInput {
  name: string;
  roomId?: string | null;
  photoUri?: string | null;
  speciesId?: string | null;
  speciesCatalogVersion?: number | null;
  heightCm: number;
  thirst: ThirstLevel;
  light: LightLevel;
  soil: SoilType;
  potDiameterCm: number;
  lastWateredAt?: DateOnly | null;
  lastRepottedAt?: DateOnly | null;
  repotEveryMonths?: number | null;
  fertilizeEveryDays?: number | null;
}

interface StoreState {
  hydrated: boolean;
  rooms: Room[];
  plants: Plant[];
  tasks: CareTask[];
  events: CareEvent[];
  settings: Settings;

  hydrate: () => void;

  addRoom: (name: string) => void;
  renameRoom: (id: string, name: string) => void;
  removeRoom: (id: string) => void;

  addPlant: (input: AddPlantInput) => string;
  updatePlant: (id: string, patch: Partial<Plant>, recomputeOverridden?: boolean) => void;
  removePlant: (id: string) => void;

  completeTask: (taskId: string, when?: DateOnly, feedback?: MoistureFeedback) => void;
  deferTask: (taskId: string) => void;
  completeAllDue: (kind: TaskKind, roomId?: string | null) => void;
  setTaskCadence: (taskId: string, n: number) => void;
  toggleTask: (taskId: string, enabled: boolean) => void;
  addTask: (plantId: string, kind: TaskKind) => void;
  recomputeTask: (taskId: string) => void;

  markWatered: (plantId: string, when?: DateOnly, feedback?: MoistureFeedback) => void;
  fertilize: (plantId: string, when?: DateOnly) => void;
  repot: (plantId: string, opts: { potDiameterCm: number; soil: SoilType }) => void;
  addNote: (plantId: string, note: string, photoUri?: string | null) => void;

  setHemisphere: (h: Settings['hemisphere']) => void;
  setNotifications: (enabled: boolean, hour?: number) => void;

  exportData: () => Promise<void>;
  importData: () => Promise<{ rooms: number; plants: number } | null>;
}

function plantOf(plants: Plant[], id: string): Plant | undefined {
  return plants.find((p) => p.id === id);
}

function seedTask(
  plant: Plant,
  kind: TaskKind,
  hemisphere: Settings['hemisphere'],
  opts: { lastDoneAt?: DateOnly | null; baseOverride?: number | null } = {}
): CareTask {
  const def = taskDef(kind);
  const sugg = suggestTask(plant, kind);
  const ts = nowTimestamp();
  const base = opts.baseOverride ?? sugg.baseCadence;
  const task: CareTask = {
    id: newId(),
    plantId: plant.id,
    kind,
    enabled: true,
    baseCadence: base,
    cadenceOverridden: opts.baseOverride != null,
    amountMl: def.hasAmount ? sugg.amountMl ?? null : null,
    lastDoneAt: opts.lastDoneAt ?? null,
    nextDueAt: null,
    createdAt: ts,
    updatedAt: ts,
  };
  const today = todayISO();
  if (opts.lastDoneAt) {
    task.nextDueAt = computeNextDue(task, opts.lastDoneAt, hemisphere);
  } else if (kind === 'water') {
    task.nextDueAt = today; // a brand-new plant is due now
  } else {
    task.nextDueAt = computeNextDue(task, today, hemisphere);
  }
  return task;
}

export const usePlantStore = create<StoreState>((set, get) => {
  // Persist a task and mirror it into state.
  const writeTask = (task: CareTask) => {
    repo.upsertTask(task);
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === task.id ? task : t)) }));
  };
  const writePlant = (plant: Plant) => {
    repo.upsertPlant(plant);
    set((s) => ({ plants: s.plants.map((p) => (p.id === plant.id ? plant : p)) }));
  };
  const logEvent = (e: CareEvent) => {
    repo.insertEvent(e);
    set((s) => ({ events: [e, ...s.events] }));
  };
  const syncNotifications = () => {
    const { settings, tasks } = get();
    void rescheduleAll(settings, tasks.filter((t) => !t.deletedAt));
  };

  return {
    hydrated: false,
    rooms: [],
    plants: [],
    tasks: [],
    events: [],
    settings: repo.getSettings(),

    hydrate: () => {
      const data = repo.loadAll();
      set({ ...data, hydrated: true });
      // Reconcile orphaned photos and refresh reminders.
      const referenced = [
        ...data.plants.map((p) => p.photoUri),
        ...data.events.map((e) => e.photoUri),
      ];
      void gcOrphans(referenced);
      void rescheduleAll(data.settings, data.tasks);
    },

    addRoom: (name) => {
      const ts = nowTimestamp();
      const room: Room = { id: newId(), name: name.trim(), createdAt: ts, updatedAt: ts, deletedAt: null };
      repo.upsertRoom(room);
      set((s) => ({ rooms: [...s.rooms, room].sort((a, b) => a.name.localeCompare(b.name)) }));
    },

    renameRoom: (id, name) => {
      const room = get().rooms.find((r) => r.id === id);
      if (!room) return;
      const updated = { ...room, name: name.trim(), updatedAt: nowTimestamp() };
      repo.upsertRoom(updated);
      set((s) => ({ rooms: s.rooms.map((r) => (r.id === id ? updated : r)).sort((a, b) => a.name.localeCompare(b.name)) }));
    },

    removeRoom: (id) => {
      const ts = nowTimestamp();
      // Reassign this room's plants to Unsorted (never delete plants).
      const affected = get().plants.filter((p) => p.roomId === id);
      affected.forEach((p) => repo.upsertPlant({ ...p, roomId: null, updatedAt: ts }));
      repo.softDelete('rooms', id, ts);
      set((s) => ({
        rooms: s.rooms.filter((r) => r.id !== id),
        plants: s.plants.map((p) => (p.roomId === id ? { ...p, roomId: null, updatedAt: ts } : p)),
      }));
    },

    addPlant: (input) => {
      const ts = nowTimestamp();
      const plant: Plant = {
        id: newId(),
        roomId: input.roomId ?? null,
        name: input.name.trim(),
        photoUri: input.photoUri ?? null,
        speciesId: input.speciesId ?? null,
        speciesCatalogVersion: input.speciesCatalogVersion ?? null,
        heightCm: input.heightCm,
        thirst: input.thirst,
        light: input.light,
        soil: input.soil,
        potDiameterCm: input.potDiameterCm,
        createdAt: ts,
        updatedAt: ts,
        deletedAt: null,
      };
      repo.upsertPlant(plant);

      const { hemisphere } = get().settings;
      const newTasks: CareTask[] = DEFAULT_TASK_KINDS.map((kind) => {
        if (kind === 'water') return seedTask(plant, kind, hemisphere, { lastDoneAt: input.lastWateredAt });
        if (kind === 'repot')
          return seedTask(plant, kind, hemisphere, {
            lastDoneAt: input.lastRepottedAt,
            baseOverride: input.repotEveryMonths ?? null,
          });
        if (kind === 'fertilize')
          return seedTask(plant, kind, hemisphere, { baseOverride: input.fertilizeEveryDays ?? null });
        return seedTask(plant, kind, hemisphere);
      });
      newTasks.forEach(repo.upsertTask);

      set((s) => ({
        plants: [...s.plants, plant].sort((a, b) => a.name.localeCompare(b.name)),
        tasks: [...s.tasks, ...newTasks],
      }));
      syncNotifications();
      return plant.id;
    },

    updatePlant: (id, patch, recomputeOverridden = false) => {
      const plant = plantOf(get().plants, id);
      if (!plant) return;
      const updated: Plant = { ...plant, ...patch, updatedAt: nowTimestamp() };
      writePlant(updated);

      // Re-suggest the affected tasks from the new inputs.
      const { hemisphere } = get().settings;
      const plantTasks = get().tasks.filter((t) => t.plantId === id && !t.deletedAt);
      for (const t of plantTasks) {
        const def = taskDef(t.kind);
        const sugg = suggestTask(updated, t.kind);
        let next = { ...t, updatedAt: nowTimestamp() };
        let changed = false;
        // Water amount is not "tuned" — always refresh it.
        if (def.hasAmount && next.amountMl !== sugg.amountMl) {
          next.amountMl = sugg.amountMl ?? null;
          changed = true;
        }
        // Cadence only auto-applies when not overridden (unless forced).
        if (!t.cadenceOverridden || recomputeOverridden) {
          if (next.baseCadence !== sugg.baseCadence) {
            next.baseCadence = sugg.baseCadence;
            if (recomputeOverridden) next.cadenceOverridden = false;
            next.nextDueAt = computeNextDue(next, next.lastDoneAt ?? todayISO(), hemisphere);
            changed = true;
          }
        }
        if (changed) writeTask(next);
      }
      syncNotifications();
    },

    removePlant: (id) => {
      const ts = nowTimestamp();
      const plant = plantOf(get().plants, id);
      const noteUris = get().events.filter((e) => e.plantId === id).map((e) => e.photoUri);
      repo.softDelete('plants', id, ts);
      repo.softDeleteTasksForPlant(id, ts);
      get().events.filter((e) => e.plantId === id).forEach((e) => repo.softDelete('events', e.id, ts));
      void deletePhoto(plant?.photoUri);
      noteUris.forEach((u) => void deletePhoto(u));
      set((s) => ({
        plants: s.plants.filter((p) => p.id !== id),
        tasks: s.tasks.filter((t) => t.plantId !== id),
        events: s.events.filter((e) => e.plantId !== id),
      }));
      syncNotifications();
    },

    completeTask: (taskId, when = todayISO(), feedback) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task) return;
      const { hemisphere } = get().settings;
      const def = taskDef(task.kind);
      const updated = engineComplete(task, when, hemisphere, feedback, nowTimestamp());
      writeTask(updated);
      logEvent({
        id: newId(),
        plantId: task.plantId,
        taskId: task.id,
        kind: task.kind,
        type: 'done',
        at: nowTimestamp(),
        amountMl: def.hasAmount ? task.amountMl ?? null : null,
        feedback: feedback ?? null,
        potDiameterCm: null,
        note: null,
        photoUri: null,
        updatedAt: nowTimestamp(),
        deletedAt: null,
      });
      syncNotifications();
    },

    deferTask: (taskId) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task) return;
      const { hemisphere } = get().settings;
      const updated = engineDefer(task, hemisphere, todayISO(), nowTimestamp());
      writeTask(updated);
      logEvent({
        id: newId(),
        plantId: task.plantId,
        taskId: task.id,
        kind: task.kind,
        type: 'defer',
        at: nowTimestamp(),
        amountMl: null,
        feedback: null,
        potDiameterCm: null,
        note: null,
        photoUri: null,
        updatedAt: nowTimestamp(),
        deletedAt: null,
      });
      syncNotifications();
    },

    completeAllDue: (kind, roomId) => {
      const today = todayISO();
      const due = tasksDueWithin(get().tasks, today, kind).filter((t) => {
        if (roomId === undefined) return true;
        const p = plantOf(get().plants, t.plantId);
        return (p?.roomId ?? null) === (roomId ?? null);
      });
      due.forEach((t) => get().completeTask(t.id, today));
    },

    setTaskCadence: (taskId, n) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task) return;
      const { hemisphere } = get().settings;
      const updated: CareTask = { ...task, baseCadence: n, cadenceOverridden: true, updatedAt: nowTimestamp() };
      updated.nextDueAt = computeNextDue(updated, task.lastDoneAt ?? todayISO(), hemisphere);
      writeTask(updated);
      syncNotifications();
    },

    toggleTask: (taskId, enabled) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task) return;
      const { hemisphere } = get().settings;
      const updated: CareTask = { ...task, enabled, updatedAt: nowTimestamp() };
      updated.nextDueAt = enabled ? computeNextDue(updated, task.lastDoneAt ?? todayISO(), hemisphere) : null;
      writeTask(updated);
      syncNotifications();
    },

    addTask: (plantId, kind) => {
      const plant = plantOf(get().plants, plantId);
      if (!plant) return;
      if (get().tasks.some((t) => t.plantId === plantId && t.kind === kind && !t.deletedAt)) return;
      const task = seedTask(plant, kind, get().settings.hemisphere);
      repo.upsertTask(task);
      set((s) => ({ tasks: [...s.tasks, task] }));
      syncNotifications();
    },

    recomputeTask: (taskId) => {
      const task = get().tasks.find((t) => t.id === taskId);
      const plant = task && plantOf(get().plants, task.plantId);
      if (!task || !plant) return;
      const { hemisphere } = get().settings;
      const sugg = suggestTask(plant, task.kind);
      const def = taskDef(task.kind);
      const updated: CareTask = {
        ...task,
        baseCadence: sugg.baseCadence,
        cadenceOverridden: false,
        amountMl: def.hasAmount ? sugg.amountMl ?? null : task.amountMl,
        updatedAt: nowTimestamp(),
      };
      updated.nextDueAt = computeNextDue(updated, task.lastDoneAt ?? todayISO(), hemisphere);
      writeTask(updated);
      syncNotifications();
    },

    markWatered: (plantId, when, feedback) => {
      const t = get().tasks.find((x) => x.plantId === plantId && x.kind === 'water' && !x.deletedAt);
      if (t) get().completeTask(t.id, when, feedback);
    },

    fertilize: (plantId, when) => {
      const t = get().tasks.find((x) => x.plantId === plantId && x.kind === 'fertilize' && !x.deletedAt);
      if (t) get().completeTask(t.id, when);
    },

    repot: (plantId, { potDiameterCm, soil }) => {
      const plant = plantOf(get().plants, plantId);
      if (!plant) return;
      const today = todayISO();
      // Update pot/soil (this re-suggests the water task amount/cadence too).
      get().updatePlant(plantId, { potDiameterCm, soil });
      // Complete the repot task and log it with the new pot diameter.
      const repotTask = get().tasks.find((x) => x.plantId === plantId && x.kind === 'repot' && !x.deletedAt);
      if (repotTask) {
        const { hemisphere } = get().settings;
        const updated = engineComplete(repotTask, today, hemisphere, undefined, nowTimestamp());
        writeTask(updated);
        logEvent({
          id: newId(),
          plantId,
          taskId: repotTask.id,
          kind: 'repot',
          type: 'done',
          at: nowTimestamp(),
          amountMl: null,
          feedback: null,
          potDiameterCm,
          note: null,
          photoUri: null,
          updatedAt: nowTimestamp(),
          deletedAt: null,
        });
      }
      syncNotifications();
    },

    addNote: (plantId, note, photoUri) => {
      logEvent({
        id: newId(),
        plantId,
        taskId: null,
        kind: null,
        type: 'note',
        at: nowTimestamp(),
        amountMl: null,
        feedback: null,
        potDiameterCm: null,
        note: note.trim() || null,
        photoUri: photoUri ?? null,
        updatedAt: nowTimestamp(),
        deletedAt: null,
      });
    },

    setHemisphere: (h) => {
      const settings = { ...get().settings, hemisphere: h };
      repo.saveSettings(settings);
      set({ settings });
      syncNotifications();
    },

    setNotifications: (enabled, hour) => {
      const settings = { ...get().settings, notificationsEnabled: enabled, reminderHour: hour ?? get().settings.reminderHour };
      repo.saveSettings(settings);
      set({ settings });
      syncNotifications();
    },

    exportData: async () => {
      await backupExport();
    },

    importData: async () => {
      const result = await backupImport();
      if (result) {
        get().hydrate();
      }
      return result;
    },
  };
});
