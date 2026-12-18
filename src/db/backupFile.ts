import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import type { Repository } from './repository';

/**
 * Writes a backup to the app cache and opens the system share sheet so the
 * learner can save it to Files, Drive, email, etc. No server is involved.
 */
export async function shareBackup(repo: Repository): Promise<void> {
  const backup = await repo.exportBackup();
  const stamp = backup.exportedAt.slice(0, 10);
  const file = new File(Paths.cache, `spark-backup-${stamp}.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(backup));
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Save your Spark backup',
    UTI: 'public.json',
  });
}

/** Lets the learner pick a backup file and restores it. Returns null if cancelled. */
export async function pickAndRestore(repo: Repository): Promise<{ rows: number } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const text = await new File(result.assets[0].uri).text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON, so it cannot be a Spark backup.');
  }
  return repo.importBackup(data);
}
