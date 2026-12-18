import React from 'react';
import { router } from 'expo-router';
import { useApp, useData } from '../state/AppContext';
import { Button, EmptyState, Loading, Screen } from '../components/ui';
import { LessonCard } from '../components/LessonCard';

export default function BookmarksScreen() {
  const { lib } = useApp();
  const { data } = useData(async (r) => ({ ids: await r.bookmarks(), progress: await r.allProgress() }));
  if (!data) return <Screen edges={[]}><Loading /></Screen>;
  const lessons = data.ids.map((id) => lib.lesson(id)).filter((l) => !!l);
  return (
    <Screen edges={[]}>
      {lessons.length === 0 ? (
        <EmptyState
          icon="bookmark-outline"
          title="No saved topics yet"
          body="Tap the bookmark icon at the top of any lesson to keep it here."
          action={<Button kind="secondary" label="Browse the library" onPress={() => router.push('/library')} />}
        />
      ) : (
        lessons.map((l) => <LessonCard key={l!.id} lesson={l!} progress={data.progress.get(l!.id)} />)
      )}
    </Screen>
  );
}
