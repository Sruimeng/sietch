import { getDungeonClient } from '@/services/dungeon-client';
import type { ArchiveEvent, ChatMessage, GameState, StateDiffEvent } from '@/types/api';
import { applyStateDiff, compressHistory, createInitialGameState } from '@/types/api';
import { useCallback, useRef, useState } from 'react';

export interface DungeonState {
  gameState: GameState;
  chatHistory: ChatMessage[];
  previousSummary: string | null;
  narrativeBuffer: string;
  nextOptions: string[];
  isStreaming: boolean;
  error: string | null;
}

interface UseDungeonReturn {
  state: DungeonState;
  submitAction: (userInput: string) => Promise<void>;
  reset: () => void;
  abort: () => void;
}

interface UseDungeonOptions {
  initialState?: Partial<DungeonState>;
}

export function useDungeon(sessionId: string, options: UseDungeonOptions = {}): UseDungeonReturn {
  const [state, setState] = useState<DungeonState>({
    gameState: createInitialGameState(),
    chatHistory: [],
    previousSummary: null,
    narrativeBuffer: '',
    nextOptions: ['查看环境', '与公会接待员交谈', '查看任务告示板'],
    isStreaming: false,
    error: null,
    ...options.initialState,
  });

  const clientRef = useRef(getDungeonClient());
  const pendingHistoryRef = useRef<ChatMessage[]>([]);

  const submitAction = useCallback(
    async (userInput: string) => {
      if (state.isStreaming) return;

      // Clear error and start streaming
      setState((prev) => ({
        ...prev,
        isStreaming: true,
        narrativeBuffer: '',
        error: null,
      }));

      // Add user message to history (pending until stream ends)
      pendingHistoryRef.current = [
        ...state.chatHistory,
        { role: 'user' as const, content: userInput },
      ];

      await clientRef.current.submitAction(
        {
          mode: 'dungeon',
          user_input: userInput,
          session_id: sessionId,
          game_state: state.gameState,
          chat_history: pendingHistoryRef.current,
          previous_summary: state.previousSummary ?? undefined,
        },
        {
          onStateDiff: (data: StateDiffEvent) => {
            setState((prev) => ({
              ...prev,
              gameState: applyStateDiff(prev.gameState, data),
              nextOptions: data.next_options || prev.nextOptions,
            }));
          },

          onStream: (data) => {
            setState((prev) => ({
              ...prev,
              narrativeBuffer: prev.narrativeBuffer + data.delta,
            }));
          },

          onStreamEnd: () => {
            setState((prev) => ({
              ...prev,
              isStreaming: false,
              chatHistory: [
                ...pendingHistoryRef.current,
                { role: 'assistant' as const, content: prev.narrativeBuffer },
              ],
            }));
          },

          onArchive: (data: ArchiveEvent) => {
            setState((prev) => ({
              ...prev,
              chatHistory: compressHistory(prev.chatHistory, data),
              previousSummary: data.summary,
            }));
          },

          onError: (data) => {
            setState((prev) => ({
              ...prev,
              isStreaming: false,
              error: `${data.agent}: ${data.error}`,
            }));
          },

          onComplete: () => {
            // Final cleanup if needed
          },
        },
      );
    },
    [sessionId, state.isStreaming, state.chatHistory, state.gameState, state.previousSummary],
  );

  const reset = useCallback(() => {
    clientRef.current.abort();
    setState({
      gameState: createInitialGameState(),
      chatHistory: [],
      previousSummary: null,
      narrativeBuffer: '',
      nextOptions: ['查看环境', '与公会接待员交谈', '查看任务告示板'],
      isStreaming: false,
      error: null,
    });
  }, []);

  const abort = useCallback(() => {
    clientRef.current.abort();
    setState((prev) => ({
      ...prev,
      isStreaming: false,
    }));
  }, []);

  return {
    state,
    submitAction,
    reset,
    abort,
  };
}
