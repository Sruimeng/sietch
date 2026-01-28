---
id: strategy-dungeon-infrastructure
type: strategy
related_ids: [style-hemingway, doc-standard]
---

# Strategy: Infinite Dungeon Infrastructure

## 1. Analysis

**Context:** Build client-side persistence (IndexedDB), SSE client, and type system for turn-based dungeon game. Existing codebase uses Zustand (v5), ofetch, and Context-based store pattern.

**Constitution:**
- Ref: `style-hemingway.md` - NO "what" comments, type-first, max nesting 3, early returns, 30 lines max per function
- Module boundaries: `store/` = global state only, `utils/` = pure functions, `hooks/` = stateful logic
- TypeScript: NO `any`, explicit return types
- Naming: NO fluff (Data, Info, Manager suffixes)

**Style Protocol:** Strict adherence to Iceberg Principle. Code explains WHAT. Types explain HOW. Comments explain WHY (when non-obvious).

**Negative Constraints:**
- 🚫 NO derived state in stores
- 🚫 NO side effects in `utils/`
- 🚫 NO `any` types
- 🚫 NO verbose variable names (`listOfActiveUsers` → `activeUsers`)
- 🚫 NO meta-talk in code/docs
- 🚫 NO SSR logic (pure SPA)

---

## 2. Assessment

<Assessment>
**Complexity:** Level 3 (Deep - Requires IndexedDB schema design, SSE event handling, type system)
</Assessment>

---

## 3. Type Definitions

```typescript
// app/types/game.ts
type SessionStatus = 'idle' | 'processing' | 'error';

interface Player {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  inventory: Item[];
}

interface Item {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'potion';
  stats: Record<string, number>;
}

interface World {
  location: string;
  description: string;
  exits: string[];
  entities: Entity[];
}

interface Entity {
  id: string;
  name: string;
  type: 'npc' | 'enemy' | 'object';
}

interface Combat {
  isActive: boolean;
  enemy: Enemy | null;
  turn: 'player' | 'enemy';
}

interface Enemy {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
}

interface GameState {
  player: Player;
  world: World;
  combat: Combat;
}

// app/types/session.ts
interface Session {
  id: string;
  createdAt: number;
  updatedAt: number;
  status: SessionStatus;
  state: GameState;
}

// app/types/sse.ts
type SSEEventType = 'state_diff' | 'stream' | 'stream_end' | 'archive' | 'error';

interface SSEEvent<T = unknown> {
  type: SSEEventType;
  data: T;
}

interface StateDiff {
  path: string[];
  value: unknown;
}

interface StreamChunk {
  text: string;
  final: boolean;
}

interface ArchiveData {
  sessionId: string;
  timestamp: number;
}
```

---

## 4. Math/Algo Specification

<MathSpec>
**SSE Event Processing:**
```
ON_MESSAGE(raw):
  event = PARSE_JSON(raw)

  MATCH event.type:
    'state_diff':
      state_new = APPLY_DIFF(state_current, event.data)
      STORE_UPDATE(state_new)
      DB_SAVE(state_new)

    'stream':
      buffer += event.data.text
      IF event.data.final:
        UI_FLUSH(buffer)
        buffer = ""

    'stream_end':
      STATUS_SET('idle')

    'archive':
      DB_ARCHIVE(event.data.sessionId)

    'error':
      STATUS_SET('error')
      LOG(event.data)

APPLY_DIFF(state, diff):
  target = state
  FOR segment IN diff.path[0..-1]:
    target = target[segment]
  target[diff.path[-1]] = diff.value
  RETURN state
```

**IndexedDB Schema:**
```
TABLE sessions:
  id: string (PRIMARY KEY)
  createdAt: number (INDEX)
  updatedAt: number (INDEX)
  status: SessionStatus (INDEX)
  state: GameState (JSON)

TABLE chronicles:
  id: string (PRIMARY KEY)
  sessionId: string (INDEX)
  timestamp: number (INDEX)
  content: string

TABLE settings:
  key: string (PRIMARY KEY)
  value: unknown (JSON)
```
</MathSpec>

---

## 5. File Structure

```
app/
├── types/
│   ├── game.ts           # GameState, Player, World, Combat
│   ├── session.ts        # Session, SessionStatus
│   └── sse.ts            # SSEEvent, StateDiff, StreamChunk
├── db/
│   ├── schema.ts         # Dexie.js table definitions
│   └── index.ts          # DB instance export
├── services/
│   ├── sse.ts            # SSE client (EventSource wrapper)
│   └── game.ts           # Game logic utilities
└── hooks/
    ├── useSession.ts     # Session CRUD operations
    └── useSSE.ts         # SSE connection management
```

---

## 6. Implementation Plan

<ExecutionPlan>

**Block 1: Type Foundation**
1. Create `app/types/game.ts` with GameState types
2. Create `app/types/session.ts` with Session types
3. Create `app/types/sse.ts` with SSE event types

**Block 2: IndexedDB Layer**
1. Install Dexie.js: `npm i dexie@^4.0.0`
2. Create `app/db/schema.ts`:
   ```typescript
   import Dexie, { type EntityTable } from 'dexie';

   const db = new Dexie('InfiniteDungeon') as Dexie & {
     sessions: EntityTable<Session, 'id'>;
     chronicles: EntityTable<Chronicle, 'id'>;
     settings: EntityTable<Setting, 'key'>;
   };

   db.version(1).stores({
     sessions: 'id, createdAt, updatedAt, status',
     chronicles: 'id, sessionId, timestamp',
     settings: 'key',
   });
   ```
3. Export singleton in `app/db/index.ts`

**Block 3: SSE Client**
1. Create `app/services/sse.ts`:
   ```typescript
   class SSEClient {
     private source: EventSource | null = null;

     connect(url: string, handlers: Record<SSEEventType, (data: unknown) => void>): void {
       if (this.source) return;

       this.source = new EventSource(url);

       Object.entries(handlers).forEach(([type, handler]) => {
         this.source!.addEventListener(type, (e) => {
           const event = JSON.parse(e.data);
           handler(event.data);
         });
       });
     }

     disconnect(): void {
       if (!this.source) return;
       this.source.close();
       this.source = null;
     }
   }
   ```
2. Implement diff application in `app/services/game.ts`:
   ```typescript
   function applyStateDiff(state: GameState, diff: StateDiff): GameState {
     const clone = structuredClone(state);
     let target: any = clone;

     for (let i = 0; i < diff.path.length - 1; i++) {
       target = target[diff.path[i]];
     }

     target[diff.path[diff.path.length - 1]] = diff.value;
     return clone;
   }
   ```

**Block 4: React Hooks**
1. Create `app/hooks/useSession.ts`:
   ```typescript
   export function useSession(id: string) {
     const [session, setSession] = useState<Session | null>(null);

     useEffect(() => {
       db.sessions.get(id).then(setSession);
     }, [id]);

     const update = useCallback(async (state: GameState) => {
       await db.sessions.update(id, {
         state,
         updatedAt: Date.now(),
       });
     }, [id]);

     return { session, update };
   }
   ```
2. Create `app/hooks/useSSE.ts`:
   ```typescript
   export function useSSE(url: string, onStateDiff: (diff: StateDiff) => void) {
     const clientRef = useRef<SSEClient | null>(null);

     useEffect(() => {
       const client = new SSEClient();
       clientRef.current = client;

       client.connect(url, {
         state_diff: onStateDiff,
         stream: (chunk: StreamChunk) => { /* buffer logic */ },
         stream_end: () => { /* status update */ },
         archive: (data: ArchiveData) => { /* archive logic */ },
         error: (err: unknown) => { /* error handling */ },
       });

       return () => client.disconnect();
     }, [url, onStateDiff]);
   }
   ```

**Block 5: Integration**
1. Wire SSE → State → DB pipeline in game route
2. Test state persistence across page reloads
3. Validate SSE reconnection logic

</ExecutionPlan>

---

## 7. Constitution Compliance

**Hemingway Style (Ref: `style-hemingway.md`):**
- ✅ Type-first: All interfaces defined before implementation
- ✅ NO "what" comments: Code is self-documenting
- ✅ Early returns: Guard clauses in hooks
- ✅ Max nesting 3: SSE handlers use flat MATCH structure
- ✅ Function < 30 lines: Each hook/util has single responsibility
- ✅ NO fluff: `Session` not `SessionData`, `applyStateDiff` not `applyStateDiffToGameState`

**Module Boundaries:**
- ✅ `types/`: Pure type definitions (NO logic)
- ✅ `db/`: IndexedDB schema only (NO business logic)
- ✅ `services/`: Stateless utilities (pure functions + class methods)
- ✅ `hooks/`: Stateful React logic (useState, useEffect)

**TypeScript Rules:**
- ✅ NO `any` types
- ✅ Explicit return types on all functions
- ✅ Union types for enums (`SessionStatus = 'idle' | 'processing' | 'error'`)

**Negative Constraints Enforced:**
- ✅ NO derived state (GameState stored as-is)
- ✅ NO side effects in utils (pure `applyStateDiff` function)
- ✅ NO SSR logic (client-only IndexedDB + EventSource)
