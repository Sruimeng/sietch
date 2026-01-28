import { db } from '@/db';
import type { Session } from '@/types';
import type { GameState } from '@/types/api';
import { createInitialGameState } from '@/types/api';
import { useCallback, useEffect, useState } from 'react';

export function useSession(id: string) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.sessions
      .get(id)
      .then((s: Session | undefined) => {
        setSession(s ?? null);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [id]);

  const update = useCallback(
    async (state: GameState): Promise<void> => {
      await db.sessions.update(id, {
        game_state: state,
        updated_at: Date.now(),
      });

      const updated = await db.sessions.get(id);
      if (updated) setSession(updated);
    },
    [id],
  );

  return { session, loading, update };
}

export function useCreateSession() {
  const [creating, setCreating] = useState(false);

  const create = useCallback(async (title: string): Promise<string> => {
    setCreating(true);

    const session: Session = {
      id: crypto.randomUUID(),
      title,
      created_at: Date.now(),
      updated_at: Date.now(),
      status: 'idle',
      turn_count: 0,
      game_state: createInitialGameState(),
      running_summary: '',
      chat_history: [],
    };

    await db.sessions.add(session);
    setCreating(false);

    return session.id;
  }, []);

  return { create, creating };
}

export function useSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.sessions
      .orderBy('updated_at')
      .reverse()
      .toArray()
      .then((s: Session[]) => {
        setSessions(s);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  const refresh = useCallback(async (): Promise<void> => {
    const s = await db.sessions.orderBy('updated_at').reverse().toArray();
    setSessions(s);
  }, []);

  return { sessions, loading, refresh };
}

export function useDeleteSession() {
  const [deleting, setDeleting] = useState(false);

  const deleteSession = useCallback(async (id: string): Promise<void> => {
    setDeleting(true);
    await db.sessions.delete(id);
    await db.chronicles.where('session_id').equals(id).delete();
    setDeleting(false);
  }, []);

  return { deleteSession, deleting };
}
