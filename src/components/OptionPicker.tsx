import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Chip, Muted } from '@/components/ui';
import { space } from '@/theme';

export interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export function OptionPicker<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <View>
      <View style={styles.row}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
        ))}
      </View>
      {selected?.hint ? <Muted>{selected.hint}</Muted> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: space.xs },
});

export const THIRST_OPTIONS: Option<'low' | 'medium' | 'high'>[] = [
  { value: 'low', label: 'Low', hint: 'Succulents, cacti — drink slowly, water sparingly.' },
  { value: 'medium', label: 'Medium', hint: 'Most foliage houseplants.' },
  { value: 'high', label: 'High', hint: 'Ferns, calatheas, herbs — like staying moist.' },
];

export const LIGHT_OPTIONS: Option<'low' | 'medium' | 'bright'>[] = [
  { value: 'low', label: 'Low', hint: 'Away from windows — slower water use.' },
  { value: 'medium', label: 'Medium', hint: 'Bright room, indirect light.' },
  { value: 'bright', label: 'Bright', hint: 'Near a sunny window — uses water faster.' },
];

export const SOIL_OPTIONS: Option<'draining' | 'standard' | 'retentive'>[] = [
  { value: 'draining', label: 'Draining', hint: 'Cactus/sandy mix — dries out faster.' },
  { value: 'standard', label: 'Standard', hint: 'Regular potting mix.' },
  { value: 'retentive', label: 'Retentive', hint: 'Peaty / moisture-retaining — stays wet longer.' },
];
