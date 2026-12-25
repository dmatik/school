This is the Expo/React Native app for iOS, Android **and Web** (the web export is served by `server/`). Prioritize mobile-first patterns, performance, and cross-platform compatibility. Project-wide rules are in [`../AGENTS.md`](../AGENTS.md).

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

This project uses npm. Run these from `app/`:

```bash
npx expo install <package>  # ALWAYS use instead of npm add — resolves SDK-compatible versions
npm run start               # dev-client bundler
npm run web:dev             # Expo Web against the local server on port 3001
npm run lint                # eslint
npm run typecheck           # tsc --noEmit
npm test                    # Jest (jest-expo)
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck and tests before declaring any task done.

## Navigation

- **There is no router library.** Screens live in `src/screens/`; tabs are switched by state in `App.tsx` (`AppTab`).
- Do not add Expo Router or React Navigation, and do not create `src/app/`, unless the user asks for that migration.

## Building with EAS

Releases ship an over-the-air update with `eas update --branch production` (`.github/workflows/release.yml`). Native builds are made locally (`npm run ios`, `npm run android`, `npm run ios:ipa`); there is no `eas.json`. Run EAS CLI as `npx eas-cli@latest <command>`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
