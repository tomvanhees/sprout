import React, { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { usePlantStore } from '@/store/usePlantStore';
import {
  Button,
  Card,
  Chip,
  Field,
  Input,
  Muted,
} from '@/components/ui';
import { SizePicker } from '@/components/SizePicker';
import { SpeciesPicker } from '@/components/SpeciesPicker';
import {
  LIGHT_OPTIONS,
  OptionPicker,
  SOIL_OPTIONS,
  THIRST_OPTIONS,
} from '@/components/OptionPicker';
import { CATALOG_VERSION, Species } from '@/data/plants';
import {
  baseWaterIntervalDays,
  defaultPotDiameterForHeight,
  effectiveWaterIntervalDays,
  waterAmountMl,
} from '@/lib/watering';
import { seasonMultiplier } from '@/lib/season';
import { todayISO } from '@/lib/dates';
import { savePhoto } from '@/lib/photos';
import { LightLevel, SoilType, ThirstLevel } from '@/types';
import { colors, font, radius, space } from '@/theme';

export default function PlantFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const plants = usePlantStore((s) => s.plants);
  const rooms = usePlantStore((s) => s.rooms);
  const settings = usePlantStore((s) => s.settings);
  const addPlant = usePlantStore((s) => s.addPlant);
  const updatePlant = usePlantStore((s) => s.updatePlant);

  const editing = id ? plants.find((p) => p.id === id) : undefined;

  const [showSpecies, setShowSpecies] = useState(false);
  const [name, setName] = useState(editing?.name ?? '');
  const [photoUri, setPhotoUri] = useState<string | null>(editing?.photoUri ?? null);
  const [roomId, setRoomId] = useState<string | null>(editing?.roomId ?? null);
  const [speciesId, setSpeciesId] = useState<string | null>(editing?.speciesId ?? null);
  const [heightCm, setHeightCm] = useState(editing?.heightCm ?? 50);
  const [thirst, setThirst] = useState<ThirstLevel>(editing?.thirst ?? 'medium');
  const [light, setLight] = useState<LightLevel>(editing?.light ?? 'medium');
  const [soil, setSoil] = useState<SoilType>(editing?.soil ?? 'standard');
  const [potText, setPotText] = useState(
    String(editing?.potDiameterCm ?? defaultPotDiameterForHeight(editing?.heightCm ?? 50))
  );
  const [potTouched, setPotTouched] = useState(!!editing);
  const [repotMonths, setRepotMonths] = useState('12');
  const [fertilizeDays, setFertilizeDays] = useState('21');
  const [lastWatered, setLastWatered] = useState<'today' | 'unknown'>('today');
  const [lastRepot, setLastRepot] = useState<'today' | 'unknown'>('unknown');

  const potDiameterCm = parseInt(potText, 10) || defaultPotDiameterForHeight(heightCm);

  const onHeightChange = (cm: number) => {
    setHeightCm(cm);
    if (!potTouched) setPotText(String(defaultPotDiameterForHeight(cm)));
  };

  const applySpecies = (s: Species) => {
    setSpeciesId(s.id);
    if (!name.trim()) setName(s.commonName);
    setThirst(s.thirst);
    setLight(s.light);
    setSoil(s.soil);
    if (s.typicalHeightCm) onHeightChange(s.typicalHeightCm);
    if (s.repotEveryMonths) setRepotMonths(String(s.repotEveryMonths));
    setShowSpecies(false);
  };

  const pickPhoto = () => {
    Alert.alert('Add photo', undefined, [
      { text: 'Take photo', onPress: () => launch('camera') },
      { text: 'Choose from library', onPress: () => launch('library') },
      ...(photoUri ? [{ text: 'Remove photo', style: 'destructive' as const, onPress: () => setPhotoUri(null) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  const launch = async (source: 'camera' | 'library') => {
    const opts: ImagePicker.ImagePickerOptions = { quality: 0.6, allowsEditing: true, aspect: [1, 1] };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync({ ...opts, mediaTypes: ['images'] });
    if (!result.canceled && result.assets?.[0]) {
      try {
        const saved = await savePhoto(result.assets[0].uri);
        setPhotoUri(saved);
      } catch {
        Alert.alert('Could not save photo');
      }
    }
  };

  const suggestion = useMemo(() => {
    const inputs = { heightCm, thirst, light, soil, potDiameterCm };
    const amount = waterAmountMl(potDiameterCm, thirst);
    const base = baseWaterIntervalDays(inputs);
    const eff = effectiveWaterIntervalDays(base, seasonMultiplier(todayISO(), settings.hemisphere));
    return { amount, base, eff };
  }, [heightCm, thirst, light, soil, potDiameterCm, settings.hemisphere]);

  const save = () => {
    if (!name.trim()) return;
    if (editing) {
      updatePlant(editing.id, {
        name: name.trim(),
        photoUri,
        roomId,
        speciesId,
        heightCm,
        thirst,
        light,
        soil,
        potDiameterCm,
      });
      router.back();
    } else {
      addPlant({
        name: name.trim(),
        photoUri,
        roomId,
        speciesId,
        speciesCatalogVersion: speciesId ? CATALOG_VERSION : null,
        heightCm,
        thirst,
        light,
        soil,
        potDiameterCm,
        lastWateredAt: lastWatered === 'today' ? todayISO() : null,
        lastRepottedAt: lastRepot === 'today' ? todayISO() : null,
        repotEveryMonths: parseInt(repotMonths, 10) || 12,
        fertilizeEveryDays: parseInt(fertilizeDays, 10) || 21,
      });
      router.back();
    }
  };

  if (showSpecies) {
    return (
      <View style={styles.speciesWrap}>
        <Stack.Screen options={{ title: 'Choose a plant' }} />
        <SpeciesPicker onSelect={applySpecies} />
        <Button title="Add manually instead" variant="secondary" onPress={() => setShowSpecies(false)} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: editing ? 'Edit plant' : 'Add plant' }} />

      <Pressable style={styles.photoRow} onPress={pickPhoto}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photo} />
        ) : (
          <View style={[styles.photo, styles.photoPlaceholder]}>
            <Text style={{ fontSize: 28 }}>📷</Text>
          </View>
        )}
        <Text style={styles.photoText}>{photoUri ? 'Change photo' : 'Add a photo'}</Text>
      </Pressable>

      {!editing ? (
        <Button
          title={speciesId ? '✓ From catalog — change' : '🔎 Pick from plant catalog'}
          variant="secondary"
          onPress={() => setShowSpecies(true)}
          style={{ marginBottom: space.lg }}
        />
      ) : null}

      <Field label="Name">
        <Input value={name} onChangeText={setName} placeholder="e.g. Kitchen monstera" />
      </Field>

      {rooms.length ? (
        <Field label="Room">
          <View style={styles.chipRow}>
            <Chip label="Unsorted" selected={roomId === null} onPress={() => setRoomId(null)} />
            {rooms.map((r) => (
              <Chip key={r.id} label={r.name} selected={roomId === r.id} onPress={() => setRoomId(r.id)} />
            ))}
          </View>
        </Field>
      ) : null}

      <Field label="Plant size" hint="The plant's height — not the pot. Tap a size or enter exact cm.">
        <SizePicker heightCm={heightCm} onChange={onHeightChange} />
      </Field>

      <Field label="Water needs">
        <OptionPicker options={THIRST_OPTIONS} value={thirst} onChange={setThirst} />
      </Field>

      <Field label="Light">
        <OptionPicker options={LIGHT_OPTIONS} value={light} onChange={setLight} />
      </Field>

      <Field label="Soil / mix">
        <OptionPicker options={SOIL_OPTIONS} value={soil} onChange={setSoil} />
      </Field>

      <Field label="Pot diameter (cm)" hint="Defaults to a typical pot for the size — adjust if you know it.">
        <Input
          keyboardType="number-pad"
          value={potText}
          onChangeText={(t) => {
            setPotText(t);
            setPotTouched(true);
          }}
        />
      </Field>

      <Card style={{ marginBottom: space.lg, backgroundColor: colors.waterSoft, borderColor: colors.waterSoft }}>
        <Text style={styles.suggestTitle}>Suggested watering</Text>
        <Text style={styles.suggestValue}>
          💧 ~{suggestion.amount} ml · every ~{suggestion.base} days
          {suggestion.eff !== suggestion.base ? ` (≈${suggestion.eff} now)` : ''}
        </Text>
        <Muted style={{ marginTop: space.xs }}>
          A starting estimate — always check the soil before watering. You can fine-tune later.
        </Muted>
      </Card>

      {!editing ? (
        <>
          <Field label="Last watered">
            <View style={styles.chipRow}>
              <Chip label="Today" selected={lastWatered === 'today'} onPress={() => setLastWatered('today')} />
              <Chip label="Not sure" selected={lastWatered === 'unknown'} onPress={() => setLastWatered('unknown')} />
            </View>
          </Field>

          <Field label="Last repotted">
            <View style={styles.chipRow}>
              <Chip label="Just now" selected={lastRepot === 'today'} onPress={() => setLastRepot('today')} />
              <Chip label="Not sure" selected={lastRepot === 'unknown'} onPress={() => setLastRepot('unknown')} />
            </View>
          </Field>

          <Field label="Repot every (months)">
            <Input keyboardType="number-pad" value={repotMonths} onChangeText={setRepotMonths} />
          </Field>

          <Field label="Fertilize every (days, growing season)">
            <Input keyboardType="number-pad" value={fertilizeDays} onChangeText={setFertilizeDays} />
          </Field>
        </>
      ) : null}

      <Button title={editing ? 'Save changes' : 'Add plant'} onPress={save} disabled={!name.trim()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl },
  speciesWrap: { flex: 1, padding: space.lg, gap: space.md },
  photoRow: { alignItems: 'center', marginBottom: space.lg },
  photo: { width: 96, height: 96, borderRadius: radius.lg, backgroundColor: colors.primarySoft },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  photoText: { marginTop: space.sm, color: colors.primary, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  suggestTitle: { fontSize: font.small, fontWeight: '700', color: colors.water, textTransform: 'uppercase' },
  suggestValue: { fontSize: font.h3, fontWeight: '800', color: colors.text, marginTop: space.xs },
});
