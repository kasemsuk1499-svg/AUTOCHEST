# DEF / MDEF (v0.20.160)
Every registered hero has an individually authored profile in `src/characters.js`.
Values are gameplay abstractions of each hero's fighting style, not literal lore power rankings.
They take existing healing, shields, invulnerability, evasion, revival, transformation and percentage mitigation into account.

- Physical damage uses DEF; magic damage uses MDEF.
- Raw damage multiplier: 100 / (100 + DEF × (1 − armor penetration)).
- Base and skill penetration combine multiplicatively, never above 100%. Cleave retains 30/60/100% penetration at 1/3/5 stars; existing shield penetration is a separate mechanic.
- Existing percentage mitigations, dodge, shields, immortality, reflected damage, execution and HP-setting mechanics retain their original rules. Ordinary direct and periodic hits use the typed defense pipeline.
- Growth multiplier: 1 + 0.22 × (level−1)/(level+49) + 0.045 × (stars−1) + 0.012 × purple stars for players. Level 1–200, regular stars 1–5. Player armor cap 60.
- Shadows use 72% of profile growth; bosses use 90%, capped at 55. No enemy purple-star multiplier or player-only tag bonus.
- Common encounter HP compensation: mobs 94%, boss 90%; up to another 2.5 percentage points at level 140. Enemy ATK +2.5% to +6%, both independently of Nightmare's existing difficulty modifiers. Applies to resource dungeons and Adventure encounters too.
- Mei human 22/23 becomes tiger 33/17 before scaling. Existing guard remains separate. Rin Solar +5 DEF/−4 MDEF, Lunar −4 DEF/+5 MDEF, Harmony unchanged.
- Hero inspector shows current armor, armor-only mitigation and penetration; upgrade UI displays progression stats; trial displays the live form and standard 25/25 dummy (boss 40/36); Adventure HUD and party display live values.
- No persisted schema change: effective stats are derived from the existing level, stars, limit stars, side and form. Cached per actor to minimize AFK overhead.

Run `node scripts/test-defense.cjs` for formula, roster, form, cap, encounter, shield and penetration checks. The effective-HP comparison uses an equal physical/magic mix and excludes dynamic skills; it is not a full battle or live farming benchmark.
