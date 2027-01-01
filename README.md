# Next.js RPG Game

A turn-based RPG game built with Next.js, featuring character customization, auto-battle mechanics, shop system, and inventory management.

## Development Log

### 2024/08/11 - [Feature] Initial Project Setup
> Bootstrapped Next.js project with create-next-app

### 2024/09/01 - [Feature] Character Creation System
> Implemented character creation screen with class selection and customization options

### 2024/09/20 - [Feature] Battle Screen
> Added turn-based battle system with player vs enemy combat mechanics

### 2024/09/25 - [Feature] Loot Screen
> Implemented post-battle loot system for item and reward collection

### 2024/11/17 - [Update] UI/UX Redesign v1.0.0
> Complete overhaul of user interface and user experience design

### 2025/07/13 - [Feature] Buff Duration System
> Added duration tracking for skill buffs with turn-based expiration mechanics

### 2025/07/20 - [Feature] Currency & Event Selection
> Implemented gold currency system and select event screen for choosing between shop and battle encounters

### 2025/07/21 - [Refactor] Game Logic Restructuring
> Refactored game.ts into use-game.ts custom hook for better code organization and reusability

### 2025/08/08 - [Feature] Auto Battle Mode
> Implemented automatic battle system where player and enemy take turns sequentially

### 2025/08/10 - [Feature] Shop & Inventory Display
> Created shop interface and inventory management system with item browsing and purchase capabilities

### 2025/08/11 - [Feature] Item Management Enhancements
> Added item drop functionality, full inventory alerts, and integrated Sonner toast notifications

### 2025/08/14 - [Refactor] Code Cleanup & Build Fix
> General code refactoring and resolved build errors for production deployment

### 2025/11/16 - [Fix] Mage Healing Skill
> Fixed bug with mage class healing skill not working correctly

### 2025/11/24 - [Improve] Enhanced Action Display System
> Improved battle action visual feedback and animation system for better combat clarity

### 2025/12/21 - [Improve] Item Skill Mechanics
> Enhanced item system to allow items to grant skills to players when purchased or equipped

### 2025/12/21 - [Chore] Production Optimization
> Removed console logs, cleaned up unused fields, and updated Next.js to latest version

### 2026/01/07 - [Feature] Player Skill Tree & Level-Up Logic
> Added skill tree dialog and level-up skill selection logic, refined class skill data and related type definitions

### 2026/01/31 - [Improve] UI Upgrade & Asset Refresh
> Reworked character stats, inventory, and layout UI, and replaced class artwork with new source images

### 2026/02/28 - [Chore] Remove Unused Code
> Cleaned up unused logic in use-game.ts

### 2026/06/18 - [Feature] Item Drop & Rarity System
> Added item rarity data, drop item mechanics, and updated shop page and useGame:takeItem to support the new system

### 2026/06/20 - [Feature] Forge Item System
> Implemented item forging: combine 2 copies of the same item and rarity into 1 upgraded item, with gold cost validation and a hold-to-forge interaction

### 2026/07/17 - [Feature] Run Timeline System
> Introduced a per-run timeline (minion, shop, forge, and boss stages) driving the select-event flow, with a boss enemy pool, random boss selection, and a timeline UI to track run progress

### 2026/07/23 - [Fix] Skill Grant From Dropped Items
> Fixed dropped items not granting their skills to the player, matching the shop purchase flow

### 2026/07/23 - [Refactor] Generate-Replay Battle System
> Replaced the live auto-battle loop with a generate-then-replay system: the full battle is simulated up front and played back as an animated sequence

### 2026/07/23 - [Fix] Battle Stat Display
> Fixed the battle stat block to correctly show INT, active buff stats, and item bonus stats for both player and enemy

### 2026/07/23 - [Feature] Skill Point Spending & Forge Item Level Display
> Added the skill tree dialog for spending skill points (increase/decrease skill level, confirm selection) and item level comparison display in the forge result screen

### 2026/07/26 - [Refactor] File Organization & Game Over Screen
> Reorganized select-event components into battle/shop/forge subfolders, removed the standalone shop/loot pages, and rebuilt the game-over screen

### 2026/07/30 - [Feature] Item Rarity Display & Weighted Drop
> Added rarity-colored borders across all item displays (shop, inventory, forge, drop dialog) via a shared ItemImageBlock component, and replaced fixed-rarity loot drops with a weighted roll where each enemy's dropRarity acts as the rarity ceiling

### 2026/11/20 - [Feature] Skill Trigger & Enemy AI System
> Replaced "cast every skill with enough MP each turn" with a trigger-based skill AI: skills are classified once per battle by trigger type (can_use, on_battle_start, on_turn_start, every_n_turn, on_hp_below, on_hit, on_enemy_below), all eligible skills are merged, sorted by priority and executed in order. Added a separate trigger counter with hysteresis so reactive skills can re-trigger without spamming, and fixed the buff amplify/expire value mismatch via `appliedEffects`. The same engine is shared by Player and Enemy (enemies now have skills, items and buffStats; bonus stats and buffs are computed symmetrically). Enemy skill data is not assigned yet, so enemy behavior is still normal attack only

### 2026/12/19 - [Feature] High Score System
> Added a server-side high score system (Prisma + Supabase Postgres). The server owns the run: `startSession` creates a session stored in an httpOnly cookie, `pickEnemy` records the chosen enemy against a server-kept stage pointer, `reportWin` computes the score from the enemy data (min battle time, optimistic lock against replays), and `submitScore` writes the final score once per session. The client never sends a score. Added the High scores page, a Submit High score button on the select-event and game-over screens, and an IP-hash rate limit on session creation

### 2026/12/19 - [Feature] Route Guard & Game Phase
> Fixed the game breaking when the player changes route by hand. Added a `phase` (menu / create / select-event / battle / game-over) to the game store and a `RouteGuard` in the game layout: a route renders only when the phase matches, otherwise the player is redirected to the current phase's screen (a reload or typed URL resets the in-memory store, so it falls back to the menu). During a run, `beforeunload` asks for confirmation before F5 / closing the tab, and the Back button is trapped so the player stays on the current screen. Persistence/save is not implemented yet

### 2026/12/19 - [Improve] UI Polish & Battle Rewards
> Enter submits the character name; fixed the last attack replaying after pressing Next on a win; added a post-battle rewards summary (score, gold, exp, item) and richer drop item dialog; shop opens the character sidebar (gold + inventory) and shows the shopkeeper description; item info panels follow the cursor; item borders glow by rarity; top bar tooltips plus a badge when skill points are available; unified button styles via `buttonClass`

### 2027/01/01 - [Fix] Version Number
> Corrected the project version from 1.0.0 to 0.2.1 in `package.json`, `package-lock.json` and the home screen (which showed 0.0.1)

## Getting Started

First, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
