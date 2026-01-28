import type { GameState } from './api';

export type SessionStatus = 'idle' | 'processing' | 'error';

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface Session {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  status: SessionStatus;
  turn_count: number;
  game_state: GameState;
  running_summary: string;
  chat_history: Message[];
}

export interface Chronicle {
  id: string;
  session_id: string;
  chapter_title: string;
  summary_text: string;
  timestamp: number;
  tags: string[];
}

export interface Setting<T = string | number | boolean> {
  key: string;
  value: T;
}
