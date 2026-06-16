import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { CareEvent } from '@/types';
import { taskDef } from '@/lib/taskDefinitions';
import { colors, font, radius, space } from '@/theme';

function describe(e: CareEvent): { icon: string; label: string } {
  if (e.type === 'note') return { icon: '📝', label: 'Note' };
  const def = e.kind ? taskDef(e.kind) : null;
  if (e.type === 'defer') return { icon: '⏭️', label: `${def?.label ?? 'Task'} deferred` };
  // done
  if (!def) return { icon: '✅', label: 'Done' };
  if (e.kind === 'water') return { icon: def.icon, label: `Watered${e.amountMl ? ` · ${e.amountMl} ml` : ''}` };
  if (e.kind === 'repot') return { icon: def.icon, label: `Repotted${e.potDiameterCm ? ` · ${e.potDiameterCm} cm pot` : ''}` };
  return { icon: def.icon, label: `${def.actionLabel}ed` };
}

function fmt(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function HistoryTimeline({ events }: { events: CareEvent[] }) {
  if (!events.length) {
    return <Text style={styles.empty}>No history yet.</Text>;
  }
  return (
    <View>
      {events.map((e) => {
        const { icon, label } = describe(e);
        return (
          <View key={e.id} style={styles.row}>
            <Text style={styles.icon}>{icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{label}</Text>
              {e.feedback ? <Text style={styles.meta}>Soil felt {e.feedback}</Text> : null}
              {e.note ? <Text style={styles.note}>{e.note}</Text> : null}
              {e.photoUri ? <Image source={{ uri: e.photoUri }} style={styles.photo} /> : null}
              <Text style={styles.date}>{fmt(e.at)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, paddingVertical: space.sm, alignItems: 'flex-start' },
  icon: { fontSize: 20, width: 26, textAlign: 'center' },
  label: { fontSize: font.body, fontWeight: '600', color: colors.text },
  meta: { fontSize: font.small, color: colors.muted, marginTop: 1 },
  note: { fontSize: font.small, color: colors.text, marginTop: space.xs },
  date: { fontSize: font.tiny, color: colors.muted, marginTop: space.xs },
  photo: { width: 120, height: 120, borderRadius: radius.md, marginTop: space.sm },
  empty: { color: colors.muted, fontSize: font.small },
});
