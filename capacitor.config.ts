import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.saku.finance',
  appName: 'Saku',
  webDir: 'dist',
  backgroundColor: '#0E1109',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 450,
      launchAutoHide: false,
      backgroundColor: '#0E1109',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0E1109',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_saku',
      iconColor: '#D2FC2B',
      sound: 'default',
    },
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
