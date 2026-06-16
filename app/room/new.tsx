import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePlantStore } from '@/store/usePlantStore';
import { Button, Field, Input } from '@/components/ui';
import { space } from '@/theme';

export default function RoomFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const rooms = usePlantStore((s) => s.rooms);
  const addRoom = usePlantStore((s) => s.addRoom);
  const renameRoom = usePlantStore((s) => s.renameRoom);
  const existing = id ? rooms.find((r) => r.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (existing) renameRoom(existing.id, trimmed);
    else addRoom(trimmed);
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Field label="Room name" hint="e.g. Living room, Kitchen, Balcony">
        <Input value={name} onChangeText={setName} placeholder="Room name" autoFocus />
      </Field>
      <Button title={existing ? 'Save' : 'Add room'} onPress={save} disabled={!name.trim()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg },
});
