/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "saku-logo.png",
    "revision": "80e373a015671271d776becd2c563c1d"
  }, {
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "2c83c4e9229a87cbfb57da08b87b1168"
  }, {
    "url": "pwa-512x512.png",
    "revision": "174b19768fe525869e51b9f8644e8013"
  }, {
    "url": "pwa-192x192.png",
    "revision": "ebbed41c6a9e3937d47b9355c7ecd67b"
  }, {
    "url": "index.html",
    "revision": "e68cbe031c4fbf6202e089620c094dd7"
  }, {
    "url": "icon.svg",
    "revision": "420b09b02b6acfd74c61b7a66cdcc33b"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "72df1f615c4cfa2322b69cff81889aff"
  }, {
    "url": "assets/widgets-DKvyeenp.js",
    "revision": null
  }, {
    "url": "assets/vendor-react-jqouxtDX.js",
    "revision": null
  }, {
    "url": "assets/vendor-motion-D2q3mahZ.js",
    "revision": null
  }, {
    "url": "assets/vendor-icons-wV0a6eit.js",
    "revision": null
  }, {
    "url": "assets/vendor-firebase-BTyfhxTJ.js",
    "revision": null
  }, {
    "url": "assets/vendor-capacitor-PuhjQ9Dr.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-DoHqwKmD.js",
    "revision": null
  }, {
    "url": "assets/reportExport-DQkZc0vy.js",
    "revision": null
  }, {
    "url": "assets/recurringReminders-OMrFFsUU.js",
    "revision": null
  }, {
    "url": "assets/mockFinance-CPiB3mR8.js",
    "revision": null
  }, {
    "url": "assets/index-DzEsGNzj.js",
    "revision": null
  }, {
    "url": "assets/index-CblhMUuF.css",
    "revision": null
  }, {
    "url": "assets/formatters-B3Rl5Uuj.js",
    "revision": null
  }, {
    "url": "assets/featureInsights-DrX8Q9Mu.js",
    "revision": null
  }, {
    "url": "assets/datePicker-BFltU7y8.js",
    "revision": null
  }, {
    "url": "assets/WidgetsModal-CHMKDRjN.js",
    "revision": null
  }, {
    "url": "assets/WalletFormModal-DOAYrlG8.js",
    "revision": null
  }, {
    "url": "assets/TransactionFormModal-CV63U6ya.js",
    "revision": null
  }, {
    "url": "assets/TransactionDetailModal-CZNSk934.js",
    "revision": null
  }, {
    "url": "assets/TargetsView--89SFeds.js",
    "revision": null
  }, {
    "url": "assets/SubscriptionsView-BNW0e8hf.js",
    "revision": null
  }, {
    "url": "assets/StreakModal-D3He7P-i.js",
    "revision": null
  }, {
    "url": "assets/SplitBillModal-GTxApNwK.js",
    "revision": null
  }, {
    "url": "assets/ShortcutManagerModal-Cple88CO.js",
    "revision": null
  }, {
    "url": "assets/ShareReportModal-BXwSJf42.js",
    "revision": null
  }, {
    "url": "assets/SettingsView-CtX955-a.js",
    "revision": null
  }, {
    "url": "assets/SettingsFullModalShell-CzAhHAAO.js",
    "revision": null
  }, {
    "url": "assets/SavvyChatModal-IeuuaJTs.js",
    "revision": null
  }, {
    "url": "assets/ProfileView-BCDKqaKQ.js",
    "revision": null
  }, {
    "url": "assets/PixelDragonMascot-DebQ_d9y.js",
    "revision": null
  }, {
    "url": "assets/PatternPad-B3BtKT-u.js",
    "revision": null
  }, {
    "url": "assets/OnboardingScreen-BbRGb8LO.js",
    "revision": null
  }, {
    "url": "assets/NotificationsInboxModal-C2vK3But.js",
    "revision": null
  }, {
    "url": "assets/NotificationSettingsModal-CR-29Q1b.js",
    "revision": null
  }, {
    "url": "assets/NotificationCaptureModal-BJhETHR5.js",
    "revision": null
  }, {
    "url": "assets/MoreView-D6PPVzKy.js",
    "revision": null
  }, {
    "url": "assets/MoreFeatureFrame-BxzwN44b.js",
    "revision": null
  }, {
    "url": "assets/LoginScreen-CvLPY7ad.js",
    "revision": null
  }, {
    "url": "assets/EmptyAccountSetupModal-C8isq-85.js",
    "revision": null
  }, {
    "url": "assets/EmoneyScanModal-jf0bWATe.js",
    "revision": null
  }, {
    "url": "assets/DebtsView-D56_HZ0h.js",
    "revision": null
  }, {
    "url": "assets/CardPhotoCropModal-C-n2mHhz.js",
    "revision": null
  }, {
    "url": "assets/CardDesignPickerModal-DtCa-tE7.js",
    "revision": null
  }, {
    "url": "assets/CalendarView-I33UFV7H.js",
    "revision": null
  }, {
    "url": "assets/BudgetingView-CH96yPvM.js",
    "revision": null
  }, {
    "url": "assets/BottomSelectModal-DXZ7GHU1.js",
    "revision": null
  }, {
    "url": "assets/BiometricLockScreen-BYBC92TA.js",
    "revision": null
  }, {
    "url": "assets/AssetsView-MwCCB7gA.js",
    "revision": null
  }, {
    "url": "assets/AnalyticsView-D6rKHJXd.js",
    "revision": null
  }, {
    "url": "assets/AccountBindModal-BNFKFm37.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "72df1f615c4cfa2322b69cff81889aff"
  }, {
    "url": "icon.svg",
    "revision": "420b09b02b6acfd74c61b7a66cdcc33b"
  }, {
    "url": "pwa-192x192.png",
    "revision": "ebbed41c6a9e3937d47b9355c7ecd67b"
  }, {
    "url": "pwa-512x512.png",
    "revision": "174b19768fe525869e51b9f8644e8013"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "2c83c4e9229a87cbfb57da08b87b1168"
  }, {
    "url": "saku-logo.png",
    "revision": "80e373a015671271d776becd2c563c1d"
  }, {
    "url": "manifest.webmanifest",
    "revision": "c6c6cda7d7d5107cdd618d5363ba572c"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
