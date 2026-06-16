import React, { useMemo } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { usePlantStore } from '@/store/usePlantStore';
import { Button, Card, Muted, SectionTitle } from '@/components/ui';
import { DueBadge } from '@/components/TaskBadge';
import { HistoryTimeline } from '@/components/HistoryTimeline';
import { getSpecies } from '@/data/plants';
import { taskDef, OPTIONAL_TASK_KINDS } from '@/lib/taskDefinitions';
import { heightToTier, tierInfo } from '@/lib/watering';
import { CareTask, TaskKind } from '@/types';
import { colors, font, radius, space } from '@/theme';

export default function PlantDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const plant = usePlantStore((s) => s.plants.find((p) => p.id === id));
  const tasks = usePlantStore((s) => s.tasks);
  const events = usePlantStore((s) => s.events);
  const completeTask = usePlantStore((s) => s.completeTask);
  const deferTask = usePlantStore((s) => s.deferTask);
  const setTaskCadence = usePlantStore((s) => s.setTaskCadence);
  const toggleTask = usePlantStore((s) => s.toggleTask);
  const recomputeTask = usePlantStore((s) => s.recomputeTask);
  const addTask = usePlantStore((s) => s.addTask);
  const removePlant = usePlantStore((s) => s.removePlant);

  const plantTasks = useMemo(
    () => tasks.filter((t) => t.plantId === id && !t.deletedAt),
    [tasks, id]
  );
  const history = useMemo(() => events.filter((e) => e.plantId === id).slice(0, 30), [events, id]);

  if (!plant) {
    return (
      <View style={styles.center}>
        <Text>Plant not found.</Text>
      </View>
    );
  }

  const species = plant.speciesId ? getSpecies(plant.speciesId) : undefined;
  const sizeLabel = tierInfo(heightToTier(plant.heightCm)).label;

  const onDo = (task: CareTask) => {
    if (task.kind === 'water') router.push({ pathname: '/plant/complete', params: { taskId: task.id } });
    else if (task.kind === 'repot') router.push({ pathname: '/plant/repot', params: { plantId: plant.id } });
    else completeTask(task.id);
  };

  const addOptional = () => {
    const available = OPTIONAL_TASK_KINDS.filter((k) => !plantTasks.some((t) => t.kind === k));
    if (!available.length) {
      Alert.alert('All care tasks added');
      return;
    }
    Alert.alert('Add care task', undefined, [
      ...available.map((k) => ({ text: `${taskDef(k).icon} ${taskDef(k).label}`, onPress: () => addTask(plant.id, k) })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert('Delete plant?', `"${plant.name}" and its history will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          removePlant(plant.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: plant.name }} />

      <View style={styles.header}>
        {plant.photoUri ? (
          <Image source={{ uri: plant.photoUri }} style={styles.photo} />
        ) : (
          <View style={[styles.photo, styles.photoPlaceholder]}>
            <Text style={{ fontSize: 40 }}>🪴</Text>
          </View>
        )}
        <Text style={styles.name}>{plant.name}</Text>
        <Muted>
          {sizeLabel} · {plant.heightCm} cm · {plant.potDiameterCm} cm pot
        </Muted>
      </View>

      {species ? (
        <Card style={{ marginBottom: space.lg }}>
          <SectionTitle>{species.commonName} care</SectionTitle>
          <Text style={styles.notes}>{species.careNotes}</Text>
        </Card>
      ) : null}

      <SectionTitle>Care tasks</SectionTitle>
      {plantTasks
        .sort((a, b) => a.kind.localeCompare(b.kind))
        .map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            onDo={() => onDo(task)}
            onDefer={() => deferTask(task.id)}
            onCadence={(n) => setTaskCadence(task.id, n)}
            onToggle={(v) => toggleTask(task.id, v)}
            onReset={() => recomputeTask(task.id)}
          />
        ))}
      <Button title="+ Add care task" variant="secondary" onPress={addOptional} style={{ marginTop: space.sm }} />

      <View style={styles.actionsRow}>
        <Button
          title="🪴 Repot"
          variant="secondary"
          onPress={() => router.push({ pathname: '/plant/repot', params: { plantId: plant.id } })}
          style={{ flex: 1 }}
        />
        <Button
          title="📝 Add note"
          variant="secondary"
          onPress={() => router.push({ pathname: '/plant/note', params: { plantId: plant.id } })}
          style={{ flex: 1 }}
        />
      </View>

      <SectionTitle>History</SectionTitle>
      <Card>
        <HistoryTimeline events={history} />
      </Card>

      <View style={styles.actionsRow}>
        <Button
          title="Edit"
          variant="secondary"
          onPress={() => router.push({ pathname: '/plant/new', params: { id: plant.id } })}
          style={{ flex: 1 }}
        />
        <Button title="Delete" variant="danger" onPress={confirmDelete} style={{ flex: 1 }} />
      </View>
    </ScrollView>
  );
}

function TaskRow({
  task,
  onDo,
  onDefer,
  onCadence,
  onToggle,
  onReset,
}: {
  task: CareTask;
  onDo: () => void;
  onDefer: () => void;
  onCadence: (n: number) => void;
  onToggle: (enabled: boolean) => void;
  onReset: () => void;
}) {
  const def = taskDef(task.kind);
  const unit = def.cadenceUnit === 'months' ? 'mo' : 'd';
  return (
    <Card style={{ marginBottom: space.sm }}>
      <View style={styles.taskHeader}>
        <Text style={styles.taskTitle}>
          {def.icon} {def.label}
        </Text>
        <Pressable onPress={() => onToggle(!task.enabled)}>
          <Text style={[styles.toggle, { color: task.enabled ? colors.muted : colors.primary }]}>
            {task.enabled ? 'Turn off' : 'Turn on'}
          </Text>
        </Pressable>
      </View>

      {task.enabled ? (
        <>
          <View style={styles.taskMeta}>
            <DueBadge task={task} />
            {def.hasAmount && task.amountMl ? <Muted>~{task.amountMl} ml</Muted> : null}
          </View>

          <View style={styles.cadenceRow}>
            <Text style={styles.cadenceLabel}>Every</Text>
            <Stepper
              value={task.baseCadence}
              unit={unit}
              onChange={(n) => onCadence(n)}
            />
            {task.cadenceOverridden ? (
              <Pressable onPress={onReset} hitSlop={8}>
                <Text style={styles.reset}>Reset to suggested</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.taskActions}>
            <Button title={def.actionLabel} onPress={onDo} style={{ flex: 1 }} />
            <Button title="Not yet" variant="secondary" onPress={onDefer} style={{ flex: 1 }} />
          </View>
        </>
      ) : null}
    </Card>
  );
}

function Stepper({ value, unit, onChange }: { value: number; unit: string; onChange: (n: number) => void }) {
  return (
    <View style={styles.stepper}>
      <Pressable style={styles.stepBtn} onPress={() => onChange(Math.max(1, value - 1))}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>
        {value} {unit}
      </Text>
      <Pressable style={styles.stepBtn} onPress={() => onChange(value + 1)}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: space.lg },
  photo: { width: 120, height: 120, borderRadius: radius.lg, backgroundColor: colors.primarySoft },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: font.title, fontWeight: '800', color: colors.text, marginTop: space.md },
  notes: { fontSize: font.body, color: colors.text, lineHeight: 21 },
  taskHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  taskTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  toggle: { fontSize: font.small, fontWeight: '700' },
  taskMeta: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.sm },
  cadenceRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md, flexWrap: 'wrap' },
  cadenceLabel: { color: colors.muted, fontSize: font.small },
  reset: { color: colors.primary, fontSize: font.small, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: radius.pill },
  stepBtn: { paddingHorizontal: space.md, paddingVertical: space.xs },
  stepText: { fontSize: 20, fontWeight: '800', color: colors.primaryDark },
  stepValue: { fontSize: font.body, fontWeight: '700', color: colors.text, minWidth: 48, textAlign: 'center' },
  taskActions: { flexDirection: 'row', gap: space.md, marginTop: space.md },
  actionsRow: { flexDirection: 'row', gap: space.md, marginTop: space.md, marginBottom: space.sm },
});
