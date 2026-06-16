import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { usePlantStore } from '@/store/usePlantStore';
import { Button, Card, Field, Input, Muted, SectionTitle } from '@/components/ui';
import { OptionPicker } from '@/components/OptionPicker';
import { SCHEMA_VERSION } from '@/db/migrations';
import { CATALOG_VERSION } from '@/data/plants';
import { Hemisphere } from '@/types';
import { colors, font, space } from '@/theme';

export default function SettingsScreen() {
  const settings = usePlantStore((s) => s.settings);
  const setHemisphere = usePlantStore((s) => s.setHemisphere);
  const setNotifications = usePlantStore((s) => s.setNotifications);
  const exportData = usePlantStore((s) => s.exportData);
  const importData = usePlantStore((s) => s.importData);
  const [busy, setBusy] = useState(false);
  const [hourText, setHourText] = useState(String(settings.reminderHour));

  const onExport = async () => {
    setBusy(true);
    try {
      await exportData();
    } catch {
      Alert.alert('Export failed');
    } finally {
      setBusy(false);
    }
  };

  const onImport = () => {
    Alert.alert('Import data?', 'This replaces all current data. Your current data is backed up first.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Import',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            const res = await importData();
            if (res) Alert.alert('Imported', `${res.plants} plants and ${res.rooms} rooms restored.`);
          } catch {
            Alert.alert('Import failed', 'The file could not be read or was invalid.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const commitHour = () => {
    let h = parseInt(hourText, 10);
    if (Number.isNaN(h)) h = 9;
    h = Math.min(23, Math.max(0, h));
    setHourText(String(h));
    setNotifications(settings.notificationsEnabled, h);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SectionTitle>Season</SectionTitle>
      <Card style={{ marginBottom: space.lg }}>
        <Field label="Hemisphere" hint="Drives the growing/dormant season used to adjust watering.">
          <OptionPicker<Hemisphere>
            options={[
              { value: 'north', label: 'Northern', hint: 'Growing season roughly Apr–Sep.' },
              { value: 'south', label: 'Southern', hint: 'Growing season roughly Oct–Mar.' },
            ]}
            value={settings.hemisphere}
            onChange={setHemisphere}
          />
        </Field>
      </Card>

      <SectionTitle>Reminders</SectionTitle>
      <Card style={{ marginBottom: space.lg }}>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Daily care notifications</Text>
          <Switch
            value={settings.notificationsEnabled}
            onValueChange={(v) => setNotifications(v, settings.reminderHour)}
            trackColor={{ true: colors.primary }}
          />
        </View>
        {settings.notificationsEnabled ? (
          <Field label="Reminder time (hour, 0–23)">
            <Input keyboardType="number-pad" value={hourText} onChangeText={setHourText} onBlur={commitHour} />
          </Field>
        ) : null}
        <Muted>Local reminders are best-effort and won&apos;t fire if the app is force-closed.</Muted>
      </Card>

      <SectionTitle>Backup</SectionTitle>
      <Card style={{ marginBottom: space.lg }}>
        <Button title="Export data" onPress={onExport} loading={busy} />
        <Button title="Import data" variant="secondary" onPress={onImport} style={{ marginTop: space.sm }} />
        <Muted style={{ marginTop: space.sm }}>
          Export saves all rooms, plants, history and photos to a single file you can share or keep as a backup.
        </Muted>
      </Card>

      <SectionTitle>About</SectionTitle>
      <Card>
        <Row label="App version" value={Constants.expoConfig?.version ?? '1.0.0'} />
        <Row label="Data schema" value={`v${SCHEMA_VERSION}`} />
        <Row label="Plant catalog" value={`v${CATALOG_VERSION}`} />
      </Card>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.md },
  switchLabel: { fontSize: font.body, fontWeight: '600', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.xs },
  rowLabel: { color: colors.muted, fontSize: font.body },
  rowValue: { color: colors.text, fontSize: font.body, fontWeight: '700' },
});
