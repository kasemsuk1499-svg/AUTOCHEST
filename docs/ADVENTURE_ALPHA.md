# Dungeon Adventure (playable alpha)

Open `adventure.html` on the same origin as the main game. This opt-in page has its own room loop and uses the existing registry, core, TFT helpers, VFX and a snapshot of the live combat controller to avoid changing the production Idle page while playtesting. Consolidate the shared controller after feedback; changes in idle-game.js do not automatically propagate into this snapshot.

- Choose an owned hero; run starts level 1, preserves owned stars/limit stars, starts with no active blessing.
- WASD/arrows move. Auto attack is on initially; toggle it to aim at an enemy and hold click/space. Normal enemy non-heavy projectiles travel straight; authored heavy/skill behavior is preserved.
- Walk to a door after clear; room branches contain companions, blessings and rest. XP is spent individually on +Lv. Recruited heroes not owned in the account are temporary 1-star units.
- Room rewards use existing currency formulas; boss grants provisional 5 universal shards and 1 shard of the starting hero. Claim once when returning or losing. Do not run the main mode in another tab during an adventure because the account uses localStorage.
- No new weapon, permanent level, or blessing economy. Battle room resets once-per-fight flags; HP persists. Some advanced effects and all 22 heroes still need interactive regression. Map has outer room walls only (no interior obstacles yet). Full balance is intentionally provisional.
