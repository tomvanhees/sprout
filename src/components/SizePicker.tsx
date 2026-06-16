import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip, Input, Muted } from '@/components/ui';
import { SIZE_GUIDE, heightToTier, tierInfo, tierToHeight } from '@/lib/watering';
import { SizeTier } from '@/types';
import { space } from '@/theme';

/** 5 tier presets + a Custom (cm) field, all backed by the canonical heightCm. */
export function SizePicker({
  heightCm,
  onChange,
}: {
  heightCm: number;
  onChange: (cm: number) => void;
}) {
  const currentTier = heightToTier(heightCm);
  const isPreset = tierToHeight(currentTier) === heightCm;
  const [custom, setCustom] = useState(!isPreset);
  const [draft, setDraft] = useState(String(heightCm));

  const selectTier = (tier: SizeTier) => {
    setCustom(false);
    onChange(tierToHeight(tier));
  };

  const info = tierInfo(currentTier);

  return (
    <View>
      <View style={styles.row}>
        {SIZE_GUIDE.map((t) => (
          <Chip
            key={t.tier}
            label={t.label}
            selected={!custom && t.tier === currentTier}
            onPress={() => selectTier(t.tier)}
          />
        ))}
        <Chip label="Custom cm" selected={custom} onPress={() => setCustom(true)} />
      </View>

      {custom ? (
        <Input
          keyboardType="number-pad"
          value={draft}
          onChangeText={(text) => {
            setDraft(text);
            const n = parseInt(text, 10);
            if (!Number.isNaN(n) && n > 0) onChange(n);
          }}
          placeholder="Height in cm"
        />
      ) : (
        <Muted>
          {info.label}: ~{info.minCm}
          {Number.isFinite(info.maxCm) ? `–${info.maxCm}` : '+'} cm tall · {info.examples}
        </Muted>
      )}
      {custom ? (
        <Muted style={{ marginTop: space.xs }}>
          {heightCm} cm → {tierInfo(currentTier).label} size
        </Muted>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: space.sm },
});
