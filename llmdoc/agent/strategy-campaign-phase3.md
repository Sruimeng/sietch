---
id: strategy-campaign-phase3
type: agent_strategy
status: ready
mission: Phase 3 - 逻辑联调 (Integration Wiring)
---

# Campaign Strategy: Phase 3 Integration

> **Mission**: Wire Home → Session → Game → SSE flow
> **Execution Mode**: Parallel (4 independent blocks)
> **Style**: Hemingway (Terse, Early Returns, No Fluff)

---

## <Constitution>

**Tech Stack Constraints:**
- Framework: React 19 + React Router 7
- State: Local hooks (NO Zustand for session logic)
- DB: IndexedDB via Dexie
- SSE: EventSource native API
- Type Safety: Strict TypeScript

**Architectural Rules:**
1. Routes handle navigation ONLY
2. Hooks encapsulate stateful logic
3. Services are pure utilities
4. Types defined BEFORE implementation
5. Max nesting depth: 3

**Forbidden Patterns:**
- ❌ Fetch in components (use loaders)
- ❌ Deep nesting (>3 levels)
- ❌ "What" comments
- ❌ Magic values (use constants)
- ❌ `any` type

---

## <StyleProtocol>

**Source:** `llmdoc/reference/style-hemingway.md`

**Enforcement Rules:**
1. **Early Returns**: Guard clauses at function top
2. **Type-First**: Interface before implementation
3. **Newspaper Structure**: Critical logic at top
4. **One Responsibility**: Function does ONE thing
5. **No Fluff**: Delete prefixes (Abstract, Base), suffixes (Manager, Data)

**Code Example:**
```typescript
// ❌ WRONG
function processUser(user?: User) {
  if (user) {
    if (user.isActive) {
      return doSomething();
    }
  }
}

// ✅ CORRECT
function processUser(user?: User) {
  if (!user) return;
  if (!user.isActive) return;
  return doSomething();
}
```

---

## Execution Blocks

### BLOCK A: Home Page Entry Point
**Status**: INDEPENDENT (Can run in parallel)
**Files**: `/Users/mac/Desktop/project/Sruimeng/sietch/app/routes/_index.tsx`

**Current State:**
```typescript
// Landing page with static links (NO game entry)
<a href="https://reactrouter.com/">React Router Docs</a>
```

**Target State:**
```typescript
import { useCreateSession } from '@/hooks/useSession';
import { useNavigate } from 'react-router';

export default function Index() {
  const { create, creating } = useCreateSession();
  const navigate = useNavigate();
  const { t } = useTranslation('common');

  const handleNewGame = async () => {
    const id = await create(t('game.new_session', 'New Adventure'));
    navigate(`/game?session=${id}`);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <h1>{t('game.title', 'Infinite Dungeon')}</h1>
      <button onClick={handleNewGame} disabled={creating}>
        {creating ? t('game.creating', 'Creating...') : t('game.new_game', 'New Game')}
      </button>
    </div>
  );
}
```

**Constraints:**
- Use existing `useCreateSession()` from `/Users/mac/Desktop/project/Sruimeng/sietch/app/hooks/useSession.ts`
- Add i18n keys to `app/locales/zh.json`, `app/locales/en.json`
- Button styling: UnoCSS atomic classes

**Validation:**
- Click "New Game" → Session created in IndexedDB
- Navigate to `/game?session={uuid}`

---

### BLOCK B: Game Route Session Integration
**Status**: DEPENDS ON BLOCK A (Sequential execution after A)
**Files**: `/Users/mac/Desktop/project/Sruimeng/sietch/app/routes/game/route.tsx`

**Current State:**
```typescript
// Hardcoded SSE URL, NO session loading
const { state, bgUrl, messages, combat } = useGameSSE('/api/game/stream');
```

**Target State:**
```typescript
import { useSearchParams } from 'react-router';
import { useSession } from '@/hooks/useSession';
import { useGameSSE } from '@/hooks/use-game-sse';

export default function GameRoute() {
  const [params] = useSearchParams();
  const sessionId = params.get('session');

  if (!sessionId) {
    return <ErrorPage message="Missing session ID" />;
  }

  const { session, loading, update } = useSession(sessionId);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!session) {
    return <ErrorPage message="Session not found" />;
  }

  const { state, bgUrl, messages, combat } = useGameSSE(
    `/api/game/stream?session=${sessionId}`,
    session.game_state
  );

  const [inputLocked, setInputLocked] = useState(false);

  const handleInput = async (text: string) => {
    setInputLocked(true);
    try {
      await fetch('/api/game/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session: sessionId, command: text }),
      });
    } finally {
      setInputLocked(false);
    }
  };

  return (
    <>
      <BackgroundStage url={bgUrl} />
      <PlayerHUD state={state} />
      <NarrativeConsole messages={messages} onInput={handleInput} locked={inputLocked} />
      <CombatCard {...combat} />
    </>
  );
}
```

**Constraints:**
- Early return for missing session ID
- Early return for loading state
- Early return for missing session
- Use `session.game_state` as initial SSE state

**Validation:**
- Visit `/game?session={invalid}` → "Session not found"
- Visit `/game` → "Missing session ID"
- Visit `/game?session={valid}` → Game UI renders

---

### BLOCK C: SSE Hook Initial State Support
**Status**: DEPENDS ON BLOCK B (Sequential execution after B)
**Files**: `/Users/mac/Desktop/project/Sruimeng/sietch/app/hooks/use-game-sse.ts`

**Current State:**
```typescript
// SSE hook starts with null state, waits for first event
const [state, setState] = useState<PlayerUIState | null>(null);
```

**Target State:**
```typescript
interface UseGameSSEOptions {
  url: string;
  initialState?: PlayerUIState;
}

export function useGameSSE(
  url: string,
  initialState?: PlayerUIState
): UseGameSSEReturn {
  const [state, setState] = useState<PlayerUIState | null>(initialState ?? null);
  // ... rest of hook logic
}
```

**Constraints:**
- Backward compatible (initialState optional)
- Type-first design (define interface before implementation)

**Validation:**
- Game route shows player HP immediately (no "Loading...")
- SSE events still update state

---

### BLOCK D: Mock API (Optional - IF Backend Missing)
**Status**: INDEPENDENT (Can run in parallel)
**Files**: `/Users/mac/Desktop/project/Sruimeng/sietch/app/mocks/game-api.ts` (NEW)

**Target State:**
```typescript
// Mock SSE server for local dev
export function startMockGameAPI() {
  if (import.meta.env.PROD) return;

  // Intercept /api/game/stream
  // Return mock SSE events via setTimeout
}
```

**Constraints:**
- Only runs in DEV mode
- Returns realistic SSE events (state_diff, narrative, visual_update)
- Uses `setTimeout()` for streaming simulation

**Validation:**
- Dev mode: Game works without real backend
- Prod mode: Mock code not included in bundle

---

## Implementation Order

**PARALLEL PATH 1 (Frontend Critical)**
1. **BLOCK A** → Home page entry
2. **BLOCK B** → Game route session wiring
3. **BLOCK C** → SSE initial state fix

**PARALLEL PATH 2 (Backend Mock)**
1. **BLOCK D** → Mock API (if needed)

**Sequential Execution:**
- A → B → C (Must run in order)
- D (Can run anytime)

---

## Quality Gates

**Critic Review Checklist:**
1. ✅ All functions have early returns
2. ✅ Max nesting depth ≤ 3
3. ✅ No "what" comments
4. ✅ Type-first design (interfaces before code)
5. ✅ No bureaucratic naming (Manager, Abstract, etc.)
6. ✅ UnoCSS atomic classes (no inline styles)
7. ✅ i18n keys defined in both `zh.json` and `en.json`

**Functional Validation:**
1. Click "New Game" → Session created in IndexedDB
2. Navigate to `/game?session={id}` → Game renders immediately
3. Type command → POST to `/api/game/command`
4. SSE events → UI updates (state, narrative, visuals)

---

## Related Docs

- Constitution: `/Users/mac/Desktop/project/Sruimeng/sietch/llmdoc/reference/constitution.md`
- Style Guide: `/Users/mac/Desktop/project/Sruimeng/sietch/llmdoc/reference/style-hemingway.md`
- Tech Stack: `/Users/mac/Desktop/project/Sruimeng/sietch/llmdoc/reference/tech-stack.md`
