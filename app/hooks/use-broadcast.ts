import type { BroadcastMessage } from '@/services/broadcast';
import { sessionBroadcast } from '@/services/broadcast';
import { useEffect } from 'react';

export function useBroadcast(sessionId: string, onConflict: () => void): void {
  useEffect(() => {
    const unsubscribe = sessionBroadcast.subscribe(sessionId, (msg: BroadcastMessage) => {
      if (msg.type === 'DB_UPDATED' && msg.sessionId === sessionId) {
        onConflict();
      }
    });

    return unsubscribe;
  }, [sessionId, onConflict]);
}
