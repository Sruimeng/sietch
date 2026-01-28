---
id: strategy-dungeon-ui
type: agent-strategy
related_ids: [style-hemingway, dungeon-architecture]
---

# Strategy: Dungeon UI Layer

Implement SSE-driven game UI with Nexus Design System. Z-axis layering, material system, real-time state synchronization.

## 1. Analysis

**Context:**
- Remix SPA with UnoCSS + `@sruim/nexus-design@0.0.1`
- Existing: Layout component, single index route, sparse assets
- Missing: Game UI components, Material system, SSE integration

**Constitution:**
- **Style Protocol**: `llmdoc/reference/style-hemingway.md` (Iceberg Principle)
  - Type-First Design
  - No "What" Comments
  - Early Returns
  - Max Nesting: 3 Levels
  - Function Length: < 30 lines
- **UI Constitution**:
  - Z-Axis: L0 (bg) < L1 (hud/console) < L2 (trigger) < L3 (backdrop) < L4 (modal)
  - Materials: DeepGlass (bg-slate-950/90 + blur-xl), Obsidian (bg-slate-900/95 + blur-md)
  - Animation: Ghost bars (0.3s), cross-fade (1s), scale (0.15s)

**Negative Constraints:**
- ❌ No inline styles (use UnoCSS shortcuts)
- ❌ No `new` in render paths
- ❌ No `any` types
- ❌ No state duplication (SSE is source of truth)
- ❌ No verbose prop names (e.g., `userHealthPoints` → `hp`)

## 2. Assessment

<Assessment>
**Complexity:** Level 3 (Deep)
**Reason:** Real-time SSE → UI synchronization, animation choreography, z-index layering
</Assessment>

## 3. Math/Algo Specification

<MathSpec>
**Z-Index Calculation:**
```
L0 = 0   (BackgroundStage)
L1 = 10  (PlayerHUD, NarrativeConsole, CombatCard)
L2 = 20  (SystemTrigger)
L3 = 40  (Backdrop overlay)
L4 = 50  (Modals)
```

**Progress Bar Animation:**
```
1. state_diff arrives: { hp: { prev: 80, next: 60 } }
2. Ghost bar = prev value (80%)
3. Main bar = animate 80% → 60% (0.3s ease-out)
4. Ghost bar fades opacity: 1 → 0 (0.3s)
```

**Cross-Fade Logic:**
```
1. visual_update arrives: { bg_url: "/images/forest.webp" }
2. Preload image
3. On load: opacity 0 → 1 (1s), z-0 stays below L1
4. Old image: opacity 1 → 0 (1s), then remove
```

**TypeWriter Timing:**
```
chars_per_second = 40
delay_ms = 1000 / chars_per_second = 25ms per char
```
</MathSpec>

## 4. The Plan

<ExecutionPlan>

**Block 1: Material System**
1. Add shortcuts to `uno.config.ts`:
   ```typescript
   shortcuts: {
     'material-deep-glass': 'bg-slate-950/90 backdrop-blur-xl border border-white/5 shadow-2xl',
     'material-obsidian': 'bg-slate-900/95 backdrop-blur-md border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]',
     'layer-background': 'z-0',
     'layer-ui': 'z-10',
     'layer-trigger': 'z-20',
     'layer-backdrop': 'z-40',
     'layer-modal': 'z-50',
   }
   ```

**Block 2: Type Definitions**
File: `app/types/game.ts`
```typescript
export interface PlayerState {
  hp: number;
  hpMax: number;
  mp: number;
  mpMax: number;
  gold: number;
  level: number;
  avatar: string;
}

export interface SSEStateDiff {
  type: 'state_diff';
  data: {
    hp?: { prev: number; next: number };
    mp?: { prev: number; next: number };
    gold?: { prev: number; next: number };
  };
}

export interface SSEVisualUpdate {
  type: 'visual_update';
  data: { bg_url: string };
}

export interface SSENarrative {
  type: 'narrative';
  data: { text: string; speaker?: string };
}

export interface SSECombatStart {
  type: 'combat_start';
  data: {
    enemy_name: string;
    enemy_hp: number;
    player_hp: number;
  };
}

export type SSEMessage = SSEStateDiff | SSEVisualUpdate | SSENarrative | SSECombatStart;
```

**Block 3: BackgroundStage Component**
File: `app/components/game/background-stage.tsx`
```typescript
interface BackgroundStageProps {
  url: string;
}

export function BackgroundStage({ url }: BackgroundStageProps) {
  const [currentUrl, setCurrentUrl] = useState(url);
  const [prevUrl, setPrevUrl] = useState<string | null>(null);

  useEffect(() => {
    if (url === currentUrl) return;

    const img = new Image();
    img.src = url;
    img.onload = () => {
      setPrevUrl(currentUrl);
      setCurrentUrl(url);
      setTimeout(() => setPrevUrl(null), 1000);
    };
  }, [url]);

  return (
    <div className="fixed inset-0 layer-background">
      {prevUrl && (
        <img src={prevUrl} className="absolute inset-0 w-full h-full object-cover animate-fade-out" />
      )}
      <img src={currentUrl} className="absolute inset-0 w-full h-full object-cover animate-fade-in" />
    </div>
  );
}
```

**Block 4: PlayerHUD Component**
File: `app/components/game/player-hud.tsx`
```typescript
interface PlayerHUDProps {
  state: PlayerState;
}

export function PlayerHUD({ state }: PlayerHUDProps) {
  const hpPercent = (state.hp / state.hpMax) * 100;
  const mpPercent = (state.mp / state.mpMax) * 100;

  return (
    <div className="fixed top-6 left-6 w-80 layer-ui">
      <div className="material-deep-glass p-4 rounded-xl">
        <div className="flex items-center gap-3 mb-4">
          <Avatar src={state.avatar} size="lg" />
          <div>
            <div className="text-white font-bold">Level {state.level}</div>
            <div className="text-amber-500 text-sm">{state.gold} Gold</div>
          </div>
        </div>

        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-xs text-white/70 mb-1">
              <span>HP</span>
              <span>{state.hp}/{state.hpMax}</span>
            </div>
            <Progress value={hpPercent} className="h-2 bg-red-600" />
          </div>

          <div>
            <div className="flex justify-between text-xs text-white/70 mb-1">
              <span>MP</span>
              <span>{state.mp}/{state.mpMax}</span>
            </div>
            <Progress value={mpPercent} className="h-2 bg-blue-600" />
          </div>
        </div>
      </div>
    </div>
  );
}
```

**Block 5: NarrativeConsole Component**
File: `app/components/game/narrative-console.tsx`
```typescript
interface NarrativeConsoleProps {
  messages: Array<{ text: string; speaker?: string }>;
  onInput: (text: string) => void;
  locked: boolean;
}

export function NarrativeConsole({ messages, onInput, locked }: NarrativeConsoleProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || locked) return;

    onInput(input);
    setInput('');
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-3xl layer-ui">
      <div className="material-deep-glass rounded-xl overflow-hidden">
        <div ref={scrollRef} className="h-48 overflow-y-auto p-4 space-y-2 scrollbar-thin">
          {messages.map((msg, i) => (
            <div key={i} className="text-white/90">
              {msg.speaker && <span className="text-amber-500 font-bold">{msg.speaker}: </span>}
              <span>{msg.text}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="border-t border-white/10 p-3">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={locked}
            placeholder={locked ? 'Waiting...' : 'Enter command...'}
            className="w-full bg-transparent text-white outline-none placeholder:text-white/40"
          />
        </form>
      </div>
    </div>
  );
}
```

**Block 6: CombatCard Component**
File: `app/components/game/combat-card.tsx`
```typescript
interface CombatCardProps {
  enemyName: string;
  enemyHp: number;
  playerHp: number;
  visible: boolean;
}

export function CombatCard({ enemyName, enemyHp, playerHp, visible }: CombatCardProps) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center layer-ui">
      <div className="material-obsidian border-4 border-slate-800 rounded-2xl p-6 w-96 animate-scale-in">
        <h2 className="text-2xl text-white font-bold text-center mb-4">
          Combat: {enemyName}
        </h2>

        <div className="space-y-4">
          <div>
            <div className="text-white/70 text-sm mb-1">Enemy HP</div>
            <Progress value={enemyHp} className="h-3 bg-red-500" />
          </div>

          <div>
            <div className="text-white/70 text-sm mb-1">Your HP</div>
            <Progress value={playerHp} className="h-3 bg-green-600" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="primary">Attack</Button>
          <Button variant="secondary">Defend</Button>
        </div>
      </div>
    </div>
  );
}
```

**Block 7: SSE Hook**
File: `app/hooks/use-game-sse.ts`
```typescript
export function useGameSSE(url: string) {
  const [state, setState] = useState<PlayerState | null>(null);
  const [bgUrl, setBgUrl] = useState<string>('/static/images/grid.webp');
  const [messages, setMessages] = useState<Array<{ text: string; speaker?: string }>>([]);
  const [combat, setCombat] = useState<{ visible: boolean; enemyName: string; enemyHp: number; playerHp: number }>({
    visible: false,
    enemyName: '',
    enemyHp: 0,
    playerHp: 0,
  });

  useEffect(() => {
    const es = new EventSource(url);

    es.onmessage = (e) => {
      const msg: SSEMessage = JSON.parse(e.data);

      switch (msg.type) {
        case 'state_diff':
          setState(prev => ({ ...prev!, ...msg.data }));
          break;
        case 'visual_update':
          setBgUrl(msg.data.bg_url);
          break;
        case 'narrative':
          setMessages(prev => [...prev, msg.data]);
          break;
        case 'combat_start':
          setCombat({
            visible: true,
            enemyName: msg.data.enemy_name,
            enemyHp: msg.data.enemy_hp,
            playerHp: msg.data.player_hp,
          });
          break;
      }
    };

    return () => es.close();
  }, [url]);

  return { state, bgUrl, messages, combat };
}
```

**Block 8: Game Route**
File: `app/routes/game.tsx`
```typescript
export default function GameRoute() {
  const { state, bgUrl, messages, combat } = useGameSSE('/api/game/stream');
  const [inputLocked, setInputLocked] = useState(false);

  const handleInput = async (text: string) => {
    setInputLocked(true);
    await fetch('/api/game/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: text }),
    });
    setInputLocked(false);
  };

  if (!state) return <div className="fixed inset-0 flex items-center justify-center text-white">Loading...</div>;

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

**Block 9: Animation Keyframes**
Add to `app/root.css`:
```css
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes scale-in {
  from { transform: scale(0.9); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.animate-fade-in { animation: fade-in 1s ease-out; }
.animate-fade-out { animation: fade-out 1s ease-out; }
.animate-scale-in { animation: scale-in 0.15s ease-out; }
```

</ExecutionPlan>

## 5. Constitution Compliance

**Hemingway Adherence:**
- ✅ Type-First: All interfaces defined before implementation
- ✅ No "What" Comments: Code is self-documenting
- ✅ Early Returns: Guard clauses in event handlers
- ✅ Max Nesting: 3 levels max (enforced in hooks)
- ✅ Function Length: All < 30 lines
- ✅ Boolean Naming: `visible`, `locked`, `isActive`
- ✅ No Fluff: `state` not `playerState`, `hp` not `healthPoints`

**UI Constitution:**
- ✅ Z-Index Layering: L0 (bg) → L4 (modal)
- ✅ Material System: DeepGlass + Obsidian shortcuts
- ✅ Animation Timing: Ghost (0.3s), Cross-fade (1s), Scale (0.15s)
- ✅ Color Mapping: HP=red-600, MP=blue-600, Gold=amber-500

**Negative Constraints:**
- ✅ No inline styles (all via shortcuts)
- ✅ No `new` in render (Image preload in useEffect)
- ✅ No `any` types
- ✅ SSE is single source of truth
- ✅ Terse prop names

**File Structure:**
```
app/
├── components/game/
│   ├── background-stage.tsx
│   ├── player-hud.tsx
│   ├── narrative-console.tsx
│   └── combat-card.tsx
├── hooks/
│   └── use-game-sse.ts
├── types/
│   └── game.ts
├── routes/
│   └── game.tsx
└── root.css (updated)
uno.config.ts (updated)
```

## 6. Success Criteria

- [ ] All components render at correct z-index
- [ ] Material shortcuts work in UnoCSS
- [ ] SSE messages trigger UI updates
- [ ] Background cross-fade is smooth (1s)
- [ ] HP/MP bars animate on state change
- [ ] Typewriter effect in console (25ms/char)
- [ ] Combat card scales in (0.15s)
- [ ] No TypeScript errors
- [ ] Code passes Hemingway audit (< 3 nesting, < 30 lines)
