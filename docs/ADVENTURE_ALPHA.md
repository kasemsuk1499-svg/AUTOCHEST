# Dungeon Adventure (playable alpha)

Open `adventure.html` on the same origin as the main game. This opt-in page has its own room loop and uses the existing registry, core, TFT helpers, VFX and a snapshot of the live combat controller to avoid changing the production Idle page while playtesting. Consolidate the shared controller after feedback; changes in idle-game.js do not automatically propagate into this snapshot.

- Choose an owned hero; run starts level 1, preserves owned stars/limit stars, starts with no active blessing.
- WASD/arrows move. Auto attack is on initially; toggle it to aim at an enemy and hold click/space. Normal enemy non-heavy projectiles travel straight; authored heavy/skill behavior is preserved.
- Walk to a door after clear; room branches contain companions, blessings and rest. XP is spent individually on +Lv. Recruited heroes not owned in the account are temporary 1-star units.
- Room rewards use existing currency formulas; boss grants provisional 5 universal shards and 1 shard of the starting hero. Claim once when returning or losing. Do not run the main mode in another tab during an adventure because the account uses localStorage.
- No new weapon, permanent level, or blessing economy. Battle room resets once-per-fight flags; HP persists. Some advanced effects and all 22 heroes still need interactive regression. Map has outer room walls only (no interior obstacles yet). Full balance is intentionally provisional.

## Alpha 2 — navigable rooms
- Existing 1520×1550 floor artwork, one per floor; original room-specific solid props and four unobstructed door corridors.
- Physical WASD (including Thai keyboard layouts), arrows, click/Space to fire, E at aligned doors; main-character movement ×1.4 for manual control.
- Player and AI collision, cached grid detours, safe spawns, ordinary projectile cover; intentional piercing skills retain original rules. No changes to normal-mode sources or persistent economy.
- `node scripts/test-adventure-alpha.cjs` covers map connectivity, geometry, route detours, spawn recovery and keyboard mapping. Balance and individual special skill interactions still require playtesting.

## Alpha 3 — manual attack and cast
- Main hero: click/Space basic attacks, even without a target. Melee uses attack pose and existing swing VFX; ranged uses free-aim projectiles with real enemy collision. Auto basic attacks remain optional, default off.
- Q / skill button casts after charge fills; companions retain automatic skills. Empty basic attacks charge during combat only (Mei requires landed hits); Megumin retains special cast/exhaustion rules. Target-dependent skills require a valid target while directional skills follow the cursor. Skill/economy balance needs live playtesting.

## Adventure release 1
- Main menu opens the Adventure page in the same tab. Keep only one game tab open to avoid competing localStorage saves.
- Original canvas pixel props use the exact existing collision rectangles; floor images and hero/VFX assets are unchanged. Distinct room props, open/locked pixel doors, compact health/XP/skill HUD and stable team/minimap DOM.
- Each floor has ten rooms: entry, four combat rooms, boss, recruitment, blessing, rest, and treasure. Treasure offers one existing farm-reward equivalent or one universal shard and is claimable once.
- Completed run receipts persist until collected; recovery after reload, account epoch validation, and a bounded receipt ledger in the existing save prevent repeat collection. Unfinished runs are not restored. No Idle combat or economy formulas changed.
- Regression: test script covers connected maps, collision, AI detours, manual rays, charge, pixel sprite geometry, menu link and receipt validation/normalization. Browser playtesting of the release and long-session FPS profiling must be verified separately.

### Release 2 – Dash / Perfect Dodge
- Shift (or the Dash button): use WASD direction, otherwise pointer or facing. 0.24s at up to 620 arena units/s, 2.1s cooldown; wall collision applies.
- Direct hostile hits during the first 0.13s grant a Perfect Dodge once per dash and refund 0.85s of cooldown. Remaining dash frames avoid direct hostile hits, but damage-over-time continues. Does not affect allies or Idle.
- Normal attacks and Q are suppressed during dash; frozen/casting/exhausted heroes cannot begin a dash. Trail reuses existing character images, and respects the transient VFX limit.
- HUD: dash cooldown and per-run perfect dodge count. No changes to rewards or save schema.
