# CONCEPT — Next.js RPG Game

## Tổng quan

Game nhập vai turn-based chạy trên trình duyệt, xây dựng bằng Next.js. Người chơi tạo nhân vật, chiến đấu với quái vật, mua trang bị, nhặt loot và tăng cấp qua nhiều vòng lặp sự kiện.

---

## Game Flow

```
[Home Page]
  ├─ Continue Game  → Load from localStorage → [Select Event]
  └─ New Game       → Xóa save               → [Create Character]
                                                     ↓
                                              [Select Event]  ← đọc RunConfig.stages[currentStage]
                                            ┌──────┼──────┐
                                       [Battle]  [Shop]  [Forge]
                                            └──────┼──────┘
                                            currentStage + 1
                                              [Select Event]  ← vòng lặp theo timeline cố định
                                                     ↓
                                         (hết stage / thua trận)
                                                     ↓
                                              [Game Over]
```

Run hiện tại (`data/run-config.ts — RunConfig`) là 1 timeline **cố định 10 stage**: battle, battle, shop, battle, battle, forge, battle, battle, shop, battle(boss). Không còn random 2 lựa chọn Shop/Battle như bản thiết kế cũ — mỗi stage có `type` xác định trước (`battle` | `shop` | `forge`), stage battle cuối cùng có `isBoss: true`.

---

## Các màn hình

### Home Page (`app/page.tsx`)
- Kiểm tra localStorage key `rpg_game`
- Nếu có save: nút **Continue** → `/select-event`
- Nếu không có: nút **New Game** → `/create-character`

### Create Character (`create-character/page.tsx`)
- Bước 1: Chọn 1 trong 4 class
- Bước 2: Phân bổ bonus stat points
- Bước 3: Xem Skill Tree của class, chọn tên nhân vật
- Khởi tạo player: Level 1, HP 100, MP 100, Gold 0, EXP 0
- Lưu vào Zustand store → `/select-event`

### Select Event (`select-event/page.tsx`)
- Đọc `currentStage` từ `store/timeline-store.ts`, lấy `stageData = RunConfig.stages[currentStage]`
- Render section tương ứng `stageData.type`:
  - **`battle`** → `EnemyPickingSection` (`_components/battle/`)
  - **`shop`** → `ShopSection` (`_components/shop/`)
  - **`forge`** → `ForgeSection` (`_components/forge/`)
- Hết stage (qua khỏi stage cuối) → hiển thị màn "End of demo" với link về Home (chưa có màn chọn run mới)
- `RunTimeline` (`components/layouts/run-timeline/`) hiển thị thanh tiến trình toàn bộ 10 stage, ẩn ở các trang `create-character`, `high-score`, `battle`, `game-over`

#### Battle stage — `EnemyPickingSection`
- Nếu `stageData.isBoss`: hiển thị đúng 1 boss card (`getRandomBoss`)
- Ngược lại: hiển thị 3 enemy card ngẫu nhiên khớp level (`getRandomEnemies`)
- Chọn enemy → `selectEnemy(key)` → `/battle`

#### Shop stage — `ShopSection`
- Random 1 shop theo `stageData.shopId`, hiển thị 3 item ngẫu nhiên
- Thêm/bớt cart, giới hạn inventory 6 slot
- "Continue": kiểm tra đủ gold (chặn nếu cart vượt gold), áp dụng mua (items + bonus stats + skill unlock nếu có) → tăng `currentStage` → `/select-event`

#### Forge stage — `ForgeSection`
- `ItemsSelection`: chọn 2 item cùng `key` + cùng `itemLevel` để forge (xem **Forge System**)
- `ForgeResult`: hiển thị so sánh stat trước/sau
- "Done" → tăng `currentStage` → `/select-event`

### Battle (`battle/page.tsx`)
- Xem mục **Battle System** (generate-replay)
- Thắng → popup nhặt item (`DropItemDialog`, rarity theo `enemy.dropRarity`), tính thưởng, kiểm tra level up, tăng `currentStage` → `/select-event`
- Thua → `/game-over`

### Game Over (`game-over/page.tsx`)
- Hiển thị `Score` hiện tại
- Nút **Restart**: xóa `localStorage["rpg_game"]`, reset player + score → `/`
- Chưa có bảng thống kê chi tiết (thời gian chơi, số enemy đã hạ, v.v.)

> **Đã gộp**: `shop/page.tsx` và `loot/page.tsx` (2 trang độc lập cũ) không còn tồn tại. Logic shop chuyển vào `select-event/_components/shop/`; logic loot/drop-item chuyển thẳng vào `battle/page.tsx` (kích hoạt khi thắng trận, dùng `getRandomItemByRarity`).

---

## Character Classes

Có 4 class, mỗi class có base stats và skill tree riêng.

| Class | HP | MP | ATK | DEF | INT | SPD | Đặc điểm |
|---|---|---|---|---|---|---|---|
| Knight | 50 | 100 | 5 | 8 | 0 | 3 | Tank, DEF cao |
| Warrior | 50 | 100 | 8 | 5 | 0 | 3 | DPS cận chiến |
| Assassin | 30 | 100 | 8 | 3 | 0 | 5 | Glass cannon, SPD cao |
| Mage | 30 | 100 | 3 | 5 | 5 | 3 | Magical DPS |

### Skill Trees

#### Knight
| Skill | Type | Target | Effect | MP Cost (L1/2/3) | Amplify |
|---|---|---|---|---|---|
| Holy Strike | Physical | Enemy | Dmg [-10/-15/-18] | 10/15/25 | 0.1/0.2/0.35 |
| Thick Skin | Buff | Self | Defense Up 3/5/8 (3 turns) | 5/10/10 | — |
| Iron Skin *(req: Thick Skin)* | Magical | Self | Defense Up 5/10/15 (3 turns) | 10/15/25 | 0.1/0.3/0.5 |
| Holy Water | Magical | Self | Defense Up + Attack Up 3/5/8 (1 turn) | 20/23/30 | 0.2/0.3/0.4 |
| Divine Sword *(req: Holy Strike)* | Physical | Enemy | Dmg [-13/-15/-20] | 15/20/30 | 0.1/0.3/0.5 |

#### Warrior
| Skill | Type | Target | Effect | MP Cost (L1/2/3) | Amplify |
|---|---|---|---|---|---|
| Battle Roar | Buff | Self | Attack Up 3/5/7 (3 turns) | 7/7/10 | — |
| Rage *(req: Battle Roar)* | Buff | Self | Attack Up 5/6/10 + Haste 3/4/5 (3 turns) | 10/15/20 | — |
| Second Wind | Magical | Self | Regeneration 6/7/8 (3 turns) | 10/15/17 | 0.1/0.2/0.3 |
| Battle Chop | Physical | Enemy | Dmg [-10/-12/-17] | 10/15/23 | 0.2/0.3/0.5 |
| Spin to Win | Physical | Enemy | Dmg [-7/-10/-15] | 7/10/15 | 0.1/0.15/0.2 |

#### Assassin
| Skill | Type | Target | Effect | MP Cost (L1/2/3) | Amplify |
|---|---|---|---|---|---|
| Backstab | Physical | Enemy | Dmg [-15/-16/-17] | 15/15/15 | 0.3/0.35/0.4 |
| Double Backstab *(req: Backstab)* | Physical | Enemy | Dmg [-18/-19/-20] | 20/23/25 | 0.3/0.4/0.45 |
| Cut Throat *(req: Double Backstab)* | Physical | Enemy | Dmg [-20/-25/-28] | 40/45/50 | 0.4/0.45/0.6 |
| Ambush & Assassinate | Physical | Enemy | Dmg [-25/-27/-30] | 25/28/30 | 0.07/0.1/0.15 |
| Poison Dagger | Physical | Enemy | Poison 3/5/7 (3 turns) | 10/15/20 | 0.1/0.15/0.2 |

#### Mage
| Skill | Type | Target | Effect | MP Cost (L1/2/3) | Amplify |
|---|---|---|---|---|---|
| Fireball | Magical | Enemy | Dmg [-15/-16/-18] | 10/12/15 | 0.3/0.35/0.5 |
| Ice Shard | Magical | Enemy | Dmg [-9/-10/-13] | 5/6/7 | 0.3/0.5/0.5 |
| Divine Light | Magical | Self | Regeneration 10/12/15 (3 turns) | 15/20/25 | 0.1/0.15/0.3 |
| Fire Breath *(req: Fireball)* | Magical | Enemy | Dmg [-15/-18/-20] | 10/12/15 | 0.3/0.35/0.5 |
| Fire Storm *(req: Fire Breath)* | Magical | Enemy | Dmg [-18/-20/-25] + Burn 3/4/5 (1/2/3 turns) | 30/40/50 | 0.3/0.5/0.6 |

> Skill từ book item (Fire Book → Fireball, Ice Book → Ice Shard) có thể học bởi tất cả class.

---

## Battle System

### Generate-Replay (không còn live turn-based)
Battle giờ được **mô phỏng toàn bộ ngay khi vào màn hình** (`hooks/use-simulate-battle.ts — simulateBattle`), rồi **phát lại** dưới dạng animation, thay vì xử lý turn-based tương tác trực tiếp:
- `simulateBattle(player, enemy)` chạy vòng lặp tối đa `MAX_TURNS = 200`, tạo ra `BattleTimeline = { events: BattleEvent[], result }`
- Mỗi `BattleEvent` là 1 snapshot đầy đủ (player, enemy, combatLog, actions) sau 1 hành động
- `battle/page.tsx` lưu toàn bộ timeline này, rồi dùng 1 effect để phát lại từng event một (set state theo snapshot, chờ `ACTION_DELAY`/`ROUND_DELAY`, tăng cursor) — người chơi xem lại kết quả đã định sẵn, không còn bấm nút hành động theo lượt
- Khi phát hết event: hiện nút "Next" cùng kết quả thắng/thua

### Turn Order
- So sánh `player.stats.spd` vs `enemy.stats.spd` **ở turn đầu tiên**
- SPD cao hơn → đi trước; bằng nhau → Player đi trước
- Từ turn thứ 2 trở đi: đơn giản luân phiên Player/Enemy (không re-check SPD mỗi turn)

### Cấu trúc 1 Turn

Player và Enemy chạy cùng một thứ tự:
1. **Hiệu ứng đầu lượt** của bên đang đi: hồi HP/MP trước, DoT sau (gộp 1 event `buff-tick`). Có thể chết trước khi hành động
2. **Normal Attack** (miễn phí, không tốn MP)
3. **Lần lượt dùng các skill** đủ điều kiện trigger và đủ MP
4. Trừ 1 duration buff/debuff của bên vừa đi (buff tự cast trong lượt này chưa bị trừ)
5. Kiểm tra Win Condition sau hiệu ứng đầu lượt và sau mỗi action

### Tính Damage

**Normal Attack:**
```
damage = max(0, ATK - DEF)
ATK = max(0, ATK_attacker + bonus_ATK + buff_ATK - debuff_ATK)
DEF = max(0, DEF_target + bonus_DEF + buff_DEF - debuff_DEF)
```

**Skill — Enemy target:**
```
# Physical skill
raw = |effect.value| + (ATK + bonus_ATK + buff_ATK) × amplified

# Magical skill
raw = |effect.value| + (INT + bonus_INT + buff_INT) × amplified

damage = max(0, raw - DEF)
```

### Buff / Debuff
Định nghĩa ở `constants/buffs.constants.ts` (`BUFFS`), logic ở `hooks/use-buff.ts`. Skill chỉ khai `key`, `value`, `duration` trong `buffs`. Luật chi tiết: `.doc/BUFF_SPEC.md`.

- Buff: Regeneration, Mana Regen, Attack Up, Defense Up, Intellect Up, Haste (SPD chỉ hiển thị).
- Debuff: Poison, Burn, Bleed (mất HP mỗi lượt, bỏ qua DEF), Attack Down, Armor Break, Intellect Down.
- Buff luôn lên người cast, debuff luôn lên đối thủ. Giá trị chốt lúc cast: `base + ATK/INT × amplified` (không có `amplified` thì giữ base).
- Duration tính theo lượt của người mang. Cùng skill cast lại thì ghi đè, khác skill thì cộng dồn.
- Skill chỉ có buff/debuff không cast lại khi hiệu ứng của nó còn.

### Hiệu ứng trong trận
Sprite và số bay chạy trên chân dung của bên chịu tác động (`ActionType.target`): `FighterPortrait` + `ActionEffect`, ánh xạ ở `hooks/use-action-effect.ts`. Chi tiết: `.doc/EFFECTS_SPEC.md`.

### Fatigue
Đảm bảo mọi trận kết thúc vì có bên về 0 HP. Config ở `constants/battle.constants.ts`, logic ở `hooks/use-fatigue.ts`.

| | Easy (mặc định) | Hard (chưa có chọn độ khó) |
|---|---|---|
| Round đầu tiên có fatigue (quái thường / boss) | 11 / 16 | 9 / 13 |
| % HP đầu trận mất theo stack | 2, 4, 6... | 3, 6, 9... |

- Chạy ở cuối round (cả hai bên đã hành động), hai bên mất HP cùng lúc.
- Damage tính theo **HP đầu trận** của mỗi bên, bỏ qua DEF, buff và item; không kích hoạt `on_hit`.
- Cả hai cùng về 0: bên giữ tỉ lệ HP đầu trận cao hơn (không tính phần mất do fatigue) sống với 1 HP và thắng; bằng nhau thì player thua.
- Chạm `MAX_TURNS` (200) là lỗi, tính là thua.
- UI: badge dưới số Round (`FatigueBadge`), đổi màu và hiện toast cảnh báo khi còn 2 round.

### Win Condition
| Trạng thái | Điều kiện |
|---|---|
| WIN | Enemy HP = 0 |
| LOSE | Player HP = 0 |
| CONTINUE | Cả hai còn sống (chỉ trong lúc trận đang diễn ra) |

### Battle Rewards (khi thắng)
- `player.exp += enemy.xp`
- `player.gold += enemy.gold`
- `score += enemy.score`
- Kiểm tra Level Up
- HP/MP còn lại được giữ nguyên sang trận tiếp theo (không tự hồi, kể cả khi lên level)

---

## Progression System

### Experience Curve
```
XP cần để từ level N lên N+1 = 50 × 2^N
```
| Level | XP cần từ level trước | Tích lũy |
|---|---|---|
| 1 | — | 0 |
| 2 | 100 | 100 |
| 3 | 200 | 300 |
| 4 | 400 | 700 |
| 5 | 800 | 1500 |
| 6 | 1600 | 3100 |

### Level Up
- XP carry-over (phần dư được giữ lại)
- +1 Skill Point cho mỗi cấp tăng (lên nhiều cấp một lúc thì nhận đủ)
- Skill Point dùng để nâng cấp skill (level 1 → 2 → 3)

### Skill Level Up
- Mỗi skill có 3 levels
- Level 0 = khóa (chưa unlock)
- Unlock bằng cách mua item tương ứng (book, weapon có skill)
- Nâng cấp bằng Skill Points
- Level cao hơn = damage/buff mạnh hơn, MP cost cao hơn

---

## Item & Inventory System

### Inventory
- Max **6 items** cùng lúc
- Consumable items (HP Potion) có `maxQty > 1`
- Equipment items có `maxQty = 1`

### Vứt item
- Chỉ vứt đúng bản được chọn (`instanceId`). Không vứt được trong màn battle.
- Skill nhận từ item mất theo khi không còn item nào cấp nó; skill point đã nâng được hoàn lại.
- Thứ tự lượt tính cả SPD từ item.

### Duplicate Item Logic

**Loot** (`use-game.ts — takeItem`):
- Mỗi lần nhặt item → push 1 instance mới vào inventory (không stack)
- Mỗi item trong inventory có `instanceId` riêng (dùng cho forge)
- Inventory full (>= 6) → chặn, báo lỗi

**Shop** (`select-event/_components/shop/ShopSection.tsx — handleCloseShop`):
- Cart giới hạn theo inventory 6 slot khi thêm item
- Khi checkout: kiểm tra tổng giá cart vượt `player.gold` → chặn, báo lỗi toast (fix mới, trước đây không kiểm tra)

### Item Types
| Type | Tác dụng |
|---|---|
| sword / weapon | ATK bonus |
| shield | DEF bonus |
| armor | DEF bonus |
| boots | DEF + SPD bonus |
| book | Unlock skill |
| hp_potion | Consumable, hồi HP |

### Rarity System

| Rarity | Border Color (`RARITY_DATA`) |
|---|---|
| common | `border-gray-300` |
| uncommon | `border-green-500` |
| rare | `border-blue-500` |
| epic | `border-violet-500` |
| legendary | `border-orange-500` |

- **UI**: border màu theo rarity đã áp dụng ở mọi nơi hiển thị icon item — shop, inventory, forge (2 slot + danh sách chọn), drop-item dialog, forge result — thông qua component dùng chung `components/shared/ItemImageBlock.tsx` (shop, drop dialog) hoặc trực tiếp `RARITY_DATA[item.rarity]?.borderColor` (inventory, forge, vì layout khác kích thước chuẩn)
- **Drop Weight** (`hooks/use-shop.ts — rollDropRarity`): `dropRarity` trên enemy là **rarity trần** (mức cao nhất có thể rơi, không phải rarity cố định). Roll theo trọng số: mỗi bậc thấp hơn trần có xác suất gấp `RARITY_DROP_FALLOFF = 3` lần bậc kế trên (hằng số trong `constants/items.constants.ts`), rarity trần luôn là kết quả hiếm nhất có thể
  - Ví dụ `dropRarity: epic` → tỉ lệ thực tế ≈ common 67%, uncommon 22.5%, rare 7.5%, epic 2.5%
  - `dropRarity: common` → luôn ra common (100%, không có bậc thấp hơn để roll)
- `rarity` **không thay đổi** sau forge — chỉ phản ánh nguồn gốc/độ hiếm của item (forge chỉ tăng `itemLevel`)
- `lvlRequired` — field đã có, **chưa có enforcement** (chưa kiểm tra khi equip/nhặt)

### Forge System

- Forge 2 instance cùng key + cùng `itemLevel` → 1 item `itemLevel + 1`
- `itemLevel` tối đa là **5**, mọi item bắt đầu từ `itemLevel: 1`
- `rarity` **không thay đổi** khi forge (Rusty Sword forge lv5 vẫn là common)
- **Công thức stat:**
  ```
  newStat = round(baseStat × (1 + 0.25 × newItemLevel)) + newItemLevel
  ```
  `baseStat` lấy từ data gốc trong `items.ts` (không dùng stat hiện tại của item)
- Item có stat = 0 (sách kỹ năng) không được hưởng lợi từ forge stat
- Chi phí forge: **10G**, đã trừ vào `player.gold` khi forge thành công; nút forge bị disable nếu không đủ gold

### Items Catalog (22 items)

> Cột **itemLevel** là level forge bắt đầu (tất cả = 1). Cột **Lvl Req** là level player cần để equip (chưa enforce).

#### Common (itemLevel: 1, lvlRequired: 1)
| Item | Type | Base Stats | Price |
|---|---|---|---|
| Rusty Sword | sword | ATK+1 | 10 |
| Iron Sword | weapon | ATK+3 | 5 |
| Iron Axe | weapon | ATK+4 | 5 |
| Broadsword | sword | ATK+5 | 30 |
| Oak Wand | weapon | ATK+2 | 5 |
| Wooden Shield | shield | DEF+3 | 20 |
| Iron Shield | shield | DEF+5 | 30 |
| Leather Boots | boots | DEF+2, SPD+1 | 20 |
| Chainmail Vest | armor | DEF+2 | 10 |
| Plate Armor | armor | DEF+10 | 50 |
| HP Potion | hp_potion | HP+10 | 5 |
| Fire Spell Book | book | Unlock Fireball | 5 |
| Ice Spell Book | book | Unlock Ice Shard | 5 |

#### Uncommon (itemLevel: 1, lvlRequired: 2)
| Item | Type | Base Stats | Price |
|---|---|---|---|
| Steel Sword | sword | ATK+7 | 40 |
| Knight Shield | shield | DEF+8 | 50 |
| Elixir | hp_potion | HP+30 | 20 |

#### Rare (itemLevel: 1, lvlRequired: 3)
| Item | Type | Base Stats | Price |
|---|---|---|---|
| Battle Axe | axe | ATK+12 | 120 |
| Arcane Tome | book | INT+5, Unlock Fire Breath | 100 |
| Shadow Cloak | armor | DEF+6, SPD+3 | 90 |

#### Epic (itemLevel: 1, lvlRequired: 5)
| Item | Type | Base Stats | Price |
|---|---|---|---|
| Dragonbone Sword | sword | ATK+20, INT+5 | 300 |
| Storm Tome | book | INT+10, Unlock Fire Storm | 280 |

#### Legendary (itemLevel: 1, lvlRequired: 8)
| Item | Type | Base Stats | Price |
|---|---|---|---|
| Excalibur | sword | ATK+35, DEF+5, SPD+5, INT+5 | 999 |

### Bonus Stats Calculation
```
bonusStats = Σ item.stats  (với mọi item trong inventory)
```
Được tính lại và áp dụng vào mỗi damage calculation trong battle.

---

## Shop System

### Shops
| Shop | Shopkeeper | Items bán |
|---|---|---|
| Igor - Blacksmith | igor_blacksmith | Iron Sword, Iron Axe, Iron Shield |
| Melina - Enchanter | melina_enchantress | Oak Wand, Fire Book, Ice Book |

### Cơ chế mua hàng
Xem chi tiết ở **Select Event → Shop stage** (`ShopSection.tsx`). Tóm tắt:
1. Vào shop stage: hiển thị 3 item ngẫu nhiên từ danh sách shop tương ứng `stageId`
2. Click item → Thêm vào cart, trừ gold tạm; click lại → bỏ khỏi cart, hoàn gold
3. Nhấn "Continue" → kiểm tra đủ gold → xác nhận mua: items vào inventory, skill (nếu có) unlock level 1, `skillLevelData` cập nhật, gold trừ chính thức, chuyển sang stage tiếp theo

---

## Enemy System

### Enemy Database (6 kẻ thù)
| Enemy | Match Level | HP | ATK | DEF | SPD | XP | Gold | Score | Boss | Drop Rarity (trần) |
|---|---|---|---|---|---|---|---|---|---|---|
| Demon Slime | 1-2 | 10 | 10 | 3 | 1 | 5 | 5 | 3 | | common |
| Zombie Rat | 1-2 | 10 | 10 | 3 | 2 | 7 | 5 | 5 | | common |
| King Cobra | 2-3 | 15 | 7 | 3 | 3 | 16 | 5 | 10 | | common |
| Tiger | 1-3 | 20 | 10 | 5 | 3 | 20 | 5 | 20 | | uncommon |
| Orc | 3-5 | 45 | 30 | 5 | 2 | 40 | 10 | 50 | ✓ | uncommon |
| Dragon | 5-8 | 100 | 50 | 20 | 10 | 255 | 20 | 100 | ✓ | epic |

### Enemy Selection
- **Stage thường** (`isBoss: false`): `getRandomEnemies` lọc `matchLvl.includes(player.level) && !enemy.isBoss`, hiển thị 3 lựa chọn ngẫu nhiên
- **Stage boss** (`isBoss: true`): `getRandomBoss` lọc `enemy.isBoss && matchLvl.includes(player.level)`, hiển thị đúng 1 lựa chọn
- Sau khi thắng: `enemy.dropRarity` là rarity trần cho item rơi ra (xem **Rarity System → Drop Weight**)

---

## Event System (Run Timeline)

Đã thay thế bằng hệ thống timeline cố định — xem **Game Flow** và **Select Event** ở đầu tài liệu. Không còn khái niệm "Loot" là 1 stage riêng hay random giữa Shop/Battle: mỗi run có đúng 10 stage định trước trong `RunConfig.stages` (`data/run-config.ts`), loại stage là `battle` | `shop` | `forge`, tiến trình lưu ở `store/timeline-store.ts` (`currentStage` index).

---

## Player State (Zustand Store)

```typescript
Player {
  type: "player"
  name: string
  image: StaticImageData
  plClass: "knight" | "warrior" | "assassin" | "mage"
  level: number
  exp: number
  levelExp: number          // XP ngưỡng level tiếp
  stats: Stats              // HP, MP, maxHP, maxMP, ATK, DEF, SPD, INT
  bonusStats: BonusStats    // Cộng từ items
  activeBuffs: ActiveBuff[] // Buff/debuff đang active
  items: IShopItem[]        // Inventory max 6
  skills: Skills[]          // Skills đã unlock (runtime)
  gold: number
  skillPoints: number
}
```

### Persistence
- Tự động lưu vào `localStorage["rpg_game"]` khi state thay đổi
- Load lại khi vào Home Page (Continue Game)

---

## Bảng màu

Rút ra từ cách dùng hiện tại trong project. Khi thêm UI mới, chọn màu theo **vai trò** bên dưới, không chọn theo cảm giác.

### Nền và chữ

| Vai trò | Màu | Dùng ở |
|---|---|---|
| Nền panel mặc định (parchment) | `#d9d4c5` (`.panel-bg`, `bg-parchment`) | Panel, dialog, input, node timeline sắp tới |
| Chữ chính trên parchment (ink) | `#2b2620` / `text-stone-900` | Nội dung trong panel |
| Chữ phụ | `text-stone-700`, `text-stone-600` | Log cũ, mô tả |
| Nhãn phụ | `text-stone-600` | "Type:", "Cost:" |
| Khung con trong panel | `bg-black/5` + `border-black/20` | Stats, battle log, buff list |
| Đường kẻ dòng | `border-black/10` | Battle log, bảng phần thưởng |
| Lớp phủ dialog | `bg-black/40` | Backdrop (vài chỗ còn `/30`) |
| Nền tooltip | `bg-stone-900` + `text-white` | `Tooltip` |

### Kim loại và nút (`public/styles.css`, dùng qua `buttonClass`)

| Vai trò | Màu | Dùng ở |
|---|---|---|
| Vàng sáng (nổi bật) | `#e0b95a` | Focus ring, chữ nhấn |
| Đồng (viền) | `#a8843f`, `#b8964a` | Viền nút |
| Chữ vàng nhạt / kem | `#e6c878`, `#f3e6c8` | Chữ trên nút tối |
| `primary`, `iron` | `#4d4741 → #2a2623` | Hành động chính; back, cancel |
| `secondary` | `#e8e1cd → #c8bfa4`, viền `#6b5535` | Hành động phụ |
| `success` | `#66823f → #41562a` | Tiếp tục, xác nhận đi tiếp |
| `danger` | `#933529 → #5c1e17` | Xóa, bỏ |
| `crimson` | `#85303a → #5d1f27` | Submit, accept |

### Màu mang ý nghĩa trong game

| Ý nghĩa | Trên nền sáng | Trên nền tối |
|---|---|---|
| Physical damage, debuff, lỗi | `red-800` (lỗi form: `red-500`) | `red-300` |
| Magical damage | `blue-800` | — |
| Hồi máu, buff, tăng chỉ số | `emerald-800` | `emerald-300` |
| Tên skill, MAX LEVEL, level skill | `amber-800` | `amber-300` |
| Chỉ số cộng từ item | `moss` `#41562a` | — |
| Chỉ số cộng từ buff | `plum` `#5e2750` | — |

### Timeline (`TimelineItem.tsx`)

| Trạng thái | Viền | Nền | Icon thường | Icon boss |
|---|---|---|---|---|
| Hiện tại | `#c9a24a` | `#a83a2c` | `black` | `amber-300` |
| Đã qua | `#c9a24a` | `emerald-800` | `white` | `white` |
| Sắp tới | `stone-500` | parchment (`.panel-bg`) | `black` | `red-800` |

Shop và Forge dùng màu "icon thường". Timeline nằm trên tấm nền sắt tối (`#2a2623` 85%, viền `#a8843f`) để không bị chìm vào background của run.

### Rarity (`constants/items.constants.ts — RARITY_DATA`)

Chỉ dùng cho độ hiếm của item: common `gray`, uncommon `green`, rare `blue`, epic `violet`, legendary `orange`.

### Quy ước chung

- **Xám:** chỉ dùng `stone` (xám ấm, hợp với parchment). Không dùng `slate`, `zinc`, `gray`, `neutral`; ngoại lệ là rarity common.
- **Xanh lá:** chỉ dùng `emerald`. `green` giữ riêng cho rarity uncommon.
- **Nền sáng:** dùng `bg-parchment`, không dùng `bg-white`.
- **Màu chữ trên parchment:** dùng bậc `800` để đủ tương phản và giữ tông trầm.

---

## Chi tiết các hệ thống đã triển khai

Kế hoạch chưa làm và lỗi đã biết: xem `NOTES.md`.

- **Skill Trigger AI System:**
  - `classifySkillsByTrigger`, `getOnHpBelowEligible`/`getOnEnemyBelowEligible`/`getOnHitEligible`/`getOnTurnStartEligible`/`getEveryNTurnEligible`/`getOnBattleStartEligible`/`getCanUseEligible`, `getEligibleSkills` (gom + dedupe theo priority), `updateTriggerCounter` (hysteresis qua `TriggerCounter.armed`) — tất cả trong `hooks/use-game.ts`.
  - Thứ tự ưu tiên trong 1 turn theo `calculateFinalPriority` (`SKILL_TYPE_PRIORITY` + `priority` của skill).
  - Skill chỉ có buff/debuff không cast lại khi hiệu ứng còn. Buff của các skill khác nhau cộng dồn.

- **Enemy AI** — engine AI (classify/eligible/priority/trigger-counter) đã được **tổng quát hóa để dùng chung cho cả Player và Enemy**, không viết riêng bản enemy:
  - `Enemy` (`types/enemy.ts`) giờ có thêm `activeBuffs`, `items`, `skills` giống `Player`, để tái dùng nguyên vẹn `skillUsing`/`normalAttack`/`tickBuffs`/toàn bộ hàm eligible (đều nhận `Player | Enemy` ở cả 2 vai attacker/target)
  - `normalAttack`/`skillUsing` tính bonus stat (từ `items`) và buff (từ `activeBuffs`) đối xứng cho cả 2 phía qua `getCombatBonusStats` (`hooks/use-game.ts`) và `getBuffTotal` (`hooks/use-buff.ts`)
  - `use-simulate-battle.ts`: nhánh lượt Enemy giờ chạy đúng luồng AI như nhánh Player — `classifySkillsByTrigger(enemy.skills)` 1 lần đầu battle, `getEligibleSkills` → sort priority → thực thi tuần tự → `updateTriggerCounter`, dùng bộ đếm **riêng biệt** cho enemy (`enemyTriggerCounter`, `enemyWasHitByNormalAttack`) song song bộ đếm của player, không dùng chung state
  - Skill của enemy khai trong `data/enemies.ts` theo `EnemySkillDefinition` (như skill của class, kèm `level`), chuyển sang runtime trước trận. Tiger, Orc, Dragon, King Cobra đã có skill.

- **Anti-cheat điểm (server-authoritative)** — điểm không còn cộng ở client. Mỗi nhân vật có 1 `GameSession` (bảng `rpg_game.game_session`, Prisma) với session id trong cookie httpOnly. Luồng: `startSession` (tạo nhân vật) → `pickEnemy(runConfigId, stageIndex, enemyKey)` (lời khai phải khớp con trỏ `stageCursor` do server giữ) → `reportWin()` (không tham số; điểm tra từ `data/enemies.ts`, optimistic lock chống replay/song song) → `submitScore()` (không tham số, 1 lần/nhân vật, ghi `highscore` trong transaction). Chi tiết còn lại:
  - `MIN_BATTLE_MS = 1500` (pickEnemy → reportWin) = trận one-shot nhanh nhất: `1 event × ACTION_DELAY (700ms) + popup exit 300ms + 2 click × 200ms = 1400ms` + đệm. **Phải cập nhật khi đổi `ACTION_DELAY`/popup Ready hoặc khi auto mode rút ngắn delay**
  - `useGameStore.score` chỉ để hiển thị, nguồn sự thật là `GameSession.score`

- **UI/UX polish** — ✅ **Đã hoàn thiện** (branch `feat/high-score-system`):
  - **[Create character]** Enter để submit tên (`NameForm` là `<form>`)
  - **[Battle] Fix bug đòn đánh cuối:** bấm Next không còn toggle `showNextBtn` (giá trị này quyết định `actionIndex` nên toggle làm replay lại action cuối); dùng cờ `isEnding` riêng để ẩn nút
  - **[Battle] Drop item:** dialog hiện rarity, item level / level yêu cầu, mô tả, và số slot inventory (cảnh báo khi đầy); Esc/backdrop = bỏ item
  - **[Battle] Phần thưởng sau trận:** sau khi chọn/bỏ drop item hiện bảng Score / Gold / EXP / Item (+ báo level up). `reportWin` được gọi ngay khi thắng (không còn lúc bấm Next), có try/catch nên lỗi server không làm kẹt game
  - **[Shop]** Left sidebar tự mở khi vào shop và đóng khi bấm Continue (vàng + inventory xem ở sidebar); thêm `description` + ảnh + quote cho Shopkeeper (`IShop.description`)
  - **[Shop][Battle]** `CursorFollowPanel`: panel thông tin item đi theo con trỏ (portal, giữ trong viewport) — dùng ở shop và inventory sidebar
  - **[Shop]** Border ảnh item có glow theo rarity (`RARITY_DATA.glow`)
  - **[HUD]** `Tooltip` cho nút top bar; nút Character có badge + hiệu ứng ping khi còn skill points
  - **[HUD]** `buttonClass(variant, size)` trong `constants/css.constants.ts` cho style nút đồng bộ (primary/secondary/success/danger/outline); nút Submit score ở game-over (trước đây thiếu) và select-event dùng chung style
