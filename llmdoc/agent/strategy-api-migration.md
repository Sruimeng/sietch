---
id: strategy-api-migration
type: strategy
related_ids: [strategy-dungeon-infrastructure, frontend-dungeon, nexus-api-reference, style-hemingway]
---

# Strategy: API Migration (Old Protocol Elimination)

## 1. Analysis

**Context:** Investigator found two parallel API implementations. The NEW protocol (`types/api.ts`, `services/dungeon-client.ts`) is aligned with `frontend-dungeon.md`. The OLD protocol (`types/game.ts`, `services/sse.ts`) is obsolete but still imported by `routes/game/route.tsx`.

**Constitution (Ref: style-hemingway):**
- Early returns, max 3 nesting levels
- Functions < 30 lines
- Type-First design
- No "what" comments
- Delete fluff (prefixes like `I`, suffixes like `Data`, `Info`)

**Style Protocol:** Strict adherence to `llmdoc/reference/style-hemingway.md` (Iceberg Principle, No Fluff).

**Negative Constraints:**
- 🚫 DO NOT keep orphaned type definitions
- 🚫 DO NOT mix old/new protocols in same module
- 🚫 DO NOT leave unused imports
- 🚫 DO NOT add migration comments explaining the change
- 🚫 DO NOT preserve EventSource-based SSE (replaced by fetch + ReadableStream)

## 2. Assessment

<Assessment>
**Complexity:** Level 2 (Cleanup)
**Risk:** Low (NEW protocol already implemented and functional)
**Scope:** Delete 8 files, Fix 1 endpoint URL
</Assessment>

## 3. Deletion Manifest

### 3.1 OLD Protocol Files (DELETE)

```
app/types/game.ts           # Obsolete: Player, World, Combat types
app/types/sse.ts            # Obsolete: SSEHandlers interface
app/services/sse.ts         # Obsolete: EventSource-based client
app/services/game.ts        # Obsolete: Game service layer
app/hooks/use-game-sse.ts   # Obsolete: SSE hook wrapper
app/hooks/useSSE.ts         # Obsolete: Generic SSE hook
app/mocks/game-events.ts    # Obsolete: Mock SSE events
app/mocks/index.ts          # Obsolete: Mock barrel export
```

**Rationale:** All functionality replaced by:
- `types/api.ts` (DungeonRequest, SSE event types)
- `services/dungeon-client.ts` (fetch + ReadableStream)
- `hooks/useDungeon.ts` (state management)

### 3.2 Type Comparison

```typescript
// OLD (DELETE)
interface Player {
  hp: number;
  gold: number;
  inventory: string[];  // Flat array
}

// NEW (KEEP)
interface PlayerStats {
  hp: number;
  mp: number;
  items: Item[];        // Structured array
  location: string;
}
```

**Key Changes:**
1. `Player` → `PlayerStats` (aligned with backend)
2. `inventory: string[]` → `items: Item[]` (typed objects)
3. `World` removed (replaced by `EnvInfo`)
4. `Combat` → `CombatInfo` (consistent naming)

## 4. Endpoint Fix

### 4.1 Current Issue

File: `app/services/dungeon-client.ts:51`

```typescript
// ❌ WRONG
const response = await fetch(`${this.baseUrl}/api/v1/engine`, {
```

**Problem:** Endpoint `/api/v1/engine` is generic. Backend expects `/api/v1/dungeon/turn` (Ref: nexus-api-reference).

### 4.2 Correction

```typescript
// ✅ CORRECT
const response = await fetch(`${this.baseUrl}/api/v1/dungeon/turn`, {
```

**Rationale:** Matches backend routing (`POST /api/v1/dungeon/turn`). See `llmdoc/guides/API/nexus-api-reference.md`.

## 5. Import Audit

### 5.1 Routes Cleanup

File: `app/routes/game/route.tsx:15`

```typescript
// ❌ OLD IMPORTS (DELETE)
import type { PlayerUIState, NarrativeMessage, CombatUIState } from '@/types/game';

// ✅ NEW PATTERN (KEEP AS-IS)
// Types defined inline in route (UI layer only)
// API types imported from '@/types/api'
```

**Decision:** Keep UI types (`PlayerUIState`, `NarrativeMessage`, `CombatUIState`) in `types/game.ts` IF they are not API-aligned. Otherwise, DELETE and define inline in component.

**Resolution:** `types/game.ts` contains UI-specific types. Mark as **KEEP** but audit for unused exports.

## 6. Execution Plan

<ExecutionPlan>

**Block 1: Pre-Flight Verification**
1. `grep -r "from '@/types/sse'" app/` → Verify no active imports
2. `grep -r "from '@/services/sse'" app/` → Verify SSEClient unused
3. `grep -r "from '@/services/game'" app/` → Verify game.ts unused
4. `grep -r "from '@/hooks/useSSE'" app/` → Verify hooks unused

**Block 2: Safe Deletion**
1. `rm app/types/sse.ts`
2. `rm app/services/sse.ts`
3. `rm app/services/game.ts`
4. `rm app/hooks/use-game-sse.ts`
5. `rm app/hooks/useSSE.ts`
6. `rm -rf app/mocks/`

**Block 3: Endpoint Fix**
1. Edit `app/services/dungeon-client.ts:51`
2. Replace `/api/v1/engine` → `/api/v1/dungeon/turn`

**Block 4: Import Cleanup**
1. Audit `app/types/game.ts` exports
2. If `Player`, `World`, `Combat`, `Enemy` are unused → DELETE types
3. Keep `PlayerUIState`, `NarrativeMessage`, `CombatUIState` (UI layer)

**Block 5: Type Safety Check**
1. Run `pnpm type-check` (or `tsc --noEmit`)
2. Verify no dangling imports
3. Verify route.tsx compiles without warnings

</ExecutionPlan>

## 7. Pseudocode: Import Resolution

```
FUNCTION cleanupGameTypes():
  READ exports FROM 'app/types/game.ts'

  FOR EACH export IN exports:
    IF used_in_routes OR used_in_components:
      KEEP export
    ELSE:
      DELETE export

  IF file is empty:
    DELETE 'app/types/game.ts'
```

## 8. Risk Mitigation

**Scenario:** `types/game.ts` still imported by unknown modules.

**Mitigation:**
1. Use `git grep "from '@/types/game'"` to find all usages
2. If found in non-route files → audit necessity
3. If UI-specific types needed → keep minimal set
4. If API-aligned types → migrate to `types/api.ts`

**Rollback:** All deletions are git-tracked. Can revert with `git checkout HEAD -- <file>`.

## 9. Validation Steps

```bash
# Step 1: Verify no TypeScript errors
pnpm type-check

# Step 2: Verify no unused imports
pnpm lint

# Step 3: Test dungeon flow
curl -X POST http://localhost:8000/api/v1/dungeon/turn \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "dungeon",
    "user_input": "查看环境",
    "session_id": "test-session",
    "game_state": {...},
    "chat_history": []
  }'

# Step 4: Verify SSE events received
# (Should see state_diff, stream, stream_end events)
```

## 10. Post-Migration Checklist

- [ ] All OLD protocol files deleted
- [ ] Endpoint changed to `/api/v1/dungeon/turn`
- [ ] No TypeScript errors
- [ ] No unused imports
- [ ] Game route renders without errors
- [ ] SSE events processed correctly
- [ ] Mock files removed (no longer needed)

---

**Next Actions:**
1. Worker executes Block 1-5
2. Critic verifies Type Safety Check
3. Commit with message: `refactor: eliminate old SSE protocol, fix dungeon endpoint`
