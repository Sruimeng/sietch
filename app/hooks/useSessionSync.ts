import { db } from '@/db';
import type { DungeonState } from '@/hooks/useDungeon';
import { useEffect, useRef } from 'react';

interface UseSessionSyncOptions {
  sessionId: string;
  state: DungeonState;
  enabled?: boolean;
}

export function useSessionSync({ sessionId, state, enabled = true }: UseSessionSyncOptions): void {
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (!enabled || isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const sync = async (): Promise<void> => {
      try {
        await db.sessions.update(sessionId, {
          game_state: state.gameState,
          chat_history: state.chatHistory,
          updated_at: Date.now(),
        });
      } catch {
        // Silent fail - sync is best-effort
      }
    };

    sync();
  }, [sessionId, state.gameState, state.chatHistory, enabled]);
}
