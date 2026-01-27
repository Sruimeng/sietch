# Infinite Dungeon UI Design Specifications

**Version**: 1.0 (Final)
**Status**: Ready for Development
**Base System**: [Nexus Design System](https://www.google.com/search?q=docs/api-reference.md)
**Theme**: Dark Fantasy / Obsidian Matte / DeepGlass

---

## 1. 设计哲学 (Design Philosophy)

* **以太视窗 (Ethereal Viewport)**: UI 不是覆盖在画面上的贴纸，而是漂浮在深邃地下城环境中的“黑曜石切片”。
* **哑光质感 (Obsidian Matte)**: 拒绝廉价的高光和塑料感。所有表面应呈现磨砂质感，光泽仅来自于内发光 (Inner Glow) 和边缘蚀刻。
* **静默交互 (Silent Interaction)**: 核心交互区（HUD、控制台）保持低调，仅在关键事件（伤害、掉落）发生时提供强烈的视觉反馈。

---

## 2. 布局架构 (Layout System)

采用 **Z-Axis Layering** (Z轴分层) 策略，而非传统流式布局。

| 层级 (Layer) | Z-Index | 组件 (Components) | 描述 |
| --- | --- | --- | --- |
| **L0: World** | `z-0` | `BackgroundStage` | 承载 SSE `visual_update` 推送的背景图。需应用 `brightness-50` 压暗处理。 |
| **L1: Main UI** | `z-10` | `PlayerHUD`, `NarrativeConsole`, `CombatCard` | 核心游戏层。绝对定位布局。 |
| **L2: System** | `z-20` | `SystemTrigger` | 右上角系统菜单入口。 |
| **L3: Overlay** | `z-40` | `Backdrop` | 黑色半透明遮罩 (`bg-black/60`)，用于模态聚焦。 |
| **L4: Modals** | `z-50` | `InventoryDrawer`, `SystemMenu` | 最高层级交互，覆盖主界面。 |

---

## 3. 视觉样式令牌 (Visual Tokens)

基于 Tailwind CSS 与 Nexus Design 扩展。

### 3.1 核心材质 (Materials)

* **DeepGlass (深空玻璃)**: 用于控制台、系统菜单。
```css
.material-deep-glass {
  @apply bg-slate-950/90 backdrop-blur-xl border border-white/5 shadow-2xl;
}

```


* **ObsidianPlate (黑曜石板)**: 用于 HUD、卡片底座。
```css
.material-obsidian {
  @apply bg-slate-900/95 backdrop-blur-md border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)];
}

```



### 3.2 颜色语义 (Semantic Colors)

* **Health (HP)**: `#DC2626` (Red 600) + Inner Glow
* **Mana (MP)**: `#2563EB` (Blue 600) + Inner Glow
* **Gold/Loot**: `#F59E0B` (Amber 500) - **Matte Gold (哑光金)**
* **Damage Text**: `#EF4444` (Red 500) + White Stroke

### 3.3 字体排印 (Typography)

* **Narrative (叙事)**: `font-serif` (e.g., Merriweather, Noto Serif). *用于 DM 描述。*
* **UI (界面)**: `font-sans` (e.g., Inter, Nexus Default). *用于按钮、标签。*
* **Combat (数值)**: `font-mono` (e.g., JetBrains Mono, Press Start 2P). *用于伤害飘字、属性面板。*

---

## 4. 核心组件规范 (Component Specs)

### 4.1 玩家状态栏 (Player HUD)

* **位置**: `absolute top-6 left-6`
* **尺寸**: 宽 `320px`, 高 `auto`
* **结构**:
* Avatar: 圆形，带 `border-2 border-slate-700`。
* Bars: 必须使用“内凹槽”样式。
* 槽背景: `bg-slate-950 shadow-inner`
* 进度条: `bg-red-600 shadow-[inset_0_0_8px_rgba(0,0,0,0.5)]` (内发光)




* **动效**: 血条扣减时，保留白色 Ghost Bar 延迟 200ms 收缩。

### 4.2 叙事控制台 (Narrative Console)

* **位置**: `absolute bottom-6 left-1/2 -translate-x-1/2`
* **尺寸**: `w-full max-w-3xl`
* **材质**: `DeepGlass` (极低透明度，保证阅读)。
* **状态**:
* **Idle**: 输入框正常，透明度 100%。
* **Locked (Processing)**: 输入框 Disabled，显示打字机动画 "The dungeon is shifting..."，发送按钮变为 `Spinner`。



### 4.3 战斗卡片 (Combat Card)

* **位置**: `absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`
* **触发条件**: `game_state.combat.in_combat === true`
* **样式**:
* 边框: 粗糙的黑铁质感 (`border-4 border-slate-800`).
* 阴影: 底部弥散阴影 (`shadow-2xl shadow-black`).
* **伤害飘字**: 位于卡片上方，`animate-bounce`，像素字体。



### 4.4 物品栏 (Inventory Drawer)

* **位置**: 右侧滑出 (`Drawer.Content`).
* **样式**: 网格布局 (Grid 4xN)。
* **Item**:
* 普通: 深灰方块 (`bg-white/5`).
* **新物品**: 暗金色呼吸边框 (`border border-amber-500/50 animate-pulse`).


* **交互**: 必须包含右上角关闭按钮 `[x]`，且点击遮罩层可关闭。

### 4.5 系统菜单 (System Menu)

* **入口**: 右上角齿轮图标 (`absolute top-6 right-6`).
* **类型**: 模态弹窗 (`Dialog`).
* **功能列表**:
1. **New Adventure**: 重置 Session。
2. **Chronicles**: 查看历史归档 (Drawer)。
3. **Language**: 切换 `zh-CN` / `en-US`。
4. **Volume**: 全局静音开关。



---

## 5. 交互与动效 (Interaction & Motion)

### 5.1 SSE 事件响应表

| 事件 (Event) | UI 响应 (Action) | 视觉反馈 (Visual Feedback) |
| --- | --- | --- |
| `state_diff` | 更新 HP/MP/Gold | 数值滚动变化，血条平滑过渡，背包格闪烁。 |
| `visual_update` | 切换背景层 | **Cross-fade**: 旧图 opacity 1->0，新图 0->1 (1s)。 |
| `narrative` | 追加文本流 | 自动滚动到底部，打字机效果。 |
| `combat_start` | 显示战斗卡片 | 卡片从 scale 0.9 -> 1.0 弹入，背景轻微变红。 |
| `damage` | 飘字 | 红色像素数字向上浮动并消失 (`fade-out-up`)。 |

---

## 6. 开发资产清单 (Assets Checklist)

### 6.1 图标 (UnoCSS / Icons)

使用 `i-nexus:` 或 `lucide-react`。

* Menu: `i-nexus:menu` (or `settings`)
* Close: `i-nexus:close`
* Inventory: `i-nexus:backpack`
* Sword: `i-nexus:sword`
* Scroll: `i-nexus:scroll-text` (用于历史记录)

### 6.2 预设图片 (Placeholders)

* `bg-default.webp`: 默认深色纹理背景。
* `card-back.webp`: 怪物图片加载失败时的占位符。