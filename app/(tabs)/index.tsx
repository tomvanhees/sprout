import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlantStore } from '@/store/usePlantStore';
import { tasksDueWithin } from '@/lib/careEngine';
import { OverviewWindow, OVERVIEW_WINDOWS, windowEnd } from '@/lib/schedule';
import { TASK_DEFINITIONS } from '@/lib/taskDefinitions';
import { todayISO } from '@/lib/dates';
import { Button, EmptyState, SegmentedControl } from '@/components/ui';
import { DueBadge } from '@/components/TaskBadge';
import { CareTask, Plant, TaskKind } from '@/types';
import { colors, font, radius, space } from '@/theme';

const SECTION_ORDER: TaskKind[] = ['water', 'fertilize', 'repot', 'mist', 'rotate', 'prune'];

export default function TodayScreen() {
  const router = useRouter();
  const tasks = usePlantStore((s) => s.tasks);
  const plants = usePlantStore((s) => s.plants);
  const completeTask = usePlantStore((s) => s.completeTask);
  const completeAllDue = usePlantStore((s) => s.completeAllDue);
  const [window, setWindow] = useState<OverviewWindow>('day');

  const today = todayISO();
  const end = windowEnd(window, today);
  const plantById = useMemo(() => new Map(plants.map((p) => [p.id, p])), [plants]);

  const sections = useMemo(() => {
    return SECTION_ORDER.map((kind) => ({
      kind,
      due: tasksDueWithin(tasks, end, kind),
    })).filter((s) => s.due.length > 0);
  }, [tasks, end]);

  const totalDue = sections.reduce((n, s) => n + s.due.length, 0);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SegmentedControl options={OVERVIEW_WINDOWS} value={window} onChange={setWindow} />

      {totalDue === 0 ? (
        <EmptyState
          icon="🌿"
          title="Nothing due"
          subtitle={`No care needed ${window === 'day' ? 'today' : `this ${window}`}. Your plants are happy.`}
        />
      ) : (
        sections.map((section) => (
          <Section
            key={section.kind}
            kind={section.kind}
            due={section.due}
            plantById={plantById}
            today={today}
            onComplete={(task) => {
              if (task.kind === 'water') {
                router.push({ pathname: '/plant/complete', params: { taskId: task.id } });
              } else {
                completeTask(task.id);
              }
            }}
            onOpen={(plantId) => router.push(`/plant/${plantId}`)}
            onBatch={() => completeAllDue(section.kind)}
          />
        ))
      )}
    </ScrollView>
  );
}

function Section({
  kind,
  due,
  plantById,
  today,
  onComplete,
  onOpen,
  onBatch,
}: {
  kind: TaskKind;
  due: CareTask[];
  plantById: Map<string, Plant>;
  today: string;
  onComplete: (task: CareTask) => void;
  onOpen: (plantId: string) => void;
  onBatch: () => void;
}) {
  const def = TASK_DEFINITIONS[kind];
  const heading =
    kind === 'water' ? 'Needs water' : kind === 'fertilize' ? 'Needs feeding' : kind === 'repot' ? 'Needs repotting' : `Needs ${def.actionLabel.toLowerCase()}`;
  return (
    <View style={{ marginTop: space.lg }}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {def.icon} {heading} ({due.length})
        </Text>
        {due.length > 1 ? (
          <Pressable onPress={onBatch}>
            <Text style={styles.batch}>{def.actionLabel} all</Text>
          </Pressable>
        ) : null}
      </View>
      {due.map((task) => {
        const plant = plantById.get(task.plantId);
        if (!plant) return null;
        return (
          <View key={task.id} style={styles.row}>
            <Pressable style={{ flex: 1 }} onPress={() => onOpen(plant.id)}>
              <Text style={styles.plantName}>{plant.name}</Text>
              <View style={{ marginTop: space.xs }}>
                <DueBadge task={task} today={today} />
              </View>
            </Pressable>
            <Button title={def.actionLabel} onPress={() => onComplete(task)} style={styles.doBtn} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm },
  sectionTitle: { fontSize: font.h3, fontWeight: '800', color: colors.text },
  batch: { color: colors.primary, fontWeight: '700', fontSize: font.small },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    marginBottom: space.sm,
    gap: space.md,
  },
  plantName: { fontSize: font.body, fontWeight: '700', color: colors.text },
  doBtn: { paddingVertical: space.sm, paddingHorizontal: space.lg },
});
