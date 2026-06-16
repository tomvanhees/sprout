import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePlantStore } from '@/store/usePlantStore';
import { Button, Card, Chip, Muted, SectionTitle } from '@/components/ui';
import { taskDef } from '@/lib/taskDefinitions';
import { MoistureFeedback } from '@/types';
import { space, colors, font } from '@/theme';

export default function CompleteScreen() {
  const router = useRouter();
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const task = usePlantStore((s) => s.tasks.find((t) => t.id === taskId));
  const plant = usePlantStore((s) => s.plants.find((p) => p.id === task?.plantId));
  const completeTask = usePlantStore((s) => s.completeTask);
  const deferTask = usePlantStore((s) => s.deferTask);
  const [feedback, setFeedback] = useState<MoistureFeedback | undefined>(undefined);

  if (!task || !plant) {
    return (
      <View style={styles.center}>
        <Text>Task not found.</Text>
      </View>
    );
  }
  const def = taskDef(task.kind);

  const done = () => {
    completeTask(task.id, undefined, def.adaptive ? feedback : undefined);
    router.back();
  };
  const notYet = () => {
    deferTask(task.id);
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SectionTitle>
        {def.icon} {def.actionLabel} {plant.name}
      </SectionTitle>

      {def.adaptive ? (
        <Card style={{ marginVertical: space.md }}>
          <Text style={styles.q}>How did the soil feel before watering?</Text>
          <Muted>Optional — helps Sprout learn this plant&apos;s rhythm over time.</Muted>
          <View style={styles.chips}>
            <Chip label="Bone dry" selected={feedback === 'dry'} onPress={() => setFeedback(feedback === 'dry' ? undefined : 'dry')} />
            <Chip label="Just right" selected={feedback === 'ok'} onPress={() => setFeedback(feedback === 'ok' ? undefined : 'ok')} />
            <Chip label="Still moist" selected={feedback === 'wet'} onPress={() => setFeedback(feedback === 'wet' ? undefined : 'wet')} />
          </View>
          <Muted style={{ marginTop: space.xs }}>
            {feedback === 'dry'
              ? 'Will water a little more often (unless this was late).'
              : feedback === 'wet'
                ? 'Will wait a little longer next time.'
                : 'No change to the schedule.'}
          </Muted>
        </Card>
      ) : null}

      <Button title={`✓ Mark ${def.actionLabel.toLowerCase()}ed today`} onPress={done} style={{ marginTop: space.md }} />
      <Button title="Not yet — soil still moist" variant="secondary" onPress={notYet} style={{ marginTop: space.sm }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  q: { fontSize: font.body, fontWeight: '700', color: colors.text, marginBottom: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.md },
});
