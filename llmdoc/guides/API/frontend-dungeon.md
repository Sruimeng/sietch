---
id: frontend-dungeon
type: guide
version: "1.0.0"
related_ids: [frontend-integration, api-endpoints, prd-chronos]
---

# 前端接入指南：Dungeon Engine (无限跑团)

## 场景

文字 RPG 游戏引擎。前端维护游戏状态，后端通过 Keeper (规则引擎) 计算行动结果，Narrator (叙事者) 生成沉浸式描述。

## 核心架构

```
Frontend (State Owner)              Backend (Stateless)
┌─────────────────────┐            ┌──────────────────────────┐
│  GameState          │───POST───▶│  Keeper (Rules)          │
│  - player stats     │            │  ↓                       │
│  - environment      │◀──SSE─────│  Narrator (Storytelling) │
│  - combat info      │            │  ↓                       │
│  - chat history     │            │  Chronos (Compression)   │
└─────────────────────┘            └──────────────────────────┘
```

**重要**：游戏状态由前端维护，后端仅返回 `StateDiff` 增量。

## API 端点

```
POST /api/v1/dungeon/turn
```

## 请求格式

```typescript
interface TurnRequest {
  user_input: string;           // 玩家行动描述
  session_id: string;           // 会话 ID (用于 RAG 记忆)
  game_state: GameState;        // 当前游戏状态快照
  chat_history: ChatMessage[];  // 对话历史 (用于上下文)
  previous_summary?: string;    // Chronos 压缩的历史摘要
}

interface GameState {
  player: PlayerStats;
  environment: EnvInfo;
  combat: CombatInfo | null;
}

interface PlayerStats {
  hp: number;
  max_hp: number;
  mp: number;
  max_mp: number;
  items: Item[];
  location: string;
}

interface Item {
  name: string;
  count: number;
}

interface EnvInfo {
  description: string;
  npcs: string[];
  exits: string[];
}

interface CombatInfo {
  enemy_hp: number;
  turn_order: string[];
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
```

## 响应协议 (SSE 事件流)

### 事件类型

#### 1. 状态增量 (`event: state_diff`)
Keeper 计算完成后立即发送。前端应 **同步更新** GameState。

```json
event: state_diff
data: {
  "hp_delta": -5,
  "mp_delta": -3,
  "item_add": ["生锈的钥匙"],
  "item_remove": ["火把"],
  "location_change": "黑暗森林",
  "combat_update": { "enemy_hp": 38, "turn_order": ["player", "goblin"] },
  "next_options": ["继续攻击", "使用治疗药水", "防御", "逃跑", "查看环境"]
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `hp_delta` | `number \| null` | HP 变化量 (负数=受伤) |
| `mp_delta` | `number \| null` | MP 变化量 |
| `item_add` | `string[]` | 获得的物品 |
| `item_remove` | `string[]` | 消耗/失去的物品 |
| `location_change` | `string \| null` | 新位置 (null=未移动) |
| `combat_update` | `CombatInfo \| null` | 战斗状态更新 |
| `next_options` | `string[]` | **动态选项** (3-6 个上下文相关行动) |

#### 2. 叙事流 (`event: stream`)
Narrator 生成的沉浸式描述，实时流式输出。

```json
event: stream
data: {
  "agent": "narrator",
  "delta": "你的剑刃划过空气，"
}
```

#### 3. 叙事完成 (`event: stream_end`)

```json
event: stream_end
data: { "agent": "narrator" }
```

#### 4. 历史压缩 (`event: archive`)
当 `chat_history` 超过 20 条时，Chronos 异步压缩旧历史。

```json
event: archive
data: {
  "summary": "勇者在黑暗洞穴中击败了哥布林守卫，获得了一把生锈的钥匙...",
  "title": "洞穴初探",
  "prune_start": 0,
  "prune_end": 15
}
```

前端处理逻辑：
```typescript
// 收到 archive 事件后
chatHistory = [
  ...chatHistory.slice(0, data.prune_start),
  { role: "system", content: `[摘要] ${data.summary}` },
  ...chatHistory.slice(data.prune_end)
];
previousSummary = data.summary;
```

#### 5. 错误事件 (`event: error`)

```json
event: error
data: { "agent": "keeper", "error": "Invalid action" }
```

## 前端代码示例

```typescript
import { fetchEventSource } from '@microsoft/fetch-event-source';

interface DungeonState {
  gameState: GameState;
  chatHistory: ChatMessage[];
  previousSummary: string | null;
  narrativeBuffer: string;
  nextOptions: string[];
  isStreaming: boolean;
}

const [state, setState] = useState<DungeonState>({
  gameState: createInitialGameState(),
  chatHistory: [],
  previousSummary: null,
  narrativeBuffer: '',
  nextOptions: [],
  isStreaming: false,
});

async function submitAction(userInput: string) {
  setState(prev => ({ ...prev, isStreaming: true, narrativeBuffer: '' }));

  // 添加用户消息到历史
  const updatedHistory = [
    ...state.chatHistory,
    { role: 'user', content: userInput }
  ];

  await fetchEventSource('/api/v1/dungeon/turn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_input: userInput,
      session_id: sessionId,
      game_state: state.gameState,
      chat_history: updatedHistory,
      previous_summary: state.previousSummary,
    }),

    onmessage(msg) {
      const data = JSON.parse(msg.data);

      switch (msg.event) {
        case 'state_diff':
          // 1. 立即应用状态变更
          setState(prev => ({
            ...prev,
            gameState: applyStateDiff(prev.gameState, data),
            nextOptions: data.next_options || [],
          }));
          break;

        case 'stream':
          // 2. 追加叙事文本
          setState(prev => ({
            ...prev,
            narrativeBuffer: prev.narrativeBuffer + data.delta,
          }));
          break;

        case 'stream_end':
          // 3. 叙事完成，添加到历史
          setState(prev => ({
            ...prev,
            isStreaming: false,
            chatHistory: [
              ...updatedHistory,
              { role: 'assistant', content: prev.narrativeBuffer }
            ],
          }));
          break;

        case 'archive':
          // 4. 处理历史压缩
          setState(prev => ({
            ...prev,
            chatHistory: compressHistory(prev.chatHistory, data),
            previousSummary: data.summary,
          }));
          break;

        case 'error':
          console.error(`${data.agent} error:`, data.error);
          setState(prev => ({ ...prev, isStreaming: false }));
          break;
      }
    },
  });
}

// === 辅助函数 ===

function applyStateDiff(state: GameState, diff: StateDiff): GameState {
  return {
    player: {
      ...state.player,
      hp: state.player.hp + (diff.hp_delta ?? 0),
      mp: state.player.mp + (diff.mp_delta ?? 0),
      items: updateItems(state.player.items, diff.item_add, diff.item_remove),
      location: diff.location_change ?? state.player.location,
    },
    environment: state.environment, // 由后续事件更新
    combat: diff.combat_update ?? state.combat,
  };
}

function updateItems(items: Item[], add: string[], remove: string[]): Item[] {
  let result = [...items];

  // 移除物品
  remove.forEach(name => {
    const idx = result.findIndex(i => i.name === name);
    if (idx !== -1) {
      result[idx].count--;
      if (result[idx].count <= 0) result.splice(idx, 1);
    }
  });

  // 添加物品
  add.forEach(name => {
    const existing = result.find(i => i.name === name);
    if (existing) existing.count++;
    else result.push({ name, count: 1 });
  });

  return result;
}

function compressHistory(history: ChatMessage[], archive: ArchiveEvent): ChatMessage[] {
  return [
    ...history.slice(0, archive.prune_start),
    { role: 'system', content: `[历史摘要] ${archive.summary}` },
    ...history.slice(archive.prune_end),
  ];
}
```

## 动态选项 UI

`next_options` 返回 3-6 个上下文相关的行动选项。推荐实现：

```tsx
// 快捷选项按钮
<div className="action-buttons">
  {state.nextOptions.map((option, i) => (
    <button
      key={i}
      onClick={() => submitAction(option)}
      disabled={state.isStreaming}
    >
      {option}
    </button>
  ))}
</div>

// 自由输入框 (始终可用)
<input
  type="text"
  placeholder="或输入自定义行动..."
  onKeyDown={(e) => e.key === 'Enter' && submitAction(e.target.value)}
/>
```

## 初始化游戏

```typescript
function createInitialGameState(): GameState {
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
```

## 最佳实践

1. **状态同步**: 收到 `state_diff` 后 **立即** 更新 UI，不要等叙事完成
2. **选项优先**: 优先展示 `next_options` 按钮，降低玩家输入成本
3. **流式体验**: 叙事文本逐字显示，配合打字机动画效果
4. **压缩提示**: 收到 `archive` 事件时，可短暂显示 "记忆整理中..."
5. **错误恢复**: Keeper 错误时保持当前状态不变，提示玩家重试
