import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSakuDeepLink } from './deepLinks';

test('parses custom saku:// deep links into structured app actions', () => {
  assert.deepEqual(parseSakuDeepLink('saku://add'), { type: 'add_transaction' });
  assert.deepEqual(parseSakuDeepLink('saku://catat?source=tile'), { type: 'add_transaction' });
  assert.deepEqual(parseSakuDeepLink('saku://transaction'), { type: 'add_transaction' });

  assert.deepEqual(parseSakuDeepLink('saku://emoney'), { type: 'open_emoney' });
  assert.deepEqual(parseSakuDeepLink('saku://nfc'), { type: 'open_emoney' });

  assert.deepEqual(parseSakuDeepLink('saku://kira'), { type: 'open_kira' });
  assert.deepEqual(parseSakuDeepLink('saku://ai'), { type: 'open_kira' });

  assert.deepEqual(parseSakuDeepLink('saku://subscriptions'), {
    type: 'navigate',
    tab: 'more',
    moreSection: 'subscriptions',
  });
  assert.deepEqual(parseSakuDeepLink('saku://budgeting'), {
    type: 'navigate',
    tab: 'more',
    moreSection: 'budgeting',
  });
  assert.deepEqual(parseSakuDeepLink('saku://settings'), {
    type: 'navigate',
    tab: 'more',
    moreSection: 'settings',
  });
  assert.deepEqual(parseSakuDeepLink('saku://wallets'), {
    type: 'navigate',
    tab: 'wallets',
  });
  assert.deepEqual(parseSakuDeepLink('saku://analytics'), {
    type: 'navigate',
    tab: 'analytics',
  });
  assert.deepEqual(parseSakuDeepLink('saku://home'), {
    type: 'navigate',
    tab: 'home',
  });
});

test('returns null for empty or unknown deep link targets', () => {
  assert.equal(parseSakuDeepLink(''), null);
  assert.equal(parseSakuDeepLink(null), null);
  assert.equal(parseSakuDeepLink(undefined), null);
  assert.equal(parseSakuDeepLink('saku://unknown-route'), null);
});
