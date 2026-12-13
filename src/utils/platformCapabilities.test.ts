import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCapacitorPlatformName,
  getNativeFeatureStatus,
  getWebUnavailableMessage,
  isNativeCapacitorApp,
} from './platformCapabilities';

test('defaults cleanly to web-browser when running outside Capacitor native shell', () => {
  assert.equal(isNativeCapacitorApp(), false);
  assert.equal(getCapacitorPlatformName(), 'web');

  const widgetStatus = getNativeFeatureStatus('home_widget');
  assert.equal(widgetStatus.available, false);
  assert.equal(widgetStatus.runtime, 'web-browser');
  assert.match(widgetStatus.unavailableMessageId, /Maaf, fitur ini tidak tersedia di web/i);

  const nfcStatus = getNativeFeatureStatus('nfc_emoney');
  assert.equal(nfcStatus.available, false);
  assert.match(nfcStatus.unavailableMessageId, /Maaf, fitur ini tidak tersedia di web/i);

  const bioStatus = getNativeFeatureStatus('biometric_hardware');
  assert.equal(bioStatus.available, false);

  const notifStatus = getNativeFeatureStatus('notification_listener');
  assert.equal(notifStatus.available, false);
});

test('enables native Android hardware features when Capacitor reports android platform', () => {
  const prevWin = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    Capacitor: {
      isNativePlatform: () => true,
      getPlatform: () => 'android',
    },
  };

  try {
    assert.equal(isNativeCapacitorApp(), true);
    assert.equal(getCapacitorPlatformName(), 'android');
    assert.equal(getNativeFeatureStatus('home_widget').available, true);
    assert.equal(getNativeFeatureStatus('nfc_emoney').available, true);
    assert.equal(getNativeFeatureStatus('biometric_hardware').available, true);
    assert.equal(getNativeFeatureStatus('notification_listener').available, true);
    assert.equal(getNativeFeatureStatus('quick_tile').available, true);
  } finally {
    (globalThis as { window?: unknown }).window = prevWin;
  }
});

test('getWebUnavailableMessage returns clear Indonesian and English messages', () => {
  assert.match(getWebUnavailableMessage('home_widget', 'Indonesia'), /Maaf, fitur ini tidak tersedia di web/i);
  assert.match(getWebUnavailableMessage('home_widget', 'English'), /not available on the web/i);
});
