// ═══════════════════════════════════════════════════════════
// Dungeon Engine API Types (aligned with frontend-dungeon.md)
// ═══════════════════════════════════════════════════════════

// Request Types
export interface DungeonRequest {
  mode: 'dungeon';
  user_input: string;
  session_id: string;
  game_state: GameState;
  chat_history: ChatMessage[];
  previous_summary?: string;
}

export interface GameState {
  player: PlayerStats;
  environment: EnvInfo;
  combat: CombatInfo | null;
}

export interface PlayerStats {
  hp: number;
  max_hp: number;
  mp: number;
  max_mp: number;
  items: Item[];
  location: string;
}

export interface Item {
  name: string;
  count: number;
}

export interface EnvInfo {
  description: string;
  npcs: string[];
  exits: string[];
}

export interface CombatInfo {
  enemy_name?: string;
  enemy_hp: number;
  enemy_max_hp?: number;
  turn_order: string[];
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// SSE Response Events
export interface StateDiffEvent {
  hp_delta?: number;
  mp_delta?: number;
  item_add?: string[];
  item_remove?: string[];
  location_change?: string;
  combat_update?: CombatInfo | null;
  next_options?: string[];
}

export interface StreamEvent {
  agent: 'narrator' | 'keeper';
  delta: string;
}

export interface StreamEndEvent {
  agent: 'narrator' | 'keeper';
}

export interface ArchiveEvent {
  summary: string;
  title: string;
  prune_start: number;
  prune_end: number;
}

export interface ErrorEvent {
  agent: string;
  error: string;
}

// SSE Event Types
export type SSEEventType = 'state_diff' | 'stream' | 'stream_end' | 'archive' | 'error';

export interface SSEMessage {
  event: SSEEventType;
  data: string;
}

// Handlers
export interface DungeonSSEHandlers {
  onStateDiff: (data: StateDiffEvent) => void;
  onStream: (data: StreamEvent) => void;
  onStreamEnd: (data: StreamEndEvent) => void;
  onArchive: (data: ArchiveEvent) => void;
  onError: (data: ErrorEvent) => void;
  onComplete: () => void;
}

// Initial state factory
export function createInitialGameState(): GameState {
  return {
    player: {
      hp: 100,
      max_hp: 100,
      mp: 50,
      max_mp: 50,
      items: [
        { name: '治疗药水', count: 3 },
        { name: '火把', count: 1 },
      ],
      location: '冒险者公会',
    },
    environment: {
      description: '熙熙攘攘的冒险者公会大厅，墙上贴满了任务告示',
      npcs: ['公会接待员', '神秘的老法师'],
      exits: ['大门 (通往城镇)', '楼梯 (通往二楼)'],
    },
    combat: null,
  };
}

// Apply state diff to game state
export function applyStateDiff(state: GameState, diff: StateDiffEvent): GameState {
  const newPlayer = { ...state.player };

  if (diff.hp_delta != null) {
    newPlayer.hp = Math.max(0, Math.min(newPlayer.max_hp, newPlayer.hp + diff.hp_delta));
  }
  if (diff.mp_delta != null) {
    newPlayer.mp = Math.max(0, Math.min(newPlayer.max_mp, newPlayer.mp + diff.mp_delta));
  }
  if (diff.location_change) {
    newPlayer.location = diff.location_change;
  }

  // Handle item changes
  if (diff.item_remove?.length) {
    const items = [...newPlayer.items];
    for (const name of diff.item_remove) {
      const idx = items.findIndex((i) => i.name === name);
      if (idx !== -1) {
        items[idx].count--;
        if (items[idx].count <= 0) items.splice(idx, 1);
      }
    }
    newPlayer.items = items;
  }
  if (diff.item_add?.length) {
    const items = [...newPlayer.items];
    for (const name of diff.item_add) {
      const existing = items.find((i) => i.name === name);
      if (existing) existing.count++;
      else items.push({ name, count: 1 });
    }
    newPlayer.items = items;
  }

  return {
    player: newPlayer,
    environment: state.environment,
    combat: diff.combat_update !== undefined ? diff.combat_update : state.combat,
  };
}

// Compress chat history with archive
export function compressHistory(history: ChatMessage[], archive: ArchiveEvent): ChatMessage[] {
  return [
    ...history.slice(0, archive.prune_start),
    { role: 'system', content: `[历史摘要] ${archive.summary}` },
    ...history.slice(archive.prune_end),
  ];
}
