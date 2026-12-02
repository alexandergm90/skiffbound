# Releasing Skiffbound to TestFlight and the App Store

The iOS build runs on Expo's cloud build service (EAS), so no Mac is needed. Never rename the bundle ID
`games.charged.skiffbound`, the product IDs below or the save key `saltwater-days.v1`.

## 1. One-time setup

1. An **Apple Developer Program** membership (paid, 99 USD a year) on your Apple Account.
2. In **App Store Connect → Business**, accept the **Paid Apps agreement** and fill in banking and tax.
   In-app purchases do not load, even in TestFlight, until this agreement is active.
3. A free **Expo account** at expo.dev, then on this PC:

   ```powershell
   npm install -g eas-cli
   ```

   ```powershell
   eas login
   ```

## 2. Create the app record

In **App Store Connect → Apps → +**, create a new iOS app:

| Field | Value |
|---|---|
| Name | Skiffbound (must be unique on the App Store; pick another if taken) |
| Bundle ID | `games.charged.skiffbound` (register it first under Certificates, Identifiers & Profiles if it is not listed; EAS can also register it in step 4) |
| SKU | any private code, e.g. `skiffbound-ios` |
| Primary language | English |

## 3. Create the in-app purchases

In the app record, under **Monetization → In-App Purchases**, add these five products with exactly these IDs:

| Product ID | Type | Name in the game |
|---|---|---|
| `games.charged.skiffbound.decklocker` | Non-Consumable | Deck Locker |
| `games.charged.skiffbound.kelpreach` | Non-Consumable | Kelp Reach map pack |
| `games.charged.skiffbound.coins.small` | Consumable | Purse of coins (500) |
| `games.charged.skiffbound.coins.medium` | Consumable | Chest of coins (1,500) |
| `games.charged.skiffbound.coins.large` | Consumable | Strongbox of coins (4,000) |

Each one needs a price, a display name and description, and a review screenshot (a phone screenshot of the
Harbor Shop works). They show as **Ready to Submit** once complete. Prices come from App Store Connect; the game
reads them at runtime.

## 4. Build and upload to TestFlight

From this folder:

```powershell
eas build --platform ios --profile production
```

The first run asks you to sign in with your Apple Account and offers to create the distribution certificate and
provisioning profile for you: answer yes. The build takes roughly 15 to 30 minutes in the cloud. Then:

```powershell
eas submit --platform ios --latest
```

The build appears under **TestFlight** in App Store Connect after Apple finishes processing it (usually 10 to 30
minutes). Add yourself as an internal tester and install it with the TestFlight app on your iPhone.
`eas.json` bumps the build number automatically on every build; the marketing version is `1.0.0` in `app.json`.

## 5. What to test on TestFlight

- [ ] The game launches offline, and sound stops when you leave the app and resumes when you return.
- [ ] Haptics feel right on casts, bites and catches.
- [ ] The Harbor Shop shows real prices for all five products (not "Checking price…").
- [ ] Buying each product works with a **sandbox** Apple Account (Settings → App Store → Sandbox Account).
      TestFlight purchases are free and never charged.
- [ ] The Kelp Reach charter appears at the pier right after buying the map pack.
- [ ] The Deck Locker adds two catch slots.
- [ ] Coin packs add the right number of coins exactly once.
- [ ] **Restore purchases** brings back the Deck Locker and the map pack after deleting and reinstalling the app.
- [ ] No "Preview · test builds only" buttons and no developer menu appear.

## 6. Submitting for review

In the app record, fill in:

- **App Privacy**: the game collects no data (saves stay on the device and purchases go through Apple).
- **Age rating** questionnaire, **category** (Games → Casual or Simulation), description, keywords,
  support URL and a privacy policy URL.
- **Screenshots** for the 6.9-inch iPhone size (1320 × 2868 or 1290 × 2796).
- Attach the five in-app purchases to the version: the first purchases must be submitted together with the app.

Then choose the TestFlight build for the version and submit for review.
