import React, { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlantStore } from '@/store/usePlantStore';
import { tasksDueWithin } from '@/lib/careEngine';
import { todayISO } from '@/lib/dates';
import { Button, EmptyState } from '@/components/ui';
import { PlantCard } from '@/components/PlantCard';
import { Plant } from '@/types';
import { colors, font, space } from '@/theme';

interface Group {
  id: string | null;
  name: string;
  plants: Plant[];
}

export default function PlantsScreen() {
  const router = useRouter();
  const rooms = usePlantStore((s) => s.rooms);
  const plants = usePlantStore((s) => s.plants);
  const tasks = usePlantStore((s) => s.tasks);
  const removeRoom = usePlantStore((s) => s.removeRoom);
  const completeAllDue = usePlantStore((s) => s.completeAllDue);
  const today = todayISO();

  const groups = useMemo<Group[]>(() => {
    const byRoom: Group[] = rooms.map((r) => ({
      id: r.id,
      name: r.name,
      plants: plants.filter((p) => p.roomId === r.id),
    }));
    const unsorted = plants.filter((p) => !p.roomId);
    if (unsorted.length) byRoom.push({ id: null, name: 'Unsorted', plants: unsorted });
    return byRoom;
  }, [rooms, plants]);

  const confirmRoomActions = (id: string, name: string) => {
    Alert.alert(name, undefined, [
      { text: 'Rename', onPress: () => router.push({ pathname: '/room/new', params: { id } }) },
      {
        text: 'Delete room',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete room?', 'Plants in this room will move to Unsorted (not deleted).', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => removeRoom(id) },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.actions}>
        <Button title="+ Add plant" onPress={() => router.push('/plant/new')} style={{ flex: 1 }} />
        <Button
          title="+ Room"
          variant="secondary"
          onPress={() => router.push('/room/new')}
          style={{ flex: 1 }}
        />
      </View>

      {plants.length === 0 && rooms.length === 0 ? (
        <EmptyState
          icon="🌱"
          title="No plants yet"
          subtitle="Add a room or jump straight in and add your first plant."
        />
      ) : (
        groups.map((group) => {
          const waterDue = tasksDueWithin(
            tasks.filter((t) => group.plants.some((p) => p.id === t.plantId)),
            today,
            'water'
          );
          return (
            <View key={group.id ?? 'unsorted'} style={{ marginTop: space.lg }}>
              <View style={styles.groupHeader}>
                <Pressable
                  onPress={() => group.id && confirmRoomActions(group.id, group.name)}
                  disabled={!group.id}
                >
                  <Text style={styles.groupTitle}>
                    {group.name} {group.id ? '›' : ''}
                  </Text>
                </Pressable>
                {waterDue.length > 1 ? (
                  <Pressable onPress={() => completeAllDue('water', group.id)}>
                    <Text style={styles.batch}>💧 Water all ({waterDue.length})</Text>
                  </Pressable>
                ) : null}
              </View>
              {group.plants.length === 0 ? (
                <Text style={styles.emptyRoom}>No plants in this room yet.</Text>
              ) : (
                group.plants.map((plant) => (
                  <PlantCard
                    key={plant.id}
                    plant={plant}
                    tasks={tasks}
                    onPress={() => router.push(`/plant/${plant.id}`)}
                  />
                ))
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl },
  actions: { flexDirection: 'row', gap: space.md },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm },
  groupTitle: { fontSize: font.h2, fontWeight: '800', color: colors.text },
  batch: { color: colors.primary, fontWeight: '700', fontSize: font.small },
  emptyRoom: { color: colors.muted, fontSize: font.small, marginBottom: space.sm },
});
