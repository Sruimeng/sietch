# 前端产品需求文档 (PRD) - Infinite Dungeon Client

| 属性 | 内容 |
| --- | --- |
| **版本** | **v4.0 (Final Production Ready)** |
| **最后更新** | 2025-01-21 |
| **核心架构** | **Local-First (IndexedDB)** + **SSE Streaming** |
| **视觉策略** | **预制资源 (90%)** + **AI 生成 (10%)** |
| **技术栈建议** | React/Vue3, Dexie.js, Framer Motion, EventSource |

---

## 1. 产品概述与技术哲学

本项目是一个 AI 驱动的沉浸式 TRPG 引擎。

* **核心理念**：前端是“唯一的真理来源 (Source of Truth)”。后端是纯粹的计算节点。
* **体验目标**：像玩游戏一样玩 AI，具备视觉反馈（背景切换）、数值反馈（血条震动）和长程记忆（自动归档）。

---

## 2. 系统架构 (System Architecture)

### 2.1 数据流向图

```mermaid
graph TD
    User[用户交互] --> UI[React 组件层]
    UI --> Store[状态管理 (Zustand/Pinia)]
    
    subgraph "Data Layer (Source of Truth)"
        Store <--> IDB[(IndexedDB / Dexie.js)]
        IDB <--> AssetMap[静态资源映射表]
    end

    subgraph "Network Layer"
        UI -->|1. Snapshot & Lock| API[API Client]
        API -->|2. POST State| Backend
        Backend -->|3. SSE Stream| API
    end

    API -->|Event: state_diff| Store
    API -->|Event: visual_update| UI
    API -->|Event: archive_trigger| IDB

```

---

## 3. 数据层规范 (IndexedDB Schema)

使用 `Dexie.js` 管理。这是前端最核心的部分。

### 3.1 数据库定义 (`AppDatabase`)

```typescript
class AppDatabase extends Dexie {
  sessions: Dexie.Table<Session, string>;
  chronicles: Dexie.Table<Chronicle, string>; // 归档的记忆
  settings: Dexie.Table<Settings, string>;    // 全局设置

  constructor() {
    super("DungeonDB");
    this.version(1).stores({
      sessions: "id, updated_at, status", // 索引字段
      chronicles: "id, session_id, timestamp",
      settings: "key"
    });
  }
}

```

### 3.2 核心模型定义

**Session (存档)**

```typescript
interface Session {
  id: string;              // UUID v4
  title: string;           // 自动生成的标题
  created_at: number;
  updated_at: number;
  
  // --- 状态机控制 ---
  status: 'idle' | 'processing' | 'error'; // UI 锁状态
  turn_count: number;      // 回合数计数器

  // --- 游戏状态 (发送给后端计算) ---
  game_state: {
    player: { 
      hp: number; 
      max_hp: number; 
      mp: number;
      gold: number;
      inventory: string[]; // ["Rusty Sword", "Potion"]
    };
    world: { 
      location_id: string; // 对应 AssetMap Key
      weather: string;
      time: 'day' | 'night';
    };
    combat: {
      in_combat: boolean;
      enemy_id?: string;
      enemy_hp?: number;
      enemy_max_hp?: number;
    } | null;
  };

  // --- 上下文 (Context) ---
  running_summary: string; // 之前章节的压缩摘要
  chat_history: Message[]; // 活跃对话 (最近 0-20 条)
}

```

**Chronicle (编年史/日志)**

```typescript
interface Chronicle {
  id: string;
  session_id: string;
  chapter_title: string;   // e.g. "Chapter 3: The Dark Cave"
  summary_text: string;    // 压缩后的剧情
  timestamp: number;
  tags: string[];          // ["Combat", "Loot"]
}

```

---

## 4. 界面与交互规范 (UI/UX)

界面分为三层结构：**背景层 (Visual)**、**HUD 层 (Status)**、**交互层 (Dialogue)**。

### 4.1 视觉引擎 (Visual Engine)

采用 **混合渲染策略**。前端维护一个静态资源映射表。

* **资源映射表 (`src/assets/map.ts`)**:
```typescript
export const ASSET_MAP = {
  // 森林系列
  "forest_day": "/images/bg/forest_day.webp",
  "forest_night": "/images/bg/forest_night.webp",
  // 地牢系列
  "dungeon_hall": "/images/bg/dungeon_hall.webp",
  // ... 预制约 50 张
  "default": "/images/bg/default_paper.webp"
};

```


* **渲染逻辑**:
1. 监听 SSE `visual_update` 事件。
2. **Mode A: Asset (预制)** -> 查表 `ASSET_MAP[id]` -> 存在则预加载并 Cross-fade 切换；不存在则使用 `default`。
3. **Mode B: GenAI (AI生成)** -> 直接使用 payload 中的 URL -> 预加载并切换。
4. **特效增强**: 根据 `game_state.world.time` 叠加 CSS 滤镜 (e.g., `brightness(0.6)` for night)。



### 4.2 HUD 与状态反馈

* **Player Bar (左侧)**:
* **HP/MP**: 必须有过渡动画 (Transition)。当 HP 减少时，血条先变红闪烁，然后缩短。
* **Inventory**: 网格布局。收到 `state_diff` 包含背包变化时，新物品图标应有“飞入”动效。


* **Main Stage (中央)**:
* **战斗卡片**: 当 `combat.in_combat` 为 true 时，中央显示全息怪物卡片。
* **伤害飘字**: 收到 `state_diff` 中怪物 HP 减少时，在卡片上方弹出 `-15` 动画。



### 4.3 输入与控制

* **状态锁 (The Request Lock)**:
* 当 `session.status === 'processing'` 时：
* Input 框：Disabled (显示 "Thinking...")。
* 发送按钮：变为 Loading Spinner。
* **禁止**用户发起新的 Turn。





---

## 5. 核心逻辑流程 (Core Logic Loop)

### 5.1 发起回合 (Turn Initiation)

1. **用户输入** -> 点击发送。
2. **生成 `turn_id**` (UUID, 用于后端幂等性校验)。
3. **乐观更新**：将用户消息立即追加到 UI 列表。
4. **快照与锁定**：
* 读取 IndexedDB 当前 Session。
* 设置 `status = 'processing'`。
* 构建 Payload (`game_state`, `chat_history`, `running_summary`).


5. **POST 请求**：发送至 `/api/v1/dungeon/turn`。

### 5.2 SSE 事件处理 (Event Handling)

建立 `EventSource` 连接，根据事件类型分发：

| 事件类型 | Payload 示例 | 前端 Action |
| --- | --- | --- |
| `state_diff` | `{ diff: [{"op":"replace", "path":"/player/hp", "value":90}] }` | 1. 应用 JSON Patch 到本地 state。<br>

<br>2. 更新 IndexedDB。<br>

<br>3. 触发 UI 动画。 |
| `narrative` | `{ chunk: "你挥剑..." }` | 1. 流式追加文本到当前 AI 消息气泡。<br>

<br>2. 自动滚动到底部。 |
| `visual_update` | `{ mode: "asset", id: "cave" }` | 1. 调用 Visual Engine 切换背景。 |
| `archive_trigger` | `{ summary: "...", prune: 15 }` | **(静默操作)**<br>

<br>1. 写入 `chronicles` 表。<br>

<br>2. 从 `chat_history` 头部移除 15 条消息。<br>

<br>3. 更新 `running_summary`。 |
| `done` | `{}` | 1. 将完整的 AI 回复存入 `chat_history`。<br>

<br>2. 设置 `status = 'idle'` (解锁 UI)。 |

---

## 6. 异常处理与边界情况 (Resilience)

### 6.1 网络中断 (Broken Pipe)

* **场景**：SSE 在接收到 `done` 之前断开。
* **策略**：
* 检查是否已收到 `state_diff`？
* **是**：视为回合有效。手动在 UI 追加 `[System: Connection lost, turn completed.]`，并解锁 UI (`status='idle'`)。
* **否**：视为回合失败。回滚 UI 上的用户消息，设置 `status='idle'`，提示用户重试。





### 6.2 多窗口冲突 (Race Condition)

* **机制**：使用 `BroadcastChannel` API。
* **逻辑**：
* 当 Tab A 更新 IndexedDB 时，发送 `MSG_DB_UPDATED`。
* Tab B 收到消息 -> 检查自己是否处于 `idle` 状态。
* 如果是：静默重新加载数据。
* 如果否（用户正在输入）：弹窗警告 "数据已在其他标签页更新，请刷新"。





### 6.3 数据灾备

* **导出功能**：设置面板提供 "Export Save (.json)" 按钮，dump 整个 Session 对象。
* **清理保护**：浏览器清除缓存会删掉 IndexedDB。UI 需显著提示用户“请定期导出存档”。

---

## 7. 开发任务清单 (Frontend Roadmap)

1. **Phase 1: 基础设施 (Day 1-2)**
* 初始化项目 (Vite + React + TS)。
* 配置 Dexie.js 数据库与 Schema。
* 实现 `GameClient` 类 (封装 Axios + EventSource)。


2. **Phase 2: 视觉与 UI (Day 3-4)**
* 收集 50 张免费商用 RPG 背景图，建立 `assets/map.ts`。
* 实现 `VisualStage` 组件 (Cross-fade 背景切换)。
* 实现 HUD 组件 (血条动画)。


3. **Phase 3: 逻辑联调 (Day 5-6)**
* 实现 SSE 监听器与 JSON Patch 逻辑。
* 实现 `archive_trigger` 的静默归档逻辑。
* 调试 `Lock/Unlock` 状态机。


4. **Phase 4: 磨合与优化 (Day 7)**
* 增加 CSS 滤镜与环境动效。
* 测试断网重连与多 Tab 场景。