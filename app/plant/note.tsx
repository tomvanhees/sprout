import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { usePlantStore } from '@/store/usePlantStore';
import { Button, Field, Input, Muted, SectionTitle } from '@/components/ui';
import { savePhoto } from '@/lib/photos';
import { colors, radius, space } from '@/theme';

export default function NoteScreen() {
  const router = useRouter();
  const { plantId } = useLocalSearchParams<{ plantId: string }>();
  const plant = usePlantStore((s) => s.plants.find((p) => p.id === plantId));
  const addNote = usePlantStore((s) => s.addNote);
  const [text, setText] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  if (!plant) {
    return (
      <View style={styles.center}>
        <Text>Plant not found.</Text>
      </View>
    );
  }

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.6,
      mediaTypes: ['images'],
    });
    if (!result.canceled && result.assets?.[0]) {
      try {
        setPhotoUri(await savePhoto(result.assets[0].uri));
      } catch {
        Alert.alert('Could not save photo');
      }
    }
  };

  const save = () => {
    if (!text.trim() && !photoUri) return;
    addNote(plant.id, text, photoUri);
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SectionTitle>📝 Note for {plant.name}</SectionTitle>
      <Muted style={{ marginBottom: space.lg }}>Log growth, new leaves, pests or anything worth tracking.</Muted>

      <Field label="Note">
        <Input value={text} onChangeText={setText} placeholder="e.g. New leaf unfurling!" multiline style={{ minHeight: 90 }} />
      </Field>

      <Pressable style={styles.photoRow} onPress={pickPhoto}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photo} />
        ) : (
          <View style={[styles.photo, styles.photoPlaceholder]}>
            <Text style={{ fontSize: 26 }}>📷</Text>
          </View>
        )}
        <Text style={styles.photoText}>{photoUri ? 'Change photo' : 'Add a progress photo'}</Text>
      </Pressable>

      <Button title="Save note" onPress={save} disabled={!text.trim() && !photoUri} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoRow: { alignItems: 'center', marginBottom: space.lg },
  photo: { width: 96, height: 96, borderRadius: radius.lg, backgroundColor: colors.primarySoft },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  photoText: { marginTop: space.sm, color: colors.primary, fontWeight: '700' },
});
