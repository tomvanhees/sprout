import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePlantStore } from '@/store/usePlantStore';
import { Button, Field, Input, Muted, SectionTitle } from '@/components/ui';
import { OptionPicker, SOIL_OPTIONS } from '@/components/OptionPicker';
import { SoilType } from '@/types';
import { space } from '@/theme';

export default function RepotScreen() {
  const router = useRouter();
  const { plantId } = useLocalSearchParams<{ plantId: string }>();
  const plant = usePlantStore((s) => s.plants.find((p) => p.id === plantId));
  const repot = usePlantStore((s) => s.repot);

  const [potText, setPotText] = useState(String(plant?.potDiameterCm ?? 16));
  const [soil, setSoil] = useState<SoilType>(plant?.soil ?? 'standard');

  if (!plant) {
    return (
      <View style={styles.center}>
        <Text>Plant not found.</Text>
      </View>
    );
  }

  const save = () => {
    const pot = parseInt(potText, 10);
    if (!pot || pot <= 0) return;
    repot(plant.id, { potDiameterCm: pot, soil });
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SectionTitle>🪴 Repot {plant.name}</SectionTitle>
      <Muted style={{ marginBottom: space.lg }}>
        Updating the pot recalculates the watering estimate and resets the repot reminder.
      </Muted>

      <Field label="New pot diameter (cm)">
        <Input keyboardType="number-pad" value={potText} onChangeText={setPotText} />
      </Field>

      <Field label="Soil / mix">
        <OptionPicker options={SOIL_OPTIONS} value={soil} onChange={setSoil} />
      </Field>

      <Button title="Done — mark repotted" onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
