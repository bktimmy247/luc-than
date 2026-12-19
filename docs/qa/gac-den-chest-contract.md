# Gác Đèn · Rương Chí Bảo — REVIEW

Base: main `d90a457`. Scope: visual flow and committed receipt for the existing live Bách Bảo Rương Chí Bảo button; regular Rương Báu, seed calls, rarity, grant helpers, and reward amounts/cutoffs are unchanged. Release: draft PR, no production testing or deployment requested. Ticket board unavailable; this file is the scope/QA checkpoint, with files isolated to the draft.

- GD1: opening the stage is read-only. Close or Esc costs nothing; the chest button commits one opening, and a repeated click on the old control cannot spend another.
- GD2: show only a successfully committed receipt’s actual gear UID, level and art, or actual awarded hero and quantity, current shard tally and real next star threshold when eligible, and accompanying Ngọc where applicable. Failed saves do not show a prize.
- GD3: only the Chí Bảo interactive path. The visible Festival city vault and compatibility opener both call the later-installed Bách Bảo Rương owner: 80 SSR shards (<50%), SSR +12 (<72%), 150 Ngọc +20 SSR shards (<87%), SSR +15 (<95%), 200 Ngọc +60 SSR shards otherwise; the eighth nominal opening without the last bundle forces it. The older 40/60 and SSR +10 canonical table is not the button’s actual behavior and is not repurposed.
- GD4: 137KB WebP on demand, existing chest/gear/portrait assets, reduced-motion static glow, no white flash, via established UI SFX/mute. The browser proof uses an isolated guest save, not production.
- Automated: RED 0/10 → GREEN 12/12 focused for the live boundaries, pity, owner parity, failed commit, and regular route invariants.
- Local Chrome 390×844: Du khách → Lễ Hội → Rương Báu → Gác Đèn. Close before open spent nothing; repeated activation spent one. Controlled first local RNG roll exercised SSR +12 Tiêu Dao Giáp and verified actual receipt/inventory and unlocked Bag shortcut. A separately prepared pity state exercised +60 AN fragments and +200 Ngọc, actual 63/100 next-star progression, SFX mute preference and reduced-motion. Three unedited browser captures.
- Physical Safari/iPhone: NOT RUN.
