# DiWHY — Offline DIY Calculators

<p align="center">
  <img src="assets/banner.png" alt="DiWHY banner" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/oleh11/diwhy/releases/latest"><img src="https://img.shields.io/github/v/release/oleh11/diwhy?style=for-the-badge&color=111111&logo=android&logoColor=white&label=Release" alt="Release" /></a>
  <a href="https://github.com/oleh11/diwhy/releases"><img src="https://img.shields.io/github/downloads/oleh11/diwhy/total?style=for-the-badge&color=111111&label=Downloads" alt="Downloads" /></a>
  <a href="https://github.com/oleh11/diwhy/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-white?style=for-the-badge" alt="License" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" /></a>
  <a href="https://capacitorjs.com/"><img src="https://img.shields.io/badge/Capacitor-8-119EFF?style=for-the-badge&logo=capacitor&logoColor=white" alt="Capacitor" /></a>
</p>

---

## 📱 App Preview

<p align="center">
  <img src="assets/screens/1-pipe-cut.png" width="24%" alt="Pipe cut" />
  <img src="assets/screens/2-pipe-repair.png" width="24%" alt="Pipe repair" />
  <img src="assets/screens/3-wire-gauge.png" width="24%" alt="Wire gauge" />
  <img src="assets/screens/4-stairs.png" width="24%" alt="Stairs" />
</p>
<p align="center">
  <img src="assets/screens/5-deck.png" width="24%" alt="Deck" />
  <img src="assets/screens/6-fence.png" width="24%" alt="Fence" />
  <img src="assets/screens/7-paint-light.png" width="24%" alt="Paint, light theme" />
  <img src="assets/screens/8-tile.png" width="24%" alt="Tile" />
</p>

---

## 📥 Download & Install

| Source | Link |
| --- | --- |
| **Direct APK** | [**Download the latest DiWHY.apk**](https://github.com/oleh11/diwhy/releases/latest/download/DiWHY.apk) |
| **Obtainium** (auto-updates from GitHub) | [**Add to Obtainium**](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/oleh11/diwhy) |
| **F-Droid** | Not submitted yet |

> **Sideloading:** allow *"Install from this source"* when Android asks. The app needs no permissions and never goes online. See the [privacy policy](PRIVACY_POLICY.md).

---

Offline calculators for DIYers, as an Android app. Measure twice.

Pick from dropdowns, type only the measurements you have, and get the answer with a diagram that redraws as you
change your choices.

## Calculators

- **Pipe cut:** cut length of copper pipe between two Viega ProPress fittings. Choose pipe size, the fitting at each
  end (90° and 45° elbows, couplings with a center stop or slip couplings, reducers, reducing elbows, tees in the run
  or branch) and the center-to-center distance. It also shows the insertion depth to mark on the pipe.
- **Pipe repair:** length of the new piece when cutting out a damaged section, using two slip couplings. You measure
  the gap between the cut ends.
- **Pipe plan:** drag points on a grid with your finger to lay out a pipe route, then tap a point or pipe to add
  valves, caps, tees and bends. Fittings are worked out from how the pipes meet, and a parts list (pipe lengths,
  elbows, tees, valves, caps, couplings) updates as you move things. Has undo and a 45° snap. You can also pick a photo of the wall or room, set its scale from something you
  can measure, and trace the pipe over it; the photo stays on your phone. Plans can be saved
  under a name and opened again later, and exported to a PDF.
- **Wire gauge:** smallest AWG for a load, voltage, distance and allowed voltage drop, checked against NEC 310.16
  ampacity (75 °C column). Copper or aluminum, with a 125% option for continuous loads. Small wire is also held to the 15, 20 and 30 A
  breaker limits of NEC 240.4(D).
- **Paint:** gallons for a room, minus doors and windows, with optional ceiling and number of coats.
- **Tile:** tile and box counts for an area, with waste and a diagram that shades the cut tiles.
- **Drywall:** sheets for the walls and optional ceiling, counted from a real layout with staggered joints, hung over
  doors and windows, with a diagram of the wall.
- **Concrete:** cubic yards and bag counts for a slab or footing, with waste.
- **Stairs:** risers, treads, run and stringer length from the floor-to-floor rise, checked against the US residential
  code limits (7-3/4 in riser, 10 in tread) and the 2 x riser + tread comfort rule. A zoomable, to-scale stringer drawing shows the cut details: first riser,
  riser and tread, slope angle, throat and the board length to buy.
- **Lumber:** board feet from rough thickness, width, length and count, with waste.
- **Deck:** boards, joists and screws for the decking, from board width, gap, stock length and joist spacing.
- **Fence:** posts, rails, pickets and post concrete for a run.
- **Patio:** a build plan for pavers on a compacted base, a concrete slab or gravel: excavation depth, base, sand bed,
  edge restraint (base depth set by your winter climate and soil), a 1/8 in per ft drainage slope, a materials list (stone, sand, pavers, joint sand, concrete, forms) and ordered
  steps, with a to-scale cross-section. Typical depths only; local frost depth and code vary.

Every calculator can switch between imperial and metric (Settings), remembers your last values, and has a
**Share result** button. The theme is dark, light or follows the phone. Long-pressing the app icon gives shortcuts
to Pipe cut, Wire gauge, Paint and Concrete.

## Data sources and accuracy

Fitting dimensions come from Viega's *SM-PP 0926 ProPress Systems* submittal (Dimensional Documents: models 2915,
2915.2, 2915.3, 2916, 2916.3, 2918, 2926) and the ProPress minimum insertion depth chart. They are copied here as facts
for the calculator; check the current Viega literature before relying on them. Other brands differ.

`npm test` cross-checks every table value against the insertion-depth chart. A few tee ports whose printed values
disagree with the fitting's own overall length (six alternate-drawing tees and one value on tee 79660) fall back to
overall length minus insertion depth, and the app flags them on screen. See `src/data/propress.ts` for the rules.

These are planning estimates. Electrical results in particular depend on local code, breaker size, temperature and
bundling, so have a licensed electrician check mains and panel work.

## Build

Requires Node 20+ and, for the Android build, the Android SDK and a JDK.

```
npm install
npm test            # calculator and data checks
npm run build       # type-check and build the web app into dist/
npx cap sync android
cd android
./gradlew assembleDebug
```

For a signed release, put your keystore details in a git-ignored `android/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`) and run `./gradlew bundleRelease assembleRelease`.

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Add your own
`android/local.properties` with `sdk.dir=...` if Gradle can't find the SDK.

`icon/render.cjs` regenerates the launcher icons from `icon/glyph.txt` using an installed Chrome or Edge.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).
