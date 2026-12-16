# Margins

Quotes, lyrics and one-liners on your Android home screen. Everything stays on the phone.

## Install on your phone

Widgets and share-sheet saving need a real build; **Expo Go won't run them**.

```bash
npm install
npx eas-cli@latest login                                  # free Expo account
npx eas-cli@latest build -p android --profile preview     # gives you an APK link
```

Open the link on the phone and install. To develop with live reload, build with
`--profile development` instead and run `npm start`.
With Android Studio installed, `npm run android` also works.

## Check on the phone first

- [ ] Widgets of all three sizes can be added, and the settings screen opens
- [ ] Heart and next work with the app closed
- [ ] Custom fonts show on the widget
- [ ] Sharing selected text saves it and returns you to the app you were in
- [ ] Sharing or choosing a screenshot reads its text
- [ ] "Show on widget now", backup export and import
- [ ] A scheduled shuffle happens with the phone idle (Android may delay it)

## Commands

`npm run typecheck` · `npm test`

## Where things are

| Path | What |
| --- | --- |
| `src/lib/core.ts` | Shuffle, schedules, share parsing, backup rules (tested) |
| `src/widgets/` | Widget drawing, tap actions, settings |
| `src/app/` | Screens |
| `src/ui/` | Glass components and icons |
| `assets/art/` | Illustrations |

## Behaviour to know

- The share screen is Margins opening briefly, not a floating sheet over the other app.
- Android doesn't say which app shared text, so the type is a guess you can change.
- Scheduled updates run about every 30 minutes at best.
- Real blur shows in the app on Android 12+. Widgets imitate glass with gradients and a light edge.
