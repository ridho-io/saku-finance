import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BANK_INSTITUTIONS,
  DIGITAL_BANK_INSTITUTIONS,
  findRecommendedTemplatesForWallet,
  getCardTemplateById,
  searchCardTemplates,
  WALLET_CARD_TEMPLATES,
} from './cardTemplates';

test('card template catalog includes pure Indonesian bank card art and 1:1 local WebP assets', () => {
  const bankTemplates = WALLET_CARD_TEMPLATES.filter((t) => t.category === 'bank');
  assert.ok(bankTemplates.length >= 60, `expected >= 60 bank templates, got ${bankTemplates.length}`);

  const diskFiles = new Set(
    fs
      .readdirSync(path.resolve(process.cwd(), 'public/assets/cards'))
      .filter((f) => f.endsWith('.webp'))
  );
  const referencedFiles = new Set<string>();

  for (const tpl of WALLET_CARD_TEMPLATES) {
    if (tpl.category === 'bank') {
      assert.ok(tpl.imageUrl, `expected official imageUrl for bank template ${tpl.id}`);
    }
    if (tpl.imageUrl) {
      const assetPath = path.resolve(process.cwd(), 'public', tpl.imageUrl.replace(/^\//, ''));
      assert.ok(fs.existsSync(assetPath), `missing official card asset on disk: ${assetPath}`);
      referencedFiles.add(path.basename(tpl.imageUrl));
    }
  }

  assert.equal(
    referencedFiles.size,
    diskFiles.size,
    'every WebP file in public/assets/cards should be referenced 1:1'
  );

  assert.ok(searchCardTemplates('', 'bank', 'BCA').length >= 20);
  assert.ok(searchCardTemplates('', 'bank', 'Mandiri').length >= 24);
  assert.ok(searchCardTemplates('', 'bank', 'BRI').length >= 10);
  assert.ok(searchCardTemplates('', 'bank', 'BNI').length >= 1);
  assert.ok(searchCardTemplates('', 'bank', 'CIMB').length >= 2);
  assert.ok(searchCardTemplates('', 'bank', 'OCBC').length >= 2);
  assert.ok(searchCardTemplates('', 'bank', 'Danamon').length >= 1);
  assert.ok(searchCardTemplates('', 'bank', 'Maybank').length >= 1);
  assert.ok(searchCardTemplates('', 'bank', 'Bank Sampoerna').length >= 1);
  assert.ok(searchCardTemplates('', 'bank', 'DBS').length >= 1);
  assert.equal(BANK_INSTITUTIONS.length, 10);
});

test('legacy template aliases resolve cleanly to active card templates', () => {
  assert.equal(getCardTemplateById('mandiri-gold')?.id, 'mandiri-debit-gpn-gold');
  assert.equal(getCardTemplateById('bca-xpresi')?.id, 'bca-xpresi-blue');
  assert.equal(getCardTemplateById('bni-wondr')?.id, 'bni-emerald-infinite');
  assert.equal(getCardTemplateById('bri-britama')?.id, 'bri-easy-card');
  assert.equal(getCardTemplateById('bri-raya')?.id, 'bankraya-main');
  assert.equal(getCardTemplateById('btn-gold')?.id, 'default-saku');
});

test('smart recommendation matches wallet name tokens accurately (Cocok dengan "BCA")', () => {
  const bcaMatches = findRecommendedTemplatesForWallet('BCA Tahapan', 'BCA');
  assert.ok(bcaMatches.length >= 20);
  assert.ok(bcaMatches.some((t) => t.id === 'bca-black-visa'));
  assert.ok(bcaMatches.some((t) => t.id === 'bca-xpresi-dynawave'));
  assert.ok(!bcaMatches.some((t) => t.id === 'mandiri-debit-gpn-gold'));

  const mandiriMatches = findRecommendedTemplatesForWallet('Mandiri Debit Gold', 'Mandiri');
  assert.ok(mandiriMatches.length >= 24);
  assert.equal(mandiriMatches[0].institution, 'Mandiri');
  assert.ok(mandiriMatches.every((t) => t.institution === 'Mandiri'));

  const gopayMatches = findRecommendedTemplatesForWallet('GoPay Harian');
  assert.ok(gopayMatches.some((t) => t.id === 'gopay-main'));
});

test('searchCardTemplates filters by keyword, category, digital banks, and silky e-wallets cleanly', () => {
  const bcaKki = searchCardTemplates('kki', 'bank', 'BCA');
  assert.equal(bcaKki.length, 1);
  assert.equal(bcaKki[0].id, 'bca-kki');

  const prioritas = searchCardTemplates('prioritas', 'bank');
  assert.ok(prioritas.some((t) => t.id === 'mandiri-prioritas'));
  assert.ok(prioritas.some((t) => t.id === 'bri-infinite-prioritas'));

  const ewallets = searchCardTemplates('', 'ewallet');
  assert.ok(ewallets.every((t) => t.category === 'ewallet'));
  for (const expectedId of ['gopay-main', 'gopay-later', 'ovo-cash', 'dana-wallet', 'shopeepay-wallet', 'spaylater-wallet', 'linkaja-wallet', 'akulaku-paylater', 'indodana-paylater', 'astrapay-wallet', 'isaku-wallet']) {
    assert.ok(ewallets.some((t) => t.id === expectedId), `missing e-wallet/paylater template ${expectedId}`);
  }

  const digitalBanks = searchCardTemplates('', 'digital_bank');
  assert.ok(digitalBanks.length >= 14);
  assert.ok(digitalBanks.every((t) => t.category === 'digital_bank'));
  assert.equal(DIGITAL_BANK_INSTITUTIONS.length, 11);
  assert.equal(getCardTemplateById('jago-main')?.imageUrl, '/assets/cards/jago-visa-debit.webp');
  assert.equal(getCardTemplateById('blu-digital')?.imageUrl, '/assets/cards/blu-bca-digital.webp');
  for (const expectedId of ['seabank-main', 'jago-main', 'jago-syariah', 'krom-main', 'aladin-syariah', 'superbank-main', 'jenius-mcard']) {
    assert.ok(digitalBanks.some((t) => t.id === expectedId), `missing digital bank template ${expectedId}`);
  }
});
