# Bengal Gas Monitor Log

An Android tablet app that replaces the paper **4-Gas Monitor Issuance Log**.
Sign monitors out, check them back in, and export the log to Excel or PDF.
Everything is stored on the tablet and works without internet.

## Install on the tablet

1. On the tablet, open **https://github.com/ocelotshark/bengal-gas-monitor/releases/latest**
2. Tap the `.apk` file to download it, then tap **Install**.
   The first time, Android asks you to allow installs from the browser. Allow it.
3. To update later, do the same thing. Your records are kept.

A new APK is built automatically every time code is pushed to GitHub
(about 15 minutes). Progress is on the repository's **Actions** tab.

## What it does

| Screen | |
| --- | --- |
| **Home** | Big **Issue** / **Return** buttons, today's numbers, and every monitor that's out right now. Tap one to return it. |
| **Issue** | Asset # (tap the monitor's NFC tag to the tablet, or type it), date, location, job #, project, who it's issued to + their signature, who issued it. Warns if the monitor is already out. |
| **Return** | Scan, type, or tap the monitor. Shows who has it. Damaged yes/no (damage requires a description), who returned it + signature, who received it. |
| **Log** | Search everything, filter by Out / Returned / date range / damaged, select records, export to **Excel** or **PDF** (PDF includes signatures). Tap a record for full details. |
| **Settings** | Edit the saved lists (staff, crew, monitors, locations, projects) and the "overdue" threshold. |

Names, locations, and asset numbers are remembered as you use the app and
suggested next time, most-used first. The staff name is remembered per tablet.

**NFC tags** just need the asset number written on them as a plain text record
(any NFC writer app can do this).

## For developers

Built with Expo (React Native) + SQLite.

```bash
npm install
npx expo start --web     # preview in a browser (no NFC)
npx tsc --noEmit         # typecheck
```

The APK is built by `.github/workflows/android-apk.yml` (`expo prebuild` + Gradle).
Builds are signed with `signing/release.keystore` so updates install over each other.
That key is public in this repo; to use a private one, set the repository secret
`ANDROID_KEYSTORE_BASE64` (store/key password `android`, alias `androiddebugkey`).
Switching keys means uninstalling the app once, which erases its data, so export the log first.

Code layout: screens in `src/app`, UI pieces in `src/components`, database in `src/db`,
export/NFC/signature helpers in `src/lib`.
