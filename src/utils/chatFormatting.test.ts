import assert from 'node:assert/strict';
import test from 'node:test';
import { parseChatInlineSegments, parseChatMarkdownBlocks } from './chatFormatting.ts';

test('parseChatMarkdownBlocks parses Kira bullet items with bold labels cleanly without raw asterisks', () => {
  const sample = `Halo Trala La! Ini ringkasan keuanganmu untuk bulan Desember 2026:

* **Total Saldo Saat Ini:** Rp 1.432.000 (tersimpan di dompet Mandiri).
* **Pengeluaran Bulan Ini:** Rp 68.000 (dari dua transaksi terakhir).
* **Prediksi Keuangan:** Keuanganmu saat ini terpantau sehat (*on track*).

Ada yang ingin kamu catat atau cek lagi, Trala La?`;

  const blocks = parseChatMarkdownBlocks(sample);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0]?.type, 'paragraph');
  assert.equal(blocks[1]?.type, 'bullet');
  assert.equal(blocks[2]?.type, 'paragraph');

  if (blocks[1]?.type === 'bullet') {
    assert.equal(blocks[1].items.length, 3);
    assert.deepEqual(blocks[1].items[0]?.slice(0, 2), [
      { type: 'bold', text: 'Total Saldo Saat Ini:' },
      { type: 'text', text: ' Rp 1.432.000 (tersimpan di dompet Mandiri).' },
    ]);
    const thirdItemTypes = blocks[1].items[2]?.map((s) => `${s.type}:${s.text}`);
    assert.ok(thirdItemTypes?.includes('italic:on track'));
  }
});

test('parseChatMarkdownBlocks supports headings, numbered lists, and code chips', () => {
  const sample = `### Langkah Hemat
1. Pakai tombol \`Catat AI\` untuk mencatat kopi harian.
2. Cek **Anggaran** di menu Laporan.

---

Semoga membantu!`;

  const blocks = parseChatMarkdownBlocks(sample);
  assert.equal(blocks[0]?.type, 'heading');
  assert.equal(blocks[1]?.type, 'ordered');
  assert.equal(blocks[2]?.type, 'divider');
  assert.equal(blocks[3]?.type, 'paragraph');

  if (blocks[1]?.type === 'ordered') {
    assert.equal(blocks[1].start, 1);
    assert.equal(blocks[1].items.length, 2);
    assert.ok(blocks[1].items[0]?.some((s) => s.type === 'code' && s.text === 'Catat AI'));
    assert.ok(blocks[1].items[1]?.some((s) => s.type === 'bold' && s.text === 'Anggaran'));
  }
});

test('parseChatInlineSegments drops stray unmatched markdown markers safely', () => {
  const segs = parseChatInlineSegments('Halo ** dunia * sehat');
  const joined = segs.map((s) => s.text).join('');
  assert.equal(joined.includes('**'), false);
  assert.equal(joined.includes(' * '), false);
});
