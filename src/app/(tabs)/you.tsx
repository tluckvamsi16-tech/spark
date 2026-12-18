import React, { useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';
import { currentStreak, dayKey, isMastered, subjectMastery } from '../../engine/progress';
import { shareBackup, pickAndRestore } from '../../db/backupFile';
import type { Settings } from '../../db/repository';
import { Button, Card, Chip, Gap, Loading, ProgressBar, Row, Screen, SectionHeader, T } from '../../components/ui';
import { spacing } from '../../theme/tokens';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, minWidth: 120 }}>
      <T variant="title">{value}</T>
      <T variant="small" muted>
        {label}
      </T>
    </View>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const { colors } = useApp();
  const btn = (icon: 'remove' | 'add', delta: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'Increase' : 'Decrease'} ${label}`}
      disabled={disabled}
      onPress={() => onChange(value + delta)}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
    </Pressable>
  );
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T style={{ flex: 1 }}>{label}</T>
      <Row gap={0} accessibilityLabel={`${label}: ${value}`}>
        {btn('remove', -1, value <= min)}
        <T variant="bodyStrong" style={{ minWidth: 28, textAlign: 'center' }}>
          {value}
        </T>
        {btn('add', 1, value >= max)}
      </Row>
    </Row>
  );
}

const TEXT_SIZES = [
  { label: 'Small', value: 0.9 },
  { label: 'Default', value: 1 },
  { label: 'Large', value: 1.15 },
  { label: 'Larger', value: 1.3 },
];

export default function YouScreen() {
  const { lib, repo, settings, updateSetting, notifyChanged, colors } = useApp();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const today = dayKey(Date.now());
  const { data } = useData(async (r) => ({
    progress: await r.allProgress(),
    totals: await r.totals(),
    days: await r.activeDays(),
    stats: await r.subjectStats(),
    saved: (await r.bookmarks()).length,
  }), [today]);

  if (!data) return <Screen><Loading /></Screen>;

  const completed = [...data.progress.values()].filter((p) => p.status === 'completed').length;
  const mastered = [...data.progress.values()].filter(isMastered).length;
  const accuracy = data.totals.answered ? Math.round((data.totals.correct / data.totals.answered) * 100) : 0;
  const statsBySubject = new Map(data.stats.map((s) => [s.subjectId, s]));
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => void updateSetting(k, v);

  const doExport = async () => {
    setBusy('export');
    try {
      await shareBackup(repo);
    } catch (e) {
      Alert.alert('Backup failed', (e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const doImport = () => {
    Alert.alert('Restore from backup?', 'This replaces all progress on this phone with the contents of the backup file.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Choose file',
        onPress: async () => {
          setBusy('import');
          try {
            const r = await pickAndRestore(repo);
            if (r) {
              notifyChanged();
              Alert.alert('Restored', `${r.rows} records restored.`);
            }
          } catch (e) {
            Alert.alert('Restore failed', (e as Error).message);
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  };

  const doReset = () => {
    Alert.alert('Reset all progress?', 'Lessons, quiz history, revision schedule and bookmarks will be erased. Settings are kept. Consider exporting a backup first.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          await repo.resetAll();
          notifyChanged();
        },
      },
    ]);
  };

  return (
    <Screen>
      <T variant="display" accessibilityRole="header">
        You
      </T>
      <Gap />
      <Card>
        <Row style={{ flexWrap: 'wrap' }} gap={spacing.lg}>
          <Stat label="Lessons completed" value={`${completed}/${lib.lessons.length}`} />
          <Stat label="Lessons mastered" value={String(mastered)} />
        </Row>
        <Gap />
        <Row style={{ flexWrap: 'wrap' }} gap={spacing.lg}>
          <Stat label="Questions answered" value={String(data.totals.answered)} />
          <Stat label="Accuracy" value={data.totals.answered ? `${accuracy}%` : '—'} />
        </Row>
        <Gap />
        <Row style={{ flexWrap: 'wrap' }} gap={spacing.lg}>
          <Stat label="Average answer time" value={data.totals.answered ? `${(data.totals.avgMs / 1000).toFixed(1)}s` : '—'} />
          <Stat label="Current streak" value={(() => { const n = currentStreak(data.days, today); return `${n} day${n === 1 ? '' : 's'}`; })()} />
        </Row>
      </Card>

      <SectionHeader title="Subject mastery" />
      <Card>
        {lib.subjects
          .filter((s) => lib.lessonsFor(s.id).length > 0)
          .map((s) => {
            const m = subjectMastery(lib.lessonsFor(s.id), data.progress);
            const st = statsBySubject.get(s.id);
            return (
              <View key={s.id} style={{ marginBottom: spacing.md }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="small" style={{ flex: 1 }}>
                    {s.title}
                  </T>
                  <T variant="label" muted>
                    {Math.round(m * 100)}%{st ? ` · ${Math.round((st.correct / st.answered) * 100)}% accurate` : ''}
                  </T>
                </Row>
                <ProgressBar value={m} color={colors.accents[s.accent]} label={`${s.title} mastery`} />
              </View>
            );
          })}
        <T variant="small" muted>
          Mastery rises from reading a lesson (50%) to scoring well on its quiz (100%). A lesson counts as mastered at 80% or more.
        </T>
      </Card>

      <SectionHeader title="Saved topics" />
      <Button kind="secondary" icon="bookmark-outline" label={`Open saved topics (${data.saved})`} onPress={() => router.push('/bookmarks')} />

      <SectionHeader title="Reading & display" />
      <Card>
        <T variant="label" muted>
          THEME
        </T>
        <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
          {(['system', 'light', 'dark'] as const).map((m) => (
            <Chip key={m} label={m[0].toUpperCase() + m.slice(1)} selected={settings.themeMode === m} onPress={() => set('themeMode', m)} />
          ))}
        </Row>
        <Gap />
        <T variant="label" muted>
          TEXT SIZE
        </T>
        <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
          {TEXT_SIZES.map((t) => (
            <Chip key={t.label} label={t.label} selected={settings.textScale === t.value} onPress={() => set('textScale', t.value)} />
          ))}
        </Row>
        <T variant="small" muted style={{ marginTop: spacing.sm }}>
          This combines with your phone’s own font-size setting.
        </T>
        <Row style={{ justifyContent: 'space-between', minHeight: 48, marginTop: spacing.sm }}>
          <T style={{ flex: 1 }}>Reduce motion (show still frames)</T>
          <Switch
            value={settings.reduceMotion}
            onValueChange={(v) => set('reduceMotion', v)}
            accessibilityLabel="Reduce motion"
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </Row>
        <Row style={{ justifyContent: 'space-between', minHeight: 48 }}>
          <T style={{ flex: 1 }}>Kai's voice in reels</T>
          <Switch
            value={settings.voiceOn}
            onValueChange={(v) => set('voiceOn', v)}
            accessibilityLabel="Kai's voice in reels"
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </Row>
      </Card>

      <SectionHeader title="Goals" />
      <Card>
        <Stepper label="Lessons per day" value={settings.dailyLessonGoal} min={1} max={5} onChange={(v) => set('dailyLessonGoal', v)} />
        <Stepper label="Questions per day" value={settings.dailyQuestionGoal} min={5} max={50} onChange={(v) => set('dailyQuestionGoal', v)} />
        <Row style={{ justifyContent: 'space-between', minHeight: 48 }}>
          <T style={{ flex: 1 }}>Show learning streak</T>
          <Switch
            value={settings.showStreak}
            onValueChange={(v) => set('showStreak', v)}
            accessibilityLabel="Show learning streak"
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </Row>
      </Card>

      <SectionHeader title="Your data" />
      <Card>
        <T variant="small" muted>
          Progress is stored only on this phone. A backup is a small JSON file you can keep anywhere and restore later or on a
          new phone.
        </T>
        <Gap />
        <Button label="Export backup" icon="share-outline" onPress={doExport} loading={busy === 'export'} />
        <Gap size="sm" />
        <Button kind="secondary" label="Restore from backup" icon="download-outline" onPress={doImport} loading={busy === 'import'} />
        <Gap size="sm" />
        <Button kind="danger" label="Reset all progress" icon="trash-outline" onPress={doReset} />
      </Card>

      <SectionHeader title="About" />
      <Button kind="ghost" icon="information-circle-outline" label="About, sources and licences" onPress={() => router.push('/about')} />
    </Screen>
  );
}
