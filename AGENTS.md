This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Structure

- License to Pill (formerly PillTime) is a single-screen app with its own tab bar (Today, My plan, History, Settings) held in `App.tsx` state. It does not use Expo Router. The look is light and plain: system font, colours in `src/theme.ts`, shared controls in `src/ui.tsx`.
- Label scanning: `modules/text-recognizer` is a local Expo module (iOS Vision, Android ML Kit) that returns text lines from a photo; it is `null` in Expo Go, so check `SCANNER_AVAILABLE`. `src/scan.ts` turns lines into form values and is tested in `__tests__/scan.test.ts`. Native changes need a new build, not Expo Go.
- Reminders live in `src/notify.ts`. `planReminders` is pure and tested in `__tests__/notify.test.ts`: dose times become weekly repeating notifications (one-offs where the plan changes within a week), with a fallback window mode when the iOS 64-pending limit is hit. Run `npm test` after changing it.
- The stored data shape in `src/lib.ts` (storage key `pilltime.v1`) matches the original web app's backup format. Keep it compatible; don't rename the key, slug (`pilltime`) or bundle id, or existing installs lose their data and Expo link.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
