# Saku — Project Status

## Current Phase: Full-Stack Web, Firebase Sync & Capacitor Android Packaging

### Completed
- **Core Personal Finance UI**: Duotone, Dark, and Light themes (`HeaderBar`, `BalanceHero`, `HomeShortcuts`, `InsightCarousel`, `TransactionSheet`, `FloatingNav`, `WalletTransitionStage`), interactive Wallet deck CRUD with custom/bank/e-wallet card presets & photo cropper, **Credit Card (`Kartu Kredit`) wallets** (limit tracking, statement cutoff & due dates, signed debt accounting, 1-tap bill payment transfer, calendar/notification/widget/Kira AI integration), multi-tab `AnalyticsView`, and `MoreView` hub (Budgeting, Rutin/Langganan, Target Tabungan, Hutang & Piutang, Aset & Kekayaan Bersih, Kalender Transaksi, e-Money NFC preview, Profile & Badges).
- **Centralized Settings & Full-Screen Modals**: Unified `SettingsView` hub with full-screen modal architecture (`SettingsFullModalShell`) covering App Lock (Biometric/PIN/Pattern), Widgets preview & native capability checks, Notification settings, Bank/e-Wallet Notification Capture, Language, Accent & Theme customization, Data Export/Import, and App Guide.
- **Transaction Entry & Split Bill UX**: Calculator operator toggle, date/time picker, discard confirmation, top action toast with `"Urungkan"`, daily streak tracker, and `SplitBillModal` with proportional extras + automatic `hutang`/`piutang` recording.
- **Server-Side Gemini AI (`server.ts` & `api/`)**: Fast free-tier transaction parsing (`gemini-3.5-flash-lite` + `gemini-4-hydrogen` fallback), voice transcription, receipt OCR scanning, smart budget forecast insights, and **Kira / Savvy AI** assistant with function calling.
- **Firebase Auth & Cloud Firestore**: Google Sign-In, Guest local mode with conflict-aware account binding, real-time Firestore sync (`firebaseSync.ts`), and hardened `firestore.rules`.
- **Capacitor Android Native Packaging & Custom Java Plugins**:
  - Hardened `capacitor.config.ts`, `AndroidManifest.xml`, `styles.xml`, `strings.xml`, and `file_paths.xml` for `com.saku.finance` (v1.2.0 / `versionCode 2`) with `usesCleartextTraffic="false"`, `adjustResize` + `interactive-widget=resizes-content`, safe-area aware theming, and `saku://` deep-link intent filters.
  - Added custom native Java plugins & Android components in `android/app/src/main/java/com/saku/finance/`:
    - `SakuNfcPlugin` for foreground NFC tag discovery (UID + ISO-DEP Mandiri probe + hardware/settings check).
    - `SakuWidgetProvider` & `SakuWidgetPlugin` for Dark/Light Android home screen summary widgets with `saku://add` quick action and API 26+ pin request.
    - `SakuQuickTileService` for Quick Settings tile launching `saku://add`.
    - `SakuNotificationListenerService` & `SakuNotifCapturePlugin` for allowlisted Indonesian bank/e-wallet notification capture with OTP/promo/failed filtering and `SharedPreferences` background queue drain.
    - `SakuFileSharePlugin` for native Android Share Sheet (`FileProvider`) and `MediaStore.Downloads` CSV/JSON/PNG report export.
  - Connected `src/services/nativeAndroidBridge.ts` and `src/services/nativeShell.ts` for deep links (`saku://`), app-resume widget/notification sync, hardware back handling, dynamic StatusBar sync, WebView `MediaRecorder` MIME fallback, and splash dismissal.
  - Excluded unused chat screenshot assets from `dist` / PWA precache (`~2.8 MB` PWA precache).
- **Performance & Mobile UX Optimizations**:
  - Removed unused legacy modules (`MoreFeatureViews.tsx`, `PinnedWidgetsStrip.tsx`), compressed 23 oversized card `.webp` assets (`2.7 MB -> 1.97 MB`), added Vite Rolldown vendor chunk splitting (`vendor-react`, `vendor-firebase`, `vendor-motion`, `vendor-icons`, `vendor-capacitor`), and lazy-loaded CSV export (`reportExport.ts`).
  - Parallelized Firestore cloud inspection (`inspectUserCloudAccount`), added per-UID cache-first startup & instant Guest Mode hydration while enforcing `appLockEnabled` security.
  - Added incremental 30-item pagination in `TransactionSheet`, native `@capacitor/haptics` tactile feedback, touch pull-to-refresh on Home, AI skeleton shimmers (`AnalyticsView`, `SavvyChatModal`), and stripped heavy full-screen blur from opaque modal scrims.
- **Automated APK Build Pipeline**: Added `.github/workflows/android-apk.yml` to run tests, TypeScript check, Vite build, Capacitor Android sync, and Gradle `assembleDebug` APK artifact upload on GitHub Actions.
- **Verification**: Unit test suite across `src/utils/*.test.ts`, clean TypeScript compilation, ESLint check, and Vite + Capacitor Android sync.

### Optional Future Enhancements
- Release keystore signing configuration when publishing to Google Play Store.
- Bank SAM / proprietary applet key integration if partner agreements are added for encrypted e-Money balances.
