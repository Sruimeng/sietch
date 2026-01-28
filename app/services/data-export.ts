import { db } from '@/db';
import type { Chronicle, Session } from '@/types';

interface ExportData {
  version: string;
  exportedAt: number;
  session: Session;
  chronicles: Chronicle[];
}

export async function exportSession(sessionId: string): Promise<void> {
  const session = await db.sessions.get(sessionId);
  if (!session) throw new Error('Session not found');

  const chronicles = await db.chronicles.where('session_id').equals(sessionId).toArray();

  const data: ExportData = {
    version: '1.0.0',
    exportedAt: Date.now(),
    session,
    chronicles,
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `dungeon-save-${session.title}-${Date.now()}.json`;
  a.click();

  URL.revokeObjectURL(url);
}

export async function importSession(file: File): Promise<string> {
  const text = await file.text();
  const data: ExportData = JSON.parse(text);

  if (!data.version || !data.session) {
    throw new Error('Invalid save file');
  }

  const newId = crypto.randomUUID();
  const session: Session = {
    ...data.session,
    id: newId,
    title: `${data.session.title} (Imported)`,
    created_at: Date.now(),
    updated_at: Date.now(),
  };

  await db.sessions.add(session);

  for (const chronicle of data.chronicles) {
    await db.chronicles.add({
      ...chronicle,
      id: crypto.randomUUID(),
      session_id: newId,
    });
  }

  return newId;
}
