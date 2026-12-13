# Saku — Architecture Overview

## Directory Structure

- `src/App.tsx`: Root application shell, lazy-loaded modals/views, auth & app-lock gate, and Capacitor native shell hooks.
- `src/hooks/usePrototypeFinance.ts`: Central finance state store managing local Guest mode, Demo mode, Firebase Auth session, Firestore live sync, and CRUD actions.
- `src/services/`:
  - `firebaseSync.ts`: Firestore read/write batching, real-time `onSnapshot` subscriptions, and error context reporting.
  - `sakuAi.ts`: Client wrapper for `/api/ai/*` endpoints (supports `VITE_API_BASE_URL` for Capacitor Android builds).
  - `marketRates.ts`: Currency & gold rates fetcher with server cache + CORS fallback.
  - `localNotifications.ts`: H-1 recurring bill scheduler via `@capacitor/local-notifications` + web fallback.
  - `biometricAuth.ts`: Native biometric prompt (`@capgo/capacitor-native-biometric`) + PIN/Pattern storage.
  - `nativeShell.ts`: Capacitor Android `StatusBar`, `SplashScreen`, and hardware back-button handler.
- `src/components/`: Modular UI divided into `auth/`, `dashboard/`, `layout/`, `modals/`, `onboarding/`, `shared/`, `views/`, and `wallets/`.
- `src/utils/`: Pure business logic & unit-tested helpers (`*.test.ts`) for calculations, filtering, forecasting, split bills, wallet stacking, themes, and platform capabilities.
- `api/` & `server.ts`: Express dev/prod server and Vercel-compatible serverless handlers for Gemini AI & live market rates (including Capacitor CORS support).
- `android/` & `capacitor.config.ts`: Capacitor 8 Android native wrapper (`com.saku.finance`).
- `.github/workflows/android-apk.yml`: Automated CI pipeline building `Saku-Android-Debug-APK`.
