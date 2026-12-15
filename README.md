# Bengal Gas Monitor Issuance

Android tablet app (Expo / React Native) that digitizes Bengal Crane & Rigging’s **4Gas Monitor Issuance Log**.

## Features

- **Home** — BENGAL wordmark, ISSUE / RETURN / LOGS, Settings gear
- **Issue** — asset # (NFC or type), date, location, optional job # / project, **RECEIVED BY** (staff) & **ISSUED TO** (person), ISSUED TO signature
- **Return** — asset autocomplete, open-issue lookup, damage Y/N, comments, RECEIVED BY (staff), ISSUED TO signature
- **Logs** — Issued | Returned tabs, expandable filters, Excel / PDF export (filtered, selected, or all in tab)
- **Settings** — manage assets, RECEIVED BY, ISSUED TO, projects (growing offline memory)
- **NFC** — chips store a number only; scan fills Asset ID
- Offline-first local SQLite on the tablet

## Develop

```bash
npm install
npx expo start
```

Web preview (UI only; NFC requires a device build):

```bash
npx expo start --web
```

Typecheck:

```bash
npm run typecheck
```

## Produce an Android APK (EAS)

1. Install EAS CLI and log in:

```bash
npm install -g eas-cli
eas login
```

2. Create / link an EAS project (updates `app.json` `extra.eas.projectId`):

```bash
eas init
```

3. Build a preview APK for tablets:

```bash
eas build --platform android --profile preview
```

Profiles are defined in `eas.json`:

| Profile | Output |
| --- | --- |
| `development` | Dev client APK |
| `preview` | Internal distribute APK |
| `production` | Production APK |

4. Download the APK from the Expo dashboard and sideload onto the Android tablet.

NFC requires a **development or production build** (not Expo Go), because `react-native-nfc-manager` is a native module.

## Stack

- Expo SDK 58 + Expo Router
- `expo-sqlite`, `expo-print`, `expo-sharing`, `xlsx`
- `react-native-nfc-manager`
- Accent `#F78429` glass UI
