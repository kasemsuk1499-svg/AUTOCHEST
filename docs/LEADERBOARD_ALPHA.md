# AUTOCHEST online leaderboard (Alpha)

Open **กิจกรรม → อันดับผู้เล่น**. Choose a nickname and press **ส่งสถิติ** to explicitly publish your best local records. Refresh reads the top 100 and your rank independently of the current game mode.

Boards: Normal and Nightmare (highest **cleared** stage); Dungeon Adventure (highest floor whose boss was defeated); Gold and EXP dungeon (highest successfully completed tier). Dungeon/Adventure records start tracking with this update; historical completion tiers were not stored. Local scores and guest identity use separate localStorage keys, so the original game save is untouched. New account epochs reset local dungeon records; the guest nickname and all-time server scores remain with the browser.

The backend uses isolated `autochest_rank_players` and `autochest_rank_scores` tables. Browser roles have no direct table/RPC grants. The Edge Function validates request shape, hashes the guest token, and calls service-role-only, security-invoker functions. It stores only public name, scores, timestamps and a one-way hash of the device token. No email, wallet, hero inventory or complete save is uploaded. Ties use earliest achievement time. The public key is safe for frontend use. The backend source and schema are under `supabase/`.

**Not competitive verification:** the game still runs on the client; players can alter local scores or create another browser identity. The leaderboard therefore carries an Alpha label, provides no rewards, and does not claim anti-cheat or cross-device identity. The public submission API applies a small per-identity cooldown but is not protected against high-volume abuse; add platform rate limiting and trusted server simulation/auth before ranking rewards or opening a large public season.

Run `node scripts/test-leaderboard.cjs` for local record and integration checks.
