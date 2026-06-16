import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CareTask } from '@/types';
import { taskDef } from '@/lib/taskDefinitions';
import { dueLabel, isBefore, todayISO } from '@/lib/dates';
import { colors, font, radius, space } from '@/theme';

export function DueBadge({ task, today = todayISO() }: { task: CareTask; today?: string }) {
  const def = taskDef(task.kind);
  if (!task.enabled || !task.nextDueAt) {
    return (
      <View style={[styles.badge, { backgroundColor: colors.border }]}>
        <Text style={styles.badgeText}>
          {def.icon} {def.label} off
        </Text>
      </View>
    );
  }
  const overdue = isBefore(task.nextDueAt, today);
  const dueToday = task.nextDueAt === today;
  const bg = overdue ? colors.dangerSoft : dueToday ? colors.waterSoft : colors.primarySoft;
  const fg = overdue ? colors.danger : dueToday ? colors.water : colors.primaryDark;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>
        {def.icon} {dueLabel(task.nextDueAt, today)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: font.tiny, fontWeight: '700', color: colors.primaryDark },
});
