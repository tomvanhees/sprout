import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CareTask, Plant } from '@/types';
import { DueBadge } from '@/components/TaskBadge';
import { colors, font, radius, space } from '@/theme';

export function PlantCard({
  plant,
  tasks,
  onPress,
}: {
  plant: Plant;
  tasks: CareTask[];
  onPress: () => void;
}) {
  const plantTasks = tasks
    .filter((t) => t.plantId === plant.id && t.enabled && t.nextDueAt)
    .sort((a, b) => (a.nextDueAt! < b.nextDueAt! ? -1 : 1))
    .slice(0, 2);
  return (
    <Pressable style={styles.card} onPress={onPress}>
      {plant.photoUri ? (
        <Image source={{ uri: plant.photoUri }} style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.photoPlaceholder]}>
          <Text style={{ fontSize: 26 }}>🪴</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>
          {plant.name}
        </Text>
        <View style={styles.badges}>
          {plantTasks.length ? (
            plantTasks.map((t) => <DueBadge key={t.id} task={t} />)
          ) : (
            <Text style={styles.allGood}>All caught up</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    marginBottom: space.md,
    gap: space.md,
  },
  photo: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text, marginBottom: space.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  allGood: { color: colors.muted, fontSize: font.small },
});
