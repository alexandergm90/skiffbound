# Skiffbound playtest notes — 30 Nov 2026

## How this was tested

- **By hand in the browser (430×900, phone-sized).** A fresh game through the first full trip: steering, casting, three mackerel, docking, selling, the trophy, the Orders, Boat Bench and Shed screens. Then dev chapter jumps to the Harbor Board, Harbor Works, a Far Banks voyage and the Catch Log.
- **Scripted with the real game logic** (`depart` / `cast` / fight `step` / `dock` / `sell` / `buy` / `tune` / `build` / `deliverJob`). A greedy player each day:
  - fishes the richest school it can reach
  - delivers orders and board jobs
  - buys gear as soon as it can afford it, then upgrades and builds
  - sells everything else

  I ran it for 30 and 60 fishing days. It skips the special encounters (wreck, run, bait shark, etc.), so it understates income if anything.
- **Not covered:**
  - the hand-played chapters after day 1 (reef, tuna, flats, race, pilings)
  - the shed gestures
  - sound and haptics
  - a real phone

---

## How the game plays out (progression map)

| Stage | What opens it | What the player does |
|---|---|---|
| Day 1 | — | Row, cast, 3-fish hold, sell at the stall, Morning market order (3 mackerel). Niko's tutorial covers this well. |
| Day 2–3 | 56 coins | Outboard → Sheltered Cove, cove table commission. Squid slick / bait frenzy / fishmonger run appear on the Orders page. |
| After first delivery | 1 order | Harbor Board jobs and renown; Rebuild (15 works). |
| Mid game | Surveys + run pair | Lantern Estuary, Captain's Log, Offshore Permit → Outer Banks (Sounding Bank, Gale Cut). |
| Late story | Each catch unlocks the next | Bell Buoy (jig pads) → Needle Reef (lure retrieve) → Longfin (tuna, bow drag) → Glassback Flats (push pole, crab cast) → Oyster Race (slack window, shrimp feed) → Lamplight Pilings (skip cast). |
| Endless | Story done | Far Banks voyages, seasons and pennants, trophies, Rebuild to 15/15, boat levels 2–3. |

The story chain is strong: every chapter ends by earning the tool that opens the next. The weak part is the economy beside it (below).

---

## Biggest issues (balance)

### 1. Coins pile up from day 8 and stop mattering
The scripted player (seed 7):

| Day | Coins |
|---|---|
| 6 | 342 |
| 11 | 2,015 |
| 21 | 5,834 |
| 31 | 10,366 |
| 61 | 23,060 |

From day 8 it earns 400–575 coins per fishing day. The most expensive thing in the game costs 1,900 (Lighthouse level 3). By day 60 it had bought every part, but only built 2 of 15 harbor works and done 1 of 8 boat upgrades. **The fish deliveries are the only real gate, so coins become meaningless.**

**Cause:** the Wire leader (112) and Offshore rod (195) can be bought on day 1. Fitted, they turn Sheltered Cove's "Dark hollow" school into a thresher (78) and swordfish (94) farm. The bot bought the leader on day 6 and the rod on day 7, then never left that one spot. That skips the Outer Banks / permit story as the source of big fish.

**Options:**
- ✅ *Done.* Lock the leader and offshore rod behind story steps (leader after the bait shark, rod after the Offshore Permit). The Boat Bench shows them as "Locked · …". Saves that already own them keep them.
- Make cove big fish rarer, or keep thresher/swordfish to their own events (billfish breach) instead of everyday cove casts.
- Add more things to spend coins on (see "Ideas").

### 2. Weight barely changes the price
✅ *Done.* Price is now 75% of value at the lightest weight and 125% at the heaviest, so an average fish sells at its listed value. Calamari supper pays 78 (was 72) so it still beats selling two heavy arrow squid. Board haul jobs price fish at their listed value.

`price()` adds only 0–3 coins across a species' whole weight range. A 285 kg bluefin sells for 3 coins more than a 65 kg one, so beyond medals and trophy jobs, a monster fish feels no different at the stall. Suggest scaling weight into the price, for example up to +50% or ×(0.8 + 0.6 × weight fraction).

### 3. Fights can't be lost with steady play
In 606 scripted fights, the bot never lost a fish. It simply held below 72% tension and let go above it. That includes groupers and swordfish with no reel upgrade. A human won't be this precise, but the fights may still feel samey once learned. Ideas:
- Random surges that break a too-tight line.
- Head-shakes that need a quick release.
- Species with a real escape chance unless you have the right rig.

### 4. The opening order can get stuck
The Morning market (3 mackerel) never refreshes before your first delivery. A player who heads to the cove on day 2 and stops catching mackerel keeps that order on the board indefinitely. The scripted player had it open for 60 days. Let it refresh after a few days like the others, or point to the mackerel school in its card.

---

## Bugs

1. ✅ *Fixed.* **Harbor Board renown text is wrong:** it says "Each level pays **6%** more", but `payoutRate` is 5% per level and stops rising after level 8 ([Stall.tsx:379](src/Stall.tsx:379)).
2. ✅ *Fixed.* **Deck Locker text ignores the cooler levels:** it reads "With cooler: 7 → 9 slots", but with cooler levels 2–3 it's 9 → 11 and 11 → 13 ([DeckLocker.tsx:26](src/DeckLocker.tsx:26)).
3. **Dev menu "Restore my save"** reads the backup without the new save guard. Dev-only, low priority.

---

## UI / UX

### Bay (sailing)
- **Which school is in reach isn't shown.** Niko says "Close enough! Tap the swimming fish" when *any* school is in range; tapping a farther one just says "Move closer". Give the reachable school a ring or a glow.
- **The pause card says only "Back on board / Resume sailing".** It gives no reason (app was in the background). Fine, but it could show the hold count and the day's lead.
- **The Niko card covers part of the fight panel and the water** while reeling. Collapse it on its own once the player has reeled a fish or two.

### Stall
- **The catch card** shows species, weight and "Catch Log · 1 of 21" but **not the coin value**. Adding "~12 coins" makes each catch feel rewarding.
- **The Orders page lists the order you're working on last.** Day 2 shows Calamari supper (needs a 34-coin jig you can't afford), the Fishmonger run, then Morning market. The Morning market has no progress or reserved count on this page (the stall card shows "2/3 mackerel"). Put the active order first with its progress, and grey out event orders you can't do yet.
- **"Sell all, order fish too"** is easy to tap by mistake under the main Sell button. Ask before selling reserved fish.
- **The Rebuild cards list fish** like "0/2 dusky grouper · 0/1 golden tilefish" without where to catch them. Add the water name ("Sheltered Cove · Dark hollow") or a "Show on chart" link, as the chalkboard does.

### Boat Bench
- **All 8 parts show on day 1** with no hint of what to get first. Mark one "Recommended next" (motor → reel → cooler…), and show story-locked parts as locked (ties into issue 1).

### Far Banks voyage
- **A missed bite uses up one of the stop's casts.** With a 1.35 s strike window, that feels punishing. Let a miss cost nothing, or half the stop.
- **Empty map under the heading choices.** Half the screen is blank chart: draw the route so far (legs, headings taken, ice used) there.
- **The bottom bar stays live mid-voyage.** It's not clear whether leaving to the Stall pauses or ends the voyage. Grey it out, or say "Voyage paused".

### Onboarding after day 1
- **Niko's tutorial covers only the first trip** (10 lines). Each later chapter adds a new control:
  - jig pads
  - lure retrieve
  - tuna bow-drag
  - push-pole swipes
  - slack-window timing
  - shrimp feed-line
  - skip cast

  These are taught by one-line hints at the bottom of the screen. Give Niko a 2–3 line intro the first time each one appears, with a "Show me again" option in the Captain's Log.

### General
- **Title screen** shows a blank cream screen with only "Tap to start" until the painting loads on web. Check on device; consider holding the splash until the title art is ready.
- **Shed** is gesture-only (swipe up, slide, rub, turn, drag). Accessibility buttons exist ("Lift crate lid" etc.). Make sure they're reachable for players who struggle with gestures.

---

## Ideas to add

1. **Things to spend coins on** (the economy needs them):
   - ✅ *Done:* the fish market. Missing fish for a harbor build or boat upgrade can be bought at 3× value, but only species already in the Catch Log. It takes a second tap to confirm.
   - ✅ *Done:* six bow pennants (80–950 coins) on the Boat Bench, and three harbor decorations (flower boxes, pier lanterns, festival bunting; 250–700 coins) on the Rebuild page. About 3,950 coins in all, for looks only.
   - ✅ *Done:* extra voyage ice, 15 coins a block, up to 3. Refunded if you turn back before the first stop.
   - boat paint and flag colours
   - harbor decorations (lamps, bunting, flower boxes)
   - a bigger stall
   - bait and ice consumables for voyages
   - paying villagers to speed up a build
2. **A "What's next" line** on the Stall: the single most useful next goal ("Buy the outboard · 30 more coins", "Deliver 2 run mackerel", "Bring a tilefish for the Lighthouse").
3. **A reward for finishing the harbor:** festival day, a unique boat skin, a lighthouse that marks rare fish at night.
4. **Fish value by weight and quality** (issue 2): makes trophies and legend water pay off at the stall.
5. **Weekly or seasonal challenges** on the Harbor Board: "Land 3 in-season fish over silver weight" with a cosmetic reward.
6. **Accessibility:** a toggle for tap-to-reel instead of hold, a larger strike window option, and colour-blind-safe tension colours (green/orange/red today).
7. **Separate music and effects volume** (Settings has only on/off for sound and haptics).

---

## Suggested order

1. Fix the two text bugs (minutes).
2. Lock the leader and offshore rod behind the story, and rebalance cove big fish (biggest effect on progression).
3. Weight-based price, and coin sinks.
4. Orders page order, catch-card value, reachable-school ring, Rebuild "where to catch" hints.
5. Per-chapter Niko intros.
6. Voyage miss rule and route map.
