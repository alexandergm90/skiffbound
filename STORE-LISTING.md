# Skiffbound: App Store listing draft

Review-ready copy for App Store Connect, version 1.0.0. Everything in a ` ```text ` block is meant to be pasted
as-is. Character counts are measured on the exact block text, including spaces and line breaks, and checked against
Apple's limits.

## Open questions for you

1. **Price.** This draft assumes the app is **free** with optional in-app purchases. If it costs money up front,
   the description's "free to play" lines need changing.
2. **App name.** Is "Skiffbound" free on the App Store? Search it in App Store Connect when you create the record.
   If it is taken, use one of the alternatives in section 1. Changing the name never touches the bundle ID.
3. **Seller / copyright name.** What name should the copyright line show: your legal name or a company name?
   It should match the seller name on your developer account.
4. **Support URL and privacy policy URL.** Both are required and need a web page you control. Where would you like
   to host them (for example a GitHub Pages site, a Notion page made public, or your own domain)? A ready-to-paste
   privacy policy is in section 8.
5. **Support contact.** Which email address should players and App Review use? It goes on the support page and in
   App Review contact info, which App Store Connect keeps private from players.
6. **In-app purchase prices.** App Store Connect sets them. Nothing in this draft states a price.
7. **Screenshot device.** Do you have an iPhone with a 6.9-inch screen (iPhone 16 Pro Max, 17 Pro Max)? If not,
   section 6 explains how to get 1320 × 2868 shots from the web preview instead.

---

## 1. App name and subtitle

Apple limit: 30 characters each. Words in the name and subtitle are already indexed for search, so the keywords
field (section 3) leaves them out.

**Recommended name**

```text name 30
Skiffbound
```

10 / 30

**Recommended subtitle**

```text subtitle 30
Cozy Fishing & Harbor Rebuild
```

29 / 30

| Alternative name | Count |
|---|---|
| Skiffbound: Harbor Fishing | 26 / 30 |
| Skiffbound: Fish & Sail | 23 / 30 |
| Skiffbound – Fishing Village | 28 / 30 |

| Alternative subtitle | Count |
|---|---|
| Sail, Fish & Rebuild a Harbor | 29 / 30 |
| A Hand-Painted Fishing Story | 28 / 30 |
| Reel In, Sell, Rebuild a Port | 29 / 30 |

If you pick an alternative that adds a word (for example "Sail" or "Port"), remove that word from the keywords
field too.

---

## 2. Promotional text and description

### Promotional text

Apple limit: 170 characters. You can change it any time without a new review.

```text promo 170
Row out of Old Harbor, read the water and reel in 21 hand-painted species. Sell your catch, fit out your skiff and bring a forgotten fishing harbor back to life.
```

161 / 170

### Description

Apple limit: 4,000 characters. Plain text only: App Store Connect shows line breaks but no bold or links.

```text description 4000
Row a little wooden skiff out of Old Harbor, cast at the ripples and feel the line come tight.
Skiffbound is a hand-painted fishing game about one harbor, one boat and the coast beyond it.
Catch fish, sell them at the stall, fit out your boat and bring the old harbor back to life.

FEEL EVERY FIGHT
• Tap a school to cast, set the hook on the dip, then hold to reel and ease off when the fish runs. Push the line too hard and the fish gets away.
• Every species fights its own way. Mackerel dash, squid jet, groupers dive for the wreck and threshers and swordfish leap.
• 21 species to collect in the Catch Log, from sardines to Atlantic bluefin tuna, each with bronze, silver and gold weight medals to earn.

RUN THE STALL
• Sell your catch at the fish stall or reserve the right fish for customers' orders.
• Take Harbor Board jobs from the harbor regulars to earn coins and renown.
• Rebuild five harbor buildings, each with three levels and a lasting perk: the fish market awning, the smokehouse, the harbor inn, the lighthouse and the chandlery.
• Clean and restore a salvaged harbor bell and an old ferry sign at the workbench in the Salvage Shed.

FIT OUT YOUR SKIFF
• Start with oars and room for three fish. Fit a repaired outboard, a reinforced reel, a deck cooler and an ice display, then keep improving them.
• Add a squid jig, a wire leader and an offshore rod for bigger quarry.

CHART THE COAST
• Earn the Offshore Permit and follow the story up the coast: the Outer Banks, Bell Buoy Drop, Needle Reef, Longfin Channel, Glassback Flats, Oyster Race and Lamplight Pilings.
• Each chapter fishes differently: jig at the bell buoy, follow baitfish on the sounder, cut off running tuna, pole across the flats, run a tidal gap on the slack and skip lures under the dock lamps.
• Tides, harbor radio reports and the chalkboard at the pier change where the fish are each day.
• Four seasons, each with its own fish in season and a pennant for bringing five of them home.
• Far Banks voyages: push out one leg at a time, manage your ice and look for legend water, where oversized fish swim.
• A Next Step card at the stall always shows what to do next.

PLAY YOUR WAY
• Free to play. The whole story, every harbor building and every free fishing ground can be played without paying.
• Plays offline. Your harbor is saved on your device.
• No ads, no account and no data collected.

OPTIONAL IN-APP PURCHASES
• Kelp Reach map pack (one-time purchase): opens a cold northern reach of kelp forest and a drowned quarry the moment you buy it. A free charter boat at the pier runs you there and back. It adds four species of its own (ballan wrasse, pollack, Atlantic cod and Atlantic halibut) and its own chapter to chart.
• Deck Locker (one-time purchase): two extra catch slots on your skiff for good, whatever size your hold.
• Coin packs: a Purse of coins (500), a Chest of coins (1,500) or a Strongbox of coins (4,000), added straight to your purse to spend anywhere in the harbor. Coin packs are used up when bought and are not restored.

One-time purchases stay with your Apple Account. Use Restore Purchases in the Harbor Shop to bring them back after reinstalling.
```

3,175 / 4,000

Every claim above is backed by the game: species and prices in `src/catalog.ts`, buildings in `src/harbor.ts`,
the Next Step card in `src/goals.ts`, products in `src/shop.ts` and `src/ShopScreen.tsx`, the fight's escape rule
in `src/fight.ts`, chapters and voyages in `README.md`. The app has no ad, analytics or crash-reporting SDK
(checked `package.json`).

---

## 3. Keywords, category and age rating

### Keywords

Apple limit: 100 characters, comma-separated, no spaces. It leaves out *Skiffbound, cozy, fishing, harbor,
rebuild*, which the name and subtitle already cover.

```text keywords 100
fish,boat,sail,sea,ocean,angler,reel,catch,tuna,shark,bass,offshore,coast,tide,lure,trophy,relax
```

Count and checks are in the summary table at the end of this section.

### Category

| Field | Recommendation | Why |
|---|---|---|
| Primary | **Games → Simulation** | Fishing, boat upgrades and running a stall. Fishing games mostly sit here or in Sports. |
| Primary sub-category | Simulation | |
| Secondary | **Games → Casual** | Relaxed, offline and self-paced. `RELEASE.md` names Casual or Simulation. |

Alternative: Casual as primary and Simulation as secondary, if you want to compete with cozy idle games rather
than fishing sims.

### Age rating questionnaire

Recommended result: **4+**. Answer as follows.

| Question area | Answer | Note |
|---|---|---|
| Violence (cartoon, realistic, prolonged, graphic) | None | Fishing is not violence in Apple's definitions. Sharks are fought and landed like any fish; there is no blood or gore. |
| Sexual content, nudity | None | |
| Profanity or crude humor | None | |
| Mature or suggestive themes, horror or fear themes | None | |
| Alcohol, tobacco, drugs | None | An inn exists as a building; nothing shows drinking. |
| Medical or treatment information | None | |
| Simulated gambling | None | Sealed chests are found in floating wreckage and opened with no stake. Real money cannot buy them. |
| Contests | No | |
| Loot boxes / random paid items (if asked) | No | Every purchase delivers a fixed, stated item. |
| Unrestricted web access | No | |
| User-generated content, messaging or chat | No | |
| Advertising | No | |
| Parental controls / age assurance | No | |
| In-app purchases | Yes (declared automatically by the IAPs) | |
| Made for Kids | No | Don't opt in: it brings extra rules for the Kids category. |

### Summary of section 1–3 counts

| Field | Count | Limit |
|---|---|---|
| Name | 10 | 30 |
| Subtitle | 29 | 30 |
| Promotional text | 161 | 170 |
| Description | 3,175 | 4,000 |
| Keywords | 96 | 100 |

---

## 4. What's New in This Version (1.0.0)

App Store Connect does not show a What's New field for an app's first version, so there is nothing to paste for
1.0.0 itself. Use this text as the **TestFlight "What to Test"** note now, and keep it for 1.0.1's release notes
if you'd like a launch-style message there. Apple limit: 4,000 characters.

```text whatsnew 4000
Welcome to Skiffbound!

Row out of Old Harbor, reel in 21 hand-painted species and rebuild the harbor one building at a time.
• Seven story chapters up the coast, from the Outer Banks to Lamplight Pilings
• Harbor Board jobs, seasons, weight medals and Far Banks voyages
• The Kelp Reach map pack, with four new species and its own chapter
• Plays offline, no ads and no data collected

Thanks for playing. Tight lines!
```

419 / 4,000

---

## 5. In-app purchases

Apple limits per localization: **display name 30 characters, description 45 characters.** Product IDs are from
`src/shop.ts` and must not change. Each product also needs a review screenshot (the Harbor Shop screen, see shot
S10 in section 6) and a price.

| Product ID | Type |
|---|---|
| `games.charged.skiffbound.kelpreach` | Non-Consumable |
| `games.charged.skiffbound.decklocker` | Non-Consumable |
| `games.charged.skiffbound.coins.small` | Consumable |
| `games.charged.skiffbound.coins.medium` | Consumable |
| `games.charged.skiffbound.coins.large` | Consumable |

**Kelp Reach map pack** (`games.charged.skiffbound.kelpreach`)

```text iap-kelp-name 30
Kelp Reach Map Pack
```

```text iap-kelp-desc 45
New northern waters, 4 species and a chapter.
```

**Deck Locker** (`games.charged.skiffbound.decklocker`)

```text iap-locker-name 30
Deck Locker
```

```text iap-locker-desc 45
Two extra catch slots on your skiff for good.
```

**Purse of coins** (`games.charged.skiffbound.coins.small`)

```text iap-small-name 30
Purse of Coins (500)
```

```text iap-small-desc 45
500 coins to spend anywhere in the harbor.
```

**Chest of coins** (`games.charged.skiffbound.coins.medium`)

```text iap-medium-name 30
Chest of Coins (1,500)
```

```text iap-medium-desc 45
1,500 coins to spend anywhere in the harbor.
```

**Strongbox of coins** (`games.charged.skiffbound.coins.large`)

```text iap-large-name 30
Strongbox of Coins (4,000)
```

```text iap-large-desc 45
4,000 coins to spend anywhere in the harbor.
```

| Product | Name | Description |
|---|---|---|
| Kelp Reach map pack | 19 / 30 | 45 / 45 |
| Deck Locker | 11 / 30 | 45 / 45 |
| Purse of coins | 20 / 30 | 42 / 45 |
| Chest of coins | 22 / 30 | 44 / 45 |
| Strongbox of coins | 26 / 30 | 44 / 45 |

**Review notes for each IAP** (the private "Review Notes" box on each product; not shown to players):

```text iap-review-note 4000
Open the Harbor Shop by tapping the coin total at the top of the harbor screens, or from Settings (gear icon) → Harbor Shop · restore purchases. Buy the product with a sandbox account. Kelp Reach: a Charter button appears at the pier (top left while sailing) and takes the skiff to the new area. Deck Locker: the hold count shown at sea rises by 2. Coin packs: the coin total at the top of the screen rises by the stated amount.
```

The shop entry points come from `src/HarborMenu.tsx` and `src/Game.tsx`; glance at them on the TestFlight build
before pasting.

---

## 6. Screenshot plan (6.9-inch iPhone, 1320 × 2868 portrait)

Upload 6.9-inch shots only; App Store Connect scales them down for smaller iPhones. The first three shots are what
most people see in search results, so they show the fishing, the catch and the harbor.

### How to capture

**Option A, on a 6.9-inch iPhone (best).** Make a separate TestFlight build with the developer menu included
(`EXPO_PUBLIC_DEV_MENU=1`, see `README.md` → Developer chapter jump). Use **Settings → Developer · Chapter jump**
to load each chapter, take shots with side button + volume up, then **Restore my save**. Never submit that build
for review: build the normal production profile for the App Store. Shots come out at exactly 1320 × 2868.

**Option B, from the web preview on Windows.** Run the web preview, open Chrome DevTools device mode, add a custom
device of **440 × 956 with device pixel ratio 3**, and use DevTools' "Capture screenshot". That gives 1320 × 2868.
Before you start, back up the `saltwater-days.v1` key in localStorage and set `sound:false`; restore the backup
afterwards. Make sure no "Preview · test builds only" buttons or web-only labels appear in the frame, since the
screenshots must match what the iOS app shows. Hide the dev menu before capturing.

**Captions.** Put each caption on a 1320 × 2868 canvas (Figma, Canva or Photoshop) over the screenshot, top band,
large serif type in the game's cream and deep teal. Keep the caption off the game's controls. Apple allows
caption text and backgrounds on screenshots, but the screen itself must be real gameplay.

### Shot list

| # | Screen or moment | How to reach it | Caption |
|---|---|---|---|
| S1 | **The fight.** Skiff at Pier Waters, line out, the tension bar partly filled and "A run! Ease off" showing. | Chapter jump **New game**. Sail to the first school just northeast of the pier, tap its ripples, set the hook on the dip, then hold to reel and grab the shot while the fish runs. | Feel every run |
| S2 | **New species card.** A freshly landed fish card with its painted illustration and weight over the bay. | **New game**: the first mackerel or sardine shows the card. For a bigger fish, jump to **Oyster Race**, follow the Lamplight Pilings route and land the first snook. | 21 painted species |
| S3 | **Your Haul at the stall.** Fish on the ice with an order slip ready to deliver. | **Harbor regular**, then the **Fill tray** tool. Dock and open Your Haul; reserve fish for an order so the slip shows ready. | Sell fresh, fill orders |
| S4 | **Harbor Works.** The rebuild list with painted buildings and their levels. | **Endless game** (half the harbor already rebuilt). Stall → Rebuild the harbor. | Rebuild Old Harbor |
| S5 | **The workbench.** Harbor bell on the bench, half-cleaned fittings beside it. | **New game**. Dock, tap Shed, swipe the crate lid up, slide the door, rub the salt off one fitting and capture. | Restore what the sea kept |
| S6 | **Longfin Channel.** Bluefin running across the bow, or the tuna pass with the V of bait. | **Longfin Channel**. Sail straight to the charted channel and look for bait at the tide-facing entrance. | Chase bluefin offshore |
| S7 | **Coastal chart.** The whole coast with every chapter charted. | **Lamplight Pilings**. Open Chart from the skiff or the pier. | Chart a whole coast |
| S8 | **Far Banks voyage.** "Legend water" header with the fight under way. | **Outer Banks** or later, then the **legend voyage** tool (starts at leg 4 with legend water next). Choose Legend water and cast. | Fish for legends |
| S9 | **Boat bench.** Skiff with its fittings and the next upgrade's cost and effect. | **Sheltered Cove**. Tap Boat and select the deck cooler. | Fit out your skiff |
| S10 (optional) | **Harbor Shop.** Kelp Reach card, Deck Locker and coin packs. Also usable as the IAP review screenshot. | Any chapter on the TestFlight build with prices loaded (Option A). Web preview shows "Available in the iOS app" instead of prices, so don't use it for this one. | Kelp Reach map pack |

If you show Kelp Reach waters anywhere other than S10, name the pack in the caption (for example
"Kelp Reach map pack") so the listing doesn't present paid content as part of the free game.

---

## 7. App preview video plan

### Apple's rules that matter here

- **15 to 30 seconds**, up to 500 MB, H.264 or ProRes `.mov`, `.m4v` or `.mp4`, 30 fps.
- For the 6.9-inch display the portrait preview resolution is **886 × 1920**. App Store Connect rejects other sizes,
  so check the accepted list in its upload dialog before exporting.
- **Only footage captured from the app.** Captions and simple cuts are fine; no device frames, no hands or
  fingers, no people, no rendered footage the game doesn't show.
- Include an **audio track** (stereo AAC). Uploads without one are often rejected, so record with sound on and
  keep the game's own audio or add licensed music you have the rights to.
- You choose a **poster frame**; it replaces the first screenshot in search results until the video plays.
  Pick a frame from the fight, around 0:10 in the shot list below.

### How to record

On the iPhone: Control Centre → Screen Recording, with Do Not Disturb on so no notifications appear and sound on.
Record each moment as its own clip from the dev-menu TestFlight build. On Windows, cut the clips in Clipchamp
(built in) or DaVinci Resolve, then export and convert to the right size with ffmpeg:

```powershell
ffmpeg -i preview-edit.mp4 -vf "scale=886:-2,crop=886:1920,fps=30" -c:v libx264 -profile:v high -pix_fmt yuv420p -b:v 10M -c:a aac -b:a 256k -ar 44100 -ac 2 skiffbound-preview.mp4
```

The scale-and-crop trims about 3 pixels from the top and bottom of a 1320 × 2868 recording.

### Shot list (about 28 seconds)

| Time | Moment | Chapter jump | Caption |
|---|---|---|---|
| 0:00–0:03 | Title screen sunset, tap to start, cut to the skiff at the pier. | New game | (none: the logo speaks) |
| 0:03–0:07 | Steering out of Old Harbor toward the first school, wake behind the skiff. | New game | Row out of Old Harbor |
| 0:07–0:13 | Cast, the bobber dips, set the hook, reel; the tension bar climbs, ease off on a run, fish landed and the New species card appears. | New game | Feel every run |
| 0:13–0:16 | Dock, Your Haul, deliver an order and the coins tick up. | Harbor regular + Fill tray | Fill the orders |
| 0:16–0:19 | Shed workbench: rub the salt off, fit the bell, then ring it. | New game | Restore the harbor bell |
| 0:19–0:23 | A big-fish moment: bluefin across the bow at Longfin Channel, or a legend water fight on a Far Banks voyage. | Longfin Channel, or Outer Banks + legend voyage tool | Chase legends offshore |
| 0:23–0:26 | Harbor Works: fund a building level and see it marked repaired. | Endless game | Rebuild the harbor |
| 0:26–0:28 | The coastal chart with every chapter charted, ending on a calm frame. | Lamplight Pilings | Skiffbound |

Keep each clip a little longer than its slot when recording so there's room to trim.

---

## 8. Other App Store Connect fields

| Field | Draft / answer | Needs your input? |
|---|---|---|
| **Support URL** | A page with a support email and a line or two about the game, e.g. `https://<your-site>/skiffbound/support` | **Yes**: host and email |
| **Marketing URL** | Optional. Leave empty or point to the same site's Skiffbound page. | Optional |
| **Privacy Policy URL** | Required. Host the policy text below and paste its URL. | **Yes**: host |
| **Copyright** | `2026 <seller name>` (App Store Connect adds the © itself) | **Yes**: name |
| **App Privacy** | Choose **"No, we do not collect data from this app"** → **Data Not Collected**. Saves stay in SQLite on the device, purchases go through Apple's StoreKit, and the app includes no analytics, ads or crash-reporting SDKs. | Confirm only |
| **App Review contact** | First and last name, phone and email for App Review (private). | **Yes** |
| **Sign-in required** | No (untick "Sign-in required"). There are no accounts. | No |
| **App Review notes** | Use the text below. | No |
| **Content rights** | "Does your app contain, show or access third-party content?" → No. | Confirm only |
| **Export compliance** | Already answered in `app.json` (`usesNonExemptEncryption: false`). | No |
| **Pricing and availability** | Free (assumed), all territories you want to sell in. | **Yes**: confirm price |
| **Version / build** | Version 1.0.0; pick the processed TestFlight build. Attach all five IAPs to this version. | No |

### App Review notes

```text review-notes 4000
Skiffbound needs no account and works offline. Tap to start, then drag on the water to steer the skiff. The first school of fish is just northeast of the pier: tap its ripples to cast, tap when the float dips, then hold to reel and release to ease the line.

All five in-app purchases are in the Harbor Shop: tap the coin total at the top of the harbor screens, or Settings (gear icon) → Harbor Shop · restore purchases. The Kelp Reach map pack opens a new area right away: sail to the pier and tap Charter (top left) for a free ride there and back. The Deck Locker adds two catch slots to the hold. Coin packs add 500, 1,500 or 4,000 coins. Restore Purchases is at the bottom of the Harbor Shop.

The app collects no data. Saves stay on the device.
```

### Privacy policy (paste onto the page you host)

```text privacy-policy 4000
Skiffbound Privacy Policy

Skiffbound does not collect, store or share any personal information.

Your game progress is saved only on your device. It is never sent to us or to anyone else, and it is deleted when you delete the app.

In-app purchases are handled entirely by Apple through the App Store. We do not receive your payment details. Apple's privacy policy covers those purchases.

Skiffbound contains no advertising, no analytics and no tracking, and it does not use your location, contacts, camera or microphone.

If this policy changes, the new version will be posted on this page.

Questions: <your support email>
```

Replace `<your support email>` before publishing, and add the date you post it.
