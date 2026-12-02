# Skiffbound

A portrait iPhone fishing game built with React Native, TypeScript, Expo Router, and Expo SDK 58. Old Harbor, Pier Waters, Harbor Mouth, and Sheltered Cove share one local campaign.

## Run

From this directory, run `npm ci` on a fresh checkout and then `npm run play` to play on iPhone with a production-mode JavaScript bundle. Open the QR from the terminal with the iPhone camera and choose Expo Go on the same Wi-Fi network. Use `npm start` for development with Fast Refresh. Both commands use port 8094. A packaged iOS build includes all art and audio and can launch offline. A local browser preview is also available at `http://localhost:8094` while Metro runs.

## Play

**The salvage shed** is available on the first visit to Old Harbor. Dock and tap **Shed**. Lift the free crate lid with an upward swipe, then slide the blue door right. Rub the white salt off each fitting, tap it to turn it a quarter turn, and drag it onto its matching outline. Carry the restored bell outside and tap the shed beam or the pier post to hang it. Tap the bell to ring it from shore or from the skiff near the pier. Cleaning, fitting and placement are saved offline.

**The old ferry sign** starts when you ring the installed bell. Slide the shed door right and rub the salt off the blue enamel strip. Land a fish near the Harbor Mouth wreck, then tap the floating arrowhead. Back at Old Harbor, tap beside the glint under the pier and hold the reel to pull up the destination panel. The fragments go straight into the shed tray and use no catch slots. At the bench, tap the arrow to point right, drag both pieces into their outlines, and rub the seam. Carry the sign outside, tap the bracket beside the path to mount it, then tap the sign to see the return fare. All restoration progress is saved offline.

Dock at Old Harbor and open **Catch** to read the harbor chalkboard. Its two sightings give you landmarks for today's fishing grounds. Tap either report to locate it on the chart. The board updates when you dock after casting or hauling wreckage. Empty trips and reopening the game keep the same reports.

Open **Chart** from the skiff or the pier to see your position, visited zones and passage requirements. The outboard opens the northern route into Sheltered Cove. To open Lantern Estuary, track and file **The Silver Shoal** in Surveys and deliver a pair to the fishmonger on a mackerel run. The two accomplishments count in either order.

From Old Harbor, steer south between the lantern posts into **Reed Channel**. On odd fishing days the ebb carries the boat north and concentrates bass and bream in the narrows. On even days the flood flows south and moves the school to the reed beds, where mullet and bream feed. Bring catches back to the same pier to sell or reserve them.

At the bend between those schools, watch for baitfish breaking the surface beside the eastern reeds. Tap open water about half a skiff-length upstream of the splashes. The float drifts north on the ebb and south on the flood. A pass through the feeding fish produces a dip. Set the hook and reel as usual. A wide pass leaves a short dotted trail so you can adjust your aim. **Line in** retrieves the float early.

Start aboard the skiff at Old Harbor. Drag anywhere on open water to steer, and lift your thumb to coast. The first school is just northeast of the pier. Sail close, then tap its ripples to cast. When the bobber dips, tap the water or **Set hook**. Hold to reel and release to ease line tension during a run. **Line in** retrieves the tackle and returns control to the helm.

The starter hold carries three fish. Sail back to the pier, tap **Dock**, and sell the catch or fill an order. **Sail** returns you to your mooring. The headland lies north of the shallow buoy. A repaired outboard costs 56 coins and can take you through the south-flowing current to the gold school in Sheltered Cove.

Docking opens **Your Haul**. Tap a fish on the ice to inspect its weight and price or reserve it for a customer. Deliver a ready order to see the payout and which fish are left. **Today at Sea** has the daily leads and harbor radio. **Boat** previews the fittings on your skiff, **Shed** opens your restoration, and **Log** holds the catch collection, chart, surveys and permit stamps.

After your first trip with a cast, look for the falling-tide report at the fish stall. Sail north toward the headland and follow the gulls just south of the current buoy. Tap the moving silver school within casting range, then hook and reel normally. The run lasts for that fishing day and returns every third fishing day. Closing the app pauses the school and the tide.

On each run day the fishmonger offers 28 coins for two headland-run mackerel, plus 12 if the pair came back aboard the same trip. The skiff tracks your pair as you fish. At the pier, choose **Deliver run mackerel** in Catch or Orders. The offer stays open through the day after the run. You can keep individual run catches for a later order. Fish reserved for other customers stay with those orders.

The stall buys fish individually or in bulk. Reserve matching catches from the haul tray or an order slip and deliver a filled order for the listed payout. Release an individual reservation by tapping its tag in the tray. Orders with reserves stay on the board. After the opening order, unreserved regular orders refresh every third fishing day.

On the east side of Harbor Mouth, a trophy grouper waits beside a sunken wooden hull. Tap its single dark shadow and set the hook on the dip. Reel in open water. When the grouper turns toward the timbers, release and let it dive. Reel again as it glides clear. It attempts cover twice. A snag lets you retry immediately. Landing it records your best wreck weight at the stall and clears the spot for the fishing day.

Open **Boat** and select a fitting to see its cost and effect. A reinforced reel makes harder pulls manageable. The repaired motor opens the cove and its first commission. A cooler increases trip capacity to seven. An ice display opens a second order slot. After The cove table, trips, new orders and personal records continue.

### Harbor Board and renown

After your first delivered order, **Stall → Harbor Board** posts jobs from harbor regulars. Jobs only ask for species you have already brought home, so the board grows with your chart. Each job has a deadline of two to four fishing days and pays well above the plain sale price. Unreserved fish count. **Fresh catch** jobs only take fish from your latest trip, and **Trophy** jobs need a minimum weight.

Every delivery earns renown. Each renown level up to level 8 raises job payouts by 5% and unlocks harder jobs: trophies from level 1, fresh catch from level 2, mixed baskets and a fourth slot from level 3, and a fifth slot from level 6. Levels have no cap. Expired and delivered jobs are replaced when you dock after a fishing trip. Generation lives in `src/board.ts`.

### Rebuilding Old Harbor

**Stall → Rebuild the harbor** opens with the Harbor Board. Five buildings each have three levels: the fish market awning (fish sell for up to 15% more), the smokehouse (up to 35 coins after every fishing day), the harbor inn (board jobs pay up to 15% more), the lighthouse (board deadlines up to 3 days longer) and the chandlery (junk sells for up to 10 coins more per piece). A level costs coins, a delivery of fish from your tray and a minimum renown level. The smallest unreserved fish are used, so trophies stay in the tray. Later levels ask for fish from the outer chapters. Tiers and perks live in `src/harbor.ts`.

### Far Banks voyages

With the Offshore Permit and the outboard, **Stall → Far Banks voyage** sets out beyond the Outer Banks for 25 coins of provisions. Turning back before the first stop refunds them. Each leg offers two headings: a feeding school (two casts), birds working (three casts at bigger fish), drifting wreckage (coins and junk), a trawler rendezvous (two free blocks of ice) or a squall line that throws you two legs farther. Every fifth leg offers legend water, one cast at an oversized fish of any species.

At a fishing stop, tap the water to cast where you want the float, strike when it pulls under, then hold to reel and ease off while the fish runs. Leapers clear the water, squid jet ink and every run throws spray. The line warms from white to orange to red as tension builds. A personal best or new species gets the full catch card.

Stops cost ice. You start with three blocks, four with the deck cooler. You can keep going without ice, but each missing block spoils the whole hold to 60% of its value. Fish get rarer and heavier with distance, and each one earns a premium of 10% of its value per leg. Head home between stops to move the hold into your stall tray. A voyage counts as one fishing day. Progress is saved after every stop, and the Far Banks screen shows your voyages, deepest leg and legends landed. Logic lives in `src/voyage.ts`.

### Seasons and trophies

The harbor year has four seasons of seven fishing days: spring brings the mackerel run, summer bluewater fish, autumn the bass tides and winter the deep-water species. Every species is in season once a year. In-season fish sell for 20% more, lead the Harbor Board and bite more often on the Far Banks. The stall shows the season, the days left and the in-season list. Bring home five in-season fish before the season turns to earn a pennant and a purse of 50 coins plus 25 per harbor year, raised by a quarter for every Harbor Board renown level.

Each species has four weight medals, read from your best weight in the Catch Log: bronze, silver and gold at 50%, 70% and 88% of its weight range, and Legend for a fish heavier than the top of the range, which only Far Banks legend water produces. Legend water can hold any species. New medals appear at the stall as **Mount new trophies** and pay a bounty once each, scaled by the species' value. **Log → Trophies** shows every medal and the weight needed for the next one. Logic lives in `src/seasons.ts` and `src/trophies.ts`.

### Captain’s Log and the Outer Banks

Open **Stall → Captain’s Log** at Old Harbor. Open **Offshore Permit**. Earn Navigation by sailing to Sheltered Cove and returning to the pier. For Trade, deliver three orders to any combination of regular customers, event buyers and the fishmonger. For Seamanship, complete any two of the four feats listed in the log. Claim the Offshore Permit there and sail north through the twin buoys beyond Sheltered Cove with the repaired motor.

At **Sounding Bank**, watch the whitecaps and the wind arrow. Position the skiff near the feeding fish and tap the water about one boat length upwind of the rise. Let the float drift across the fish, set the hook on the dip and reel them in. Sounding Bank catches sell for 14 extra coins each. Dock with two over any number of trips to earn the **Gale Cut** endorsement. Farther north, the stronger gusts and swell push the skiff sideways. Gale Cut catches sell for 38 extra coins each.

### Bell Buoy Drop

Bring a Gale Cut catch home and choose **Stall → Captain’s Log → Start sounding run**. Follow the bearings to West Spar and North Spar in Gale Cut. Tap **Read** alongside each buoy. You can take the readings in either order and across trips. Dock at Old Harbor with both to open the passage north of Gale Cut.

At the bell, tap **Drop jig**. Hold the left pad to lower your lure to the gold fish marks. Release, make a short upward swipe on the right pad, then pause while the fish follows. A double knock signals the hook window. A long stroke can scare the fish off. You can lower again and retry on the same drop. The productive depth changes each fishing day.

Dock with your first golden tilefish to fit the **depth sounder** permanently. **Scan school** near an ordinary school previews a species without using a cast. After the first delivery, each trip that brings home a new tilefish weight record earns a 45-coin bounty in addition to the fish’s sale price.

### Needle Reef

With the tilefish depth sounder fitted, sail west of the bell and tap **Scan bottom** when a second echo appears. Follow the bearings from 42 m to 19 m and then 8 m. Each reading stays in the Captain’s Log. The third marks Needle Reef on the coastal chart immediately.

Watch which side of the pinnacle the baitfish gather on. Leave a little space between the skiff and the flashing school, then tap the gold diamond beyond it. Hold **Retrieve lure** to wind through the bait. Keep winding when an amberjack first follows. Lift your thumb as its wake closes, then **Set hook** on the surge. The school changes sides with the fishing day’s tide.

Dock with your first greater amberjack to unlock **Read baitfish**. The sounder gives a bearing to nearby feeding activity from farther away than casting range. The original species scan still works alongside a school.

### Longfin Channel

With baitfish readings fitted, sail to Needle Reef and tap **Read baitfish**. Sail toward the moving mackerel and ping again once they have travelled a few boat lengths. Open the chart to see both marks. The line from teal to gold gives their course. Sail ahead of the second mark and watch for the school to surface. Follow it to the channel mouth. Seeing the bluefin split the bait charts Longfin Channel permanently. If you lose contact, a fresh reading in range updates your fix. The mackerel circle at the entrance if you arrive late.

Watch a pass, then cast into the open V ahead of the tuna on the next pass. Set the hook when the wake hits the lure. Hold to reel while the fish circles. When it runs across the bow, release the reel and drag left or right on open water in the indicated direction. Hold the drag until the bow swings around and the line clears. Stay slack through the rest of the run. Subsequent runs can cross the other way. On later trips, sail straight to the charted channel and look for the bait at the tide-facing entrance.

### Glassback Flats

Dock a Longfin bluefin to fit the push pole. A previous bluefin delivery counts, including a fish you sold. Sail to the striped stake on the eastern side of Longfin Channel and tap **Raise motor**. Swipe opposite the direction you want to coast. The green cut bends north on the ebb and south on the flood. If you scrape sand, push back toward the green water. Reaching the inner pool charts Glassback Flats permanently.

Look for the black tail tipping twice. Tap about one fish length ahead of the nose to drop a crab. A close splash scatters the fish, and a wide cast goes unnoticed. Set the hook when the line slides sideways, then hold and ease the reel. Pole west to the stake and tap **Lower motor** for the return trip.

### Oyster Race

Bring a Glassback permit back to Old Harbor to fit the tide clock. Previous docked catches count. Pole to the twin stakes on the north edge of the permit pool and tap **Lower motor for race**. Watch the clock and the whitewater. Steer north between the oyster ridges during the five-second slack window. A missed window pushes the skiff back for another run. Reaching the basin charts Oyster Race.

Cast a shrimp into the moving streaks. Hold **Feed line** when it reaches the ridge and release as it swings into the pocket. Watch for a copper flash, strike on the tight line, then reel. The stream reverses on the next fishing day. Motor south to the twin stakes and raise the motor to pole back. At the stall, a pair of unreserved red drum earns the sale price plus 45 coins once per fishing day. Beating your previous port record earns 50 coins.

### Lamplight Pilings

Dock a red drum at Old Harbor to earn the bow lantern. An earlier delivery counts even if you sold the fish. Motor to the amber post at the north end of Oyster Race and tap **Light bow lantern**. Point northwest until both reflectors shine, then motor to the turn mark. Repeat to the northeast to chart the ferry landing. On return visits the passage is already on your chart.

Watch for minnows under the dock lamp. Start a drag on the skiff, draw away from an occupied opening, and release to skip the lure. A longer draw casts farther. The narrow middle opening holds larger snook. The occupied outer opening changes with the fishing day. Strike when the line ticks sideways. Drag the water toward your skiff and hold to pull the hooked fish clear, then reel. Drag away from the hull to steer between casts. Retrace the two reaches and tap **Leave lantern passage** at the amber post to motor back through Oyster Race.

### Sea events, tackle and salvage

Every skiff has a free one-sardine baitwell. After catching a sardine, tap **Keep as live bait** to move it out of the hold, or leave it there for sale or orders. You can also put an unreserved sardine in the well at the stall. It stays aboard between trips. Sail to the deep school in Harbor Mouth, just south of the current buoy, leave one hold space for your catch and tap **Drop bait**. Watch the shadow turn toward the swimming sardine, then tap the wake between them. Set the hook on the dip and fight the blue shark. Your first drop and baitfish frenzy days guarantee a follower. Other days a sardine can swim off unchased.

Once the repaired outboard is fitted, tap **Ribbon at the west reef** on the harbor chalkboard to mark the hunting ground on the chart. Watch the split-tailed thresher circle. When silver bait breaks ahead of it, tap the scattered bait to cast. A splash on the shark spooks it for one pass. Set the hook on the dip, ease off through both jumps, and reel when the tail disappears. A wire leader gives a little more time to release. **Catch log → Hunts** sketches the jumps you have seen. Ribbon is weighed and released, even with a full hold. Your record stays on the stall plaque and Ribbon returns the next fishing day.

Open **Stall → Orders** to see the day's buyer and fit the suggested tackle. During a squid slick, the cook pays 72 coins for two common or arrow squid in any combination. A baitfish frenzy brings a buyer for bonito or blue shark. A billfish breach brings a commission for swordfish or thresher shark. Unreserved stock counts, and the buyer stays through the following fishing day so you can deliver after docking. Regular customers can also request a flounder and garfish lunch or, after Lantern Estuary opens, a sea trout supper.

Read **Harbor radio** at the stall before sailing. A squid slick brings squid to violet rings in The Shallows. A baitfish frenzy draws blue sharks and bonito to Harbor Mouth. After fitting the outboard, watch for a billfish breach in the far corner of Sheltered Cove. A cargo wash doubles the chance of finding a treasure chest in floating wreckage. The radio changes each fishing day and keeps the same report across reloads.

The Catch log lists habitat and fight difficulty for all 21 species. Buy a **Squid jig** for 34 coins, a **Wire leader** for 112 or an **Offshore rod** for 195. Each helps retrieve its target species. Look for two quick pulls from a squid or a jump followed by a second tug from a swordfish. Ease off when tension climbs.

Follow the radio's wreckage landmark, steer close and tap the floating bundle. It fits aboard even with a full fish hold. Sell recovered junk at the salvage counter or open a sealed chest there for coins and a curio. **Catch log → Curios** shows each permanent bonus. The carved bone spool speeds up reeling, the sea-glass float gives you longer to set the hook, and the salvager's tally raises scrap payouts. Opening a duplicate adds 10 coins.

## Implementation and verification

### Harbor surveys and Deck Locker

Dock and open **Log → Captain’s Log → Surveys** to track a field assignment. Land the indicated species at the named school, then file the report at the pier for coins. Filing the first survey opens the longer routes. Survey progress and completed reports are saved locally.

**Boat → Deck Locker** adds two catch slots to either hold size. Expo Go and the web preview offer a clearly labelled one-trip trial. The standalone iOS build uses StoreKit 2 to read verified non-consumable ownership, observe transactions and revocations, display the storefront price, buy and restore. The campaign stores the fish and survey progress separately from purchase ownership.

For a local StoreKit test on a Mac, generate the iOS project with `npx expo prebuild --platform ios`. Open the generated workspace in Xcode, add `modules/saltwater-store/DeckLocker.storekit` to the project and select it in the Run scheme's StoreKit Configuration. Its price is test data. Exercise purchase, cancellation, deferred approval, refund, restore, and an offline relaunch after purchase.

For Apple sandbox testing, configure a non-consumable with ID `games.charged.skiffbound.decklocker` on the `games.charged.skiffbound` app in App Store Connect. Set its retail price and localization there. Enable In-App Purchase on the signed iOS target and test in a development build or TestFlight with the local StoreKit configuration deselected.

### Developer chapter jump

Development builds (`npm start`, the web preview) show **Settings → Developer · Chapter jump**. Jump to any of twelve chapters, from a new game through Lamplight Pilings to an endless-game save with 5,000 coins, renown level 6 and half the harbor rebuilt. Each chapter carries the gear, charts and Catch Log a player would have by then. Tools add 500 coins, advance a fishing day or a season, fill the tray, add renown, or start a voyage at leg 4 with legend water next.

The first jump or tool backs up your real save to a separate slot. **Restore my save** puts it back and clears the backup. The menu is hidden in production bundles such as `npm run play`; build with `EXPO_PUBLIC_DEV_MENU=1` to include it in a TestFlight build. Presets live in `src/devPresets.ts`.

### Project checks

- `src/catalog.ts` defines species, weight ranges, fight patterns, locations, fishing-spot mixes, gear, prices, and order recipes.
- `src/bay.ts` defines the connected coastline, pier, schools, passage current, and steering simulation. The boat and the float have world coordinates. Saved trips from the destination-menu version resume at Old Harbor with their existing catch and equipment.
- Run `npm run bake:bay` after editing the coastline or its source art. The game loads the bundled coastal textures around the camera and moves them with native view transforms.
- `src/fight.ts` advances the encounter in fixed 1/60-second steps. Gestures and background time are excluded from saves.
- `src/campaign.ts` handles catches, orders, reserves, sales and gear as indivisible state transitions. The iOS app stores one versioned snapshot in SQLite. The web preview uses local storage.
- `npm run check` runs TypeScript. `npm test` runs the campaign and fight regressions on Node 22.6 or newer. `npm run export:ios` emits the Hermes bundle and offline assets.
- `verification/` contains the harbor and cove playtest images and the sailing clip. The Expo terminal displays the QR code for your local session.

<details>
<summary>New catch illustrations</summary>

The common snook at `assets/catches/snook.png` was generated as a watercolor field-guide sprite with a dark lateral stripe, projecting lower jaw and yellow fins.

The red drum card at `assets/catches/red-drum.png` was generated as a left-facing watercolor field-guide illustration with copper flanks and a dark tail spot.

The permit catch card at `assets/catches/permit.png` was generated from a prompt for a left-facing Atlantic permit in watercolor and ink, with silver flanks, swept dark fins and a transparent background.

The built-in image generator produced the field-guide sprite at `assets/catches/bluefin.png` with this prompt.

> A single Atlantic bluefin tuna, full side profile facing LEFT, isolated on a transparent background. Heavy torpedo body, dark indigo back, silver flanks, short pectoral fins, yellow finlets and crescent tail. Hand-painted watercolor and fine warm ink contour, consistent with a cozy nautical field guide, clear at 85 pixels wide. No water, cast shadow, writing or frame.

The built-in image generator produced the field-guide sprite at `assets/catches/amberjack.png` with this prompt.

> One greater amberjack fish specimen facing LEFT in full side profile, long streamlined silver-olive body with an amber stripe from snout across eye to dorsal fin, deeply forked ochre tail. Watercolor fishing field guide sprite, subtle warm ink contour, legible at 80 pixels. Exactly one whole fish isolated on transparent background. No scene, shadow, lettering or frame.

The built-in image generator also produced the golden tilefish at `assets/catches/tilefish.png` with this prompt.

> Transparent game sprite. A single full-body golden tilefish (Lopholatilus chamaeleonticeps), facing LEFT, in side profile with its small fleshy crest above the head, long tapered blue-green back, golden speckles and yellow fins. Hand-painted watercolor naturalist field guide, fine warm ink outlines. Wide silhouette readable on a small fishing-game catch card. No lettering, shadows, scenery or frame. Generous clear margins.

The built-in image generator produced the nine painted specimens. The transparent sprites are bundled in `assets/catches/`. Generation prompt:

> Create a single transparent 3 by 3 sprite atlas for Saltwater Days, a cozy painted fishing field guide. Exactly nine separate full-body specimens, each centered in its own equal rectangular grid cell with generous clear margins, no contact across cells. Landscape 3:2 sheet. Side-profile animals facing LEFT, each long axis horizontal. Delicate watercolor washes, fine warm ink contour, naturalistic silhouettes, highlights and speckled scales, readable at 80 pixels. No words, no labels, no grid lines, no shadows or scenery. Top row left to right: mottled olive flat European flounder with both eyes visible; long slender green silver garfish with a needle beak; spotted silver sea trout. Middle row left to right: rosy common squid with rounded fins; long rust-red arrow squid with pointed diamond fins; deep blue Atlantic bonito with oblique dorsal stripes. Bottom row left to right: slender cobalt blue shark with long pectoral fins; gray thresher shark with dramatically elongated curved upper tail lobe; dark blue swordfish with a clear long sword bill. Transparent alpha throughout outside each specimen.

</details>

