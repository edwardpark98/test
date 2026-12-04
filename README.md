# License to Pill

Your medicines and physio exercises, on time. A native Expo app with reminders scheduled on the phone itself, and label scanning that fills in new entries for you.

## What it does

- **Today**: how many doses are done, what's due now, and what's later today, with big Take, Skip and Log buttons. "Take all" when several are due together; Undo on every action.
- **My plan**: each medicine and exercise with its strength, times and course. Tap one to change or remove it. Finished courses move to their own section.
- **History**: done percentage for the last 7 and 14 days, a 14-day chart and every dose you logged.
- **Settings**: your name, reminders, backup and restore, and erase.

### Adding with the camera

Tap **Add**, choose a medicine or an exercise, then **Scan the box or label** (or pick a photo you already took).

- The text is read **on the phone** (Apple Vision on iPhone, Google ML Kit on Android). Photos are never uploaded.
- For medicines it recognises the name (including common brand names such as Nurofen or Calpol), strength, form, how much and how often ("take TWO tablets FOUR times a day"), course length and label notes such as "with food".
- For physio sheets it recognises about 40 common exercises and their aliases, plus sets, reps and sessions a day.
- Everything lands in the normal form to check before saving. If the name isn't recognised, the other prominent words on the photo are offered as one-tap choices.
- Scanning needs the installed app (AltStore or EAS build). In Expo Go the option shows as unavailable and you type the name instead.

### Reminders

Reminders are local notifications that the phone schedules itself, so they arrive with the app closed and the phone offline.

- One notification per dose time. Doses due at the same time share one notification.
- Each notification has **Taken**, **Snooze 10 min** and **Skip** buttons. A physio session has **Done**.
- Dose times **repeat weekly**, so reminders keep coming even if you never open the app. A time switches to a one-off reminder when it changes within the week (a course ending or starting).
- If you don't log a dose, a **"Still due"** follow-up arrives 30 minutes later, for doses in the next 24 hours. You can turn this off in Settings.
- Logging a dose early cancels today's reminder for it.
- On iPhone, reminders are **Time Sensitive**, so they come through Focus modes. This needs a real build; Expo Go can't do it.
- No reminders are scheduled while the sample plan is showing.
- iOS allows at most 64 waiting notifications per app. A plan with more than about 8 dose times a day can't fit weekly repeats, so License to Pill schedules as many days ahead as fit and ends with a reminder to open the app.
- Today shows a red banner whenever reminders are off, or (on Android) when they may arrive late. On Android 14 and later, allow **Alarms & reminders** for License to Pill so they arrive on the minute.

Your data stays on the phone, in the same format as the web app's backup. A backup from the web version can be restored here (Settings → Restore).

## Run it on your phone

### Quick try: Expo Go (no account needed)

1. Install **Expo Go** from the App Store or Play Store.
2. On a computer with Node 20 or later:
   ```sh
   npm install
   npx expo start
   ```
3. Scan the QR code with the iPhone camera, or from inside Expo Go on Android.

Local reminders work in Expo Go. Reminders are tied to Expo Go rather than License to Pill, though, and the app shows Expo Go's icon. For everyday use, install a real build.

### Install as its own app with a free Apple ID (AltStore)

Build the `.ipa` with the **Build iPhone app (AltStore)** GitHub Action (or `npm run build:ipa` on a Mac with the latest Xcode) and install it through AltStore. It needs renewing weekly from a Mac running AltServer. Full steps: [docs/ALTSTORE.md](docs/ALTSTORE.md).

### Install as its own app (EAS Build)

```sh
npm install -g eas-cli
eas login
eas init                                     # links the project to your Expo account
eas build --profile preview --platform android   # gives you an .apk to install directly
eas build --profile preview --platform ios       # needs an Apple Developer account
```

- **Android**: open the build link on your phone, download the APK and install it. A free Expo account is enough.
- **iPhone**: needs an Apple Developer Program membership ($99/year). Run `eas device:create` first to register your phone, then build. Alternatively, `eas build --profile production --platform ios --auto-submit` sends the app to TestFlight.

## Development

```sh
npx expo start        # dev server
npm run typecheck     # typecheck
npm run lint          # lint
npm test              # reminder planner and label scanning tests
```

| Path | What it is |
| --- | --- |
| `App.tsx` | App state, tab bar, toasts, notification button handling |
| `src/scan.ts` | Turns text read from a photo into a suggested medicine or exercise (tested in `__tests__/scan.test.ts`) |
| `modules/text-recognizer` | Local Expo module: on-device text recognition (Swift + Vision, Kotlin + ML Kit) |
| `src/lib.ts` | Data model, storage, schedule logic (ported from the web app) |
| `src/notify.ts` | Reminder scheduling, notification categories and permissions |
| `src/screens.tsx` | Today, My plan, History and Settings screens |
| `src/sheets.tsx` | Add/edit flow with scanning, exercise log, reminders explainer and restore |

License to Pill shows the schedule you enter, reminds you, and records what you did. It does not recommend or change treatment.
