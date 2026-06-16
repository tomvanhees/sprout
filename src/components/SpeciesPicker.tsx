import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Input } from '@/components/ui';
import { Species, findSpecies } from '@/data/plants';
import { colors, font, radius, space } from '@/theme';

export function SpeciesPicker({ onSelect }: { onSelect: (s: Species) => void }) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => findSpecies(query).slice(0, 40), [query]);
  return (
    <View style={{ flex: 1 }}>
      <Input
        placeholder="Search plants (e.g. monstera, fern, cactus)"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      <FlatList
        style={{ marginTop: space.md }}
        data={results}
        keyExtractor={(s) => s.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => onSelect(item)}>
            <Text style={styles.name}>{item.commonName}</Text>
            {item.latinName ? <Text style={styles.latin}>{item.latinName}</Text> : null}
          </Pressable>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No matches — you can add it manually.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: space.md,
    paddingHorizontal: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space.sm,
  },
  name: { fontSize: font.body, fontWeight: '700', color: colors.text },
  latin: { fontSize: font.small, color: colors.muted, fontStyle: 'italic', marginTop: 2 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: space.lg },
});
