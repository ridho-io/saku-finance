import {
  ArrowLeft,
  ChevronDown,
  Download,
  HelpCircle,
  Info,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import type { AppThemeMode } from '../../types/finance';
import { exportTextDocument } from '../../services/nativeAndroidBridge';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';

export const SAKU_APP_VERSION = '1.2.0';
export const SAKU_BUILD_CHANNEL = 'Web PWA & Capacitor Android';

interface SupportFrameProps {
  title: string;
  testId: string;
  theme?: AppThemeMode;
  onBack: () => void;
  children: ReactNode;
}

function SupportFrame({
  title,
  testId,
  theme = 'dark',
  onBack,
  children,
}: SupportFrameProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isDarkSurface = surface.isDarkSheet;

  return (
    <div
      data-testid={testId}
      className={`flex flex-1 flex-col lg:mx-auto lg:my-2 lg:w-full lg:max-w-5xl lg:rounded-[30px] ${
        isDarkSurface ? 'bg-[#0E1109] text-white' : 'bg-[#F5F6F3] text-neutral-900'
      }`}
    >
      <div className="flex items-center gap-3 px-5 lg:px-6 pt-safe lg:pt-5 pb-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali ke Lainnya"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
            isDarkSurface
              ? 'bg-white/10 text-white hover:bg-white/15'
              : 'bg-neutral-200/80 text-neutral-900 hover:bg-neutral-200'
          }`}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-extrabold tracking-tight">{title}</h1>
      </div>

      <div className="flex-1 space-y-4 px-5 lg:px-6 pb-28 sm:pb-24">{children}</div>
    </div>
  );
}

interface TutorialItem {
  id: string;
  category: 'Dasar' | 'Dompet' | 'Alat' | 'AI';
  emoji: string;
  title: string;
  summary: string;
  steps: string[];
}

const TUTORIAL_ITEMS: TutorialItem[] = [
  {
    id: 'tut-record',
    category: 'Dasar',
    emoji: 'plus',
    title: 'Catat Transaksi Cepat & Real-Time',
    summary: 'Simpan pengeluaran, pemasukan, atau transfer dalam hitungan detik.',
    steps: [
      'Ketuk tombol + di tengah navbar bawah atau tombol Catat di Beranda.',
      'Pilih kategori, dompet sumber, lalu masukkan nominal (dukung kalkulator + − × ÷).',
      'Tanggal & jam otomatis mengikuti waktu perangkat saat ini, dan bisa diubah lewat pil tanggal.',
    ],
  },
  {
    id: 'tut-wallets',
    category: 'Dompet',
    emoji: 'card',
    title: 'Kelola Multi-Dompet & Transfer',
    summary: 'Pantau saldo bank, e-wallet, dan uang tunai dalam satu dek kartu.',
    steps: [
      'Geser kartu mini di kanan saldo Beranda untuk langsung melompat ke layar Dompet.',
      'Gunakan tombol Tambah untuk membuat dompet baru atau atur desain kartu sesuai bankmu.',
      'Catat Transfer antar dompet agar saldo berpindah tanpa mengacaukan laporan pengeluaran bulanan.',
    ],
  },
  {
    id: 'tut-assets-cal',
    category: 'Alat',
    emoji: 'gem',
    title: 'Aset Kekayaan & Kalender Keuangan',
    summary: 'Pantau nilai emas/investasi dan jadwalkan arus kas harian.',
    steps: [
      'Buka Aset & Kekayaan di tab Lainnya untuk mencatat emas, reksa dana, deposito, atau kendaraan.',
      'Gunakan Update Nilai secara berkala agar Total Kekayaan Bersih selalu akurat.',
      'Buka Kalender Keuangan untuk melihat titik pemasukan, pengeluaran, dan tagihan rutin tiap tanggal.',
    ],
  },
  {
    id: 'tut-split-bill',
    category: 'Alat',
    emoji: 'split',
    title: 'Patungan (Split Bill) & Hutang Piutang',
    summary: 'Hitung tagihan makan bersama secara adil tanpa kalkulator terpisah.',
    steps: [
      'Buka Patungan dari tab Lainnya atau langsung dari detail transaksi makanan.',
      'Pilih mode bagi rata atau per orang, lalu tambahkan pajak/ongkir/diskon secara proporsional.',
      'Saat disimpan, piutang atau hutang teman otomatis tercatat ke modul Hutang & Piutang.',
    ],
  },
  {
    id: 'tut-kira',
    category: 'AI',
    emoji: 'sparkles',
    title: 'Catat Pintar dengan Kira AI',
    summary: 'Ketik kalimat bebas, rekam suara, atau foto struk belanja.',
    steps: [
      'Ketuk ikon Kira AI di Beranda atau menu Lainnya.',
      'Tulis seperti "Kopi 24rb pakai GoPay" atau unggah foto struk.',
      'Periksa draf yang terbaca lalu ketuk Simpan.',
    ],
  },
];

export function TutorialContent({
  theme = 'dark',
  language = 'Indonesia',
  onOpenOnboarding,
  onOpenHelp,
}: {
  theme?: AppThemeMode;
  language?: 'Indonesia' | 'English';
  onOpenOnboarding: () => void;
  onOpenHelp: () => void;
}) {
  const isEn = language === 'English';
  const surface = getThemeSurfaceTokens(theme);
  const [activeCat, setActiveCat] = useState<'Semua' | TutorialItem['category']>('Semua');

  const filtered = useMemo(
    () =>
      activeCat === 'Semua'
        ? TUTORIAL_ITEMS
        : TUTORIAL_ITEMS.filter((t) => t.category === activeCat),
    [activeCat]
  );

  const cardCls = surface.isDarkSheet
    ? 'rounded-[22px] border border-white/[0.08] bg-[#191D14] p-4'
    : 'rounded-[22px] border border-neutral-200/80 bg-white p-4 shadow-2xs';

  return (
    <div className="space-y-4">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {(['Semua', 'Dasar', 'Dompet', 'Alat', 'AI'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCat(cat)}
            className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
              activeCat === cat ? surface.pillActive : surface.pillInactive
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div key={item.id} className={cardCls}>
            <div className="flex items-start gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  surface.isDarkSheet ? 'bg-white/[0.08] text-saku-lime' : 'bg-[#0E1109] text-saku-lime'
                }`}
              >
                <AppIcon icon={item.emoji} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className={`text-sm font-extrabold ${surface.primaryText}`}>{item.title}</p>
                <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>{item.summary}</p>
              </div>
            </div>

            <ol
              className={`mt-3 space-y-1.5 border-t pt-3 text-xs leading-relaxed ${
                surface.isDarkSheet ? 'border-white/[0.08] text-white/80' : 'border-neutral-100 text-neutral-700'
              }`}
            >
              {item.steps.map((step, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className={`font-extrabold ${surface.accentTextOnSurface}`}>{idx + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
        <button
          type="button"
          onClick={onOpenOnboarding}
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-saku-lime text-xs font-extrabold text-[var(--saku-accent-fg)]"
        >
          <Sparkles className="h-4 w-4" />
          <span>{isEn ? 'Replay App Tour' : 'Putar Ulang Pengenalan Awal'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          className={`flex h-12 items-center justify-center gap-2 rounded-full text-xs font-bold ${
            surface.isDarkSheet
              ? 'bg-white/10 text-white hover:bg-white/15'
              : 'bg-white text-neutral-900 ring-1 ring-neutral-200 hover:bg-neutral-50'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          <span>{isEn ? 'Open Help Center' : 'Buka Pusat Bantuan'}</span>
        </button>
      </div>
    </div>
  );
}

export function TutorialView({
  theme = 'dark',
  onBack,
  onOpenOnboarding,
  onOpenHelp,
}: {
  theme?: AppThemeMode;
  onBack: () => void;
  onOpenOnboarding: () => void;
  onOpenHelp: () => void;
}) {
  return (
    <SupportFrame title="Tutorial & Panduan" testId="tutorial-view" theme={theme} onBack={onBack}>
      <TutorialContent
        theme={theme}
        onOpenOnboarding={onOpenOnboarding}
        onOpenHelp={onOpenHelp}
      />
    </SupportFrame>
  );
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-realtime',
    question: 'Apakah tanggal dan jam transaksi sudah real-time?',
    answer:
      'Ya. Saat membuka formulir Catat, tanggal, jam, dan bulan aktif otomatis mengikuti jam perangkatmu secara langsung — baik di pratinjau web maupun setelah dirilis menjadi aplikasi.',
  },
  {
    id: 'faq-privacy',
    question: 'Di mana data keuanganku disimpan dan apakah berbayar?',
    answer:
      'Semua fitur utama Saku 100% gratis. Data keuangan tersinkron aman ke akun Google kamu lewat Cloud Firestore, terisolasi per akun, dan tetap bisa dibuka offline.',
  },
  {
    id: 'faq-backup',
    question: 'Bagaimana cara memindahkan atau mencadangkan data?',
    answer:
      'Masuk dengan akun Google yang sama di perangkat baru untuk sinkronisasi otomatis. Kamu juga bisa mengunduh cadangan JSON kapan saja lewat Pengaturan → Data → Ekspor Data.',
  },
  {
    id: 'faq-emoney',
    question: 'Mengapa Widget HP, NFC e-Money, dan Biometrik butuh Android?',
    answer:
      'Browser web biasa tidak memiliki izin untuk memasang widget di beranda HP, mengakses sensor biometrik perangkat native, atau membaca chip NFC tanpa dukungan browser Android. Fitur tersebut otomatis aktif penuh saat kamu menggunakan Saku versi APK Android (Capacitor).',
  },
  {
    id: 'faq-transfer',
    question: 'Apakah Transfer antar dompet dihitung sebagai pengeluaran?',
    answer:
      'Tidak. Transfer (misal dari BCA ke GoPay) hanya memindahkan saldo antar dompet dan tidak dihitung sebagai pengeluaran atau pemasukan agar laporan bulananmu tetap akurat.',
  },
];

export function HelpCenterContent({
  theme = 'dark',
  language = 'Indonesia',
  onOpenTutorial,
  onExportBackup,
}: {
  theme?: AppThemeMode;
  language?: 'Indonesia' | 'English';
  onOpenTutorial: () => void;
  onExportBackup: () => string;
}) {
  const isEn = language === 'English';
  const surface = getThemeSurfaceTokens(theme);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string>('faq-realtime');
  const [notice, setNotice] = useState<string | null>(null);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    );
  }, [query]);

  const cardCls = surface.isDarkSheet
    ? 'rounded-[22px] border border-white/[0.08] bg-[#191D14]'
    : 'rounded-[22px] border border-neutral-200/80 bg-white shadow-2xs';

  const handleQuickBackup = () => {
    const json = onExportBackup();
    const filename = `saku-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
    void exportTextDocument({
      filename,
      content: json,
      mimeType: 'application/json',
      title: filename,
    }).then((res) => {
      setNotice(
        res.location
          ? isEn
            ? `Backup saved to ${res.location}`
            : `Cadangan JSON tersimpan di ${res.location}`
          : isEn
            ? 'JSON backup downloaded.'
            : 'File cadangan JSON berhasil diunduh.'
      );
    });
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          className={`pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 ${surface.secondaryText}`}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isEn ? 'Search questions or topics...' : 'Cari pertanyaan atau kendala...'}
          aria-label={isEn ? 'Search help' : 'Cari bantuan'}
          className={`h-11 w-full rounded-2xl border pl-10 pr-4 text-sm focus:outline-none ${
            surface.isDarkSheet
              ? 'border-white/10 bg-[#191D14] text-white placeholder:text-white/40 focus:border-saku-lime'
              : 'border-neutral-200 bg-white text-neutral-900 placeholder:text-neutral-400 focus:border-[#0E1109]'
          }`}
        />
      </div>

      <div className={`divide-y ${surface.divider} ${cardCls}`}>
        {filteredFaqs.length === 0 ? (
          <p className={`p-5 text-center text-xs font-semibold ${surface.secondaryText}`}>
            {isEn
              ? `No matching questions for "${query}".`
              : `Tidak ditemukan pertanyaan yang cocok dengan "${query}".`}
          </p>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id} className="px-4 py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? '' : faq.id)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2.5 text-left"
                >
                  <span className={`text-sm font-bold ${surface.primaryText}`}>{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${surface.secondaryText} ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className={`pb-3.5 text-xs leading-relaxed ${surface.secondaryText}`}>
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-2.5 text-xs font-bold ${
            surface.isDarkSheet
              ? 'bg-saku-lime/15 text-saku-lime'
              : 'bg-[#ECFCCB] text-[#3F6212]'
          }`}
        >
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenTutorial}
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-saku-lime text-xs font-extrabold text-[var(--saku-accent-fg)]"
        >
          <Sparkles className="h-4 w-4" />
          <span>{isEn ? 'Open Full Guide' : 'Lihat Tutorial Lengkap'}</span>
        </button>

        <button
          type="button"
          onClick={handleQuickBackup}
          className={`flex h-12 items-center justify-center gap-2 rounded-full text-xs font-bold ${
            surface.isDarkSheet
              ? 'bg-white/10 text-white hover:bg-white/15'
              : 'bg-white text-neutral-900 ring-1 ring-neutral-200 hover:bg-neutral-50'
          }`}
        >
          <Download className="h-4 w-4" />
          <span>{isEn ? 'Download JSON Backup' : 'Unduh Cadangan JSON'}</span>
        </button>
      </div>
    </div>
  );
}

export function HelpCenterView({
  theme = 'dark',
  onBack,
  onOpenTutorial,
  onExportBackup,
}: {
  theme?: AppThemeMode;
  onBack: () => void;
  onOpenTutorial: () => void;
  onExportBackup: () => string;
}) {
  return (
    <SupportFrame title="Pusat Bantuan" testId="help-center-view" theme={theme} onBack={onBack}>
      <HelpCenterContent
        theme={theme}
        onOpenTutorial={onOpenTutorial}
        onExportBackup={onExportBackup}
      />
    </SupportFrame>
  );
}

export function AppInfoContent({
  theme = 'dark',
  language = 'Indonesia',
  onOpenTutorial,
}: {
  theme?: AppThemeMode;
  language?: 'Indonesia' | 'English';
  onOpenTutorial: () => void;
}) {
  const isEn = language === 'English';
  const surface = getThemeSurfaceTokens(theme);

  const cardCls = surface.isDarkSheet
    ? 'rounded-[24px] border border-white/[0.08] bg-[#191D14]'
    : 'rounded-[24px] border border-neutral-200/80 bg-white shadow-2xs';

  const infoRows = [
    { label: isEn ? 'App Version' : 'Versi Aplikasi', value: `v${SAKU_APP_VERSION}` },
    { label: isEn ? 'Platform Target' : 'Target Platform', value: SAKU_BUILD_CHANNEL },
    { label: isEn ? 'Pricing Model' : 'Model Biaya', value: '100% Gratis (Free-Tier First)' },
    {
      label: isEn ? 'Storage' : 'Penyimpanan',
      value: isEn
        ? 'Cloud Firestore + Local Offline & JSON'
        : 'Cloud Firestore + Cache Offline & JSON',
    },
  ];

  const changelog = [
    {
      version: 'v1.2.0',
      date: isEn ? 'Latest' : 'Terbaru',
      notes: [
        'Pengaturan terpusat dengan modal layar penuh, Panduan & Info Aplikasi',
        'Validasi fitur perangkat Android (Widget Beranda HP, NFC e-Money, Biometrik) vs Web',
        'Kalender Keuangan bulanan & modul Aset Kekayaan dengan nilai bersih real-time',
        'Gaya navigasi bawah Solid & Liquid Glass yang adaptif di tema Terang, Duotone & Gelap',
      ],
    },
    {
      version: 'v1.1.0',
      date: isEn ? 'Previous' : 'Pembaruan Sebelumnya',
      notes: [
        'Fitur Patungan (Split Bill) step-by-step & integrasi piutang otomatis',
        'Penyeragaman seluruh pemilih menjadi modal bottom-sheet modern',
      ],
    },
  ];

  return (
    <div className="space-y-4">
      <div className={`p-5 ${cardCls}`}>
        <div className="flex items-center gap-3.5">
          <img
            src="/saku-logo.png"
            alt="Logo Saku"
            className={`h-14 w-14 shrink-0 rounded-[18px] object-cover shadow-sm ${
              surface.isDarkSheet ? 'ring-1 ring-white/15' : 'ring-1 ring-black/10'
            }`}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className={`font-display text-lg font-extrabold ${surface.primaryText}`}>Saku</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  surface.isDarkSheet
                    ? 'bg-saku-lime/20 text-saku-lime'
                    : 'bg-[#0E1109] text-saku-lime'
                }`}
              >
                v{SAKU_APP_VERSION}
              </span>
            </div>
            <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>
              {isEn
                ? 'Lightweight, minimalist, and private mobile-first personal finance tracker.'
                : 'Asisten pengelola keuangan pribadi mobile-first yang ringan, rapi, dan privat.'}
            </p>
          </div>
        </div>

        <div
          className={`mt-4 divide-y border-t ${surface.divider} ${
            surface.isDarkSheet ? 'border-white/[0.08]' : 'border-neutral-100'
          }`}
        >
          {infoRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 py-3 text-xs">
              <span className={surface.secondaryText}>{row.label}</span>
              <span className={`font-bold text-right ${surface.primaryText}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={`p-5 space-y-3 ${cardCls}`}>
        <div className="flex items-center gap-2">
          <ShieldCheck className={`h-4 w-4 ${surface.accentTextOnSurface}`} />
          <h3 className={`text-sm font-extrabold ${surface.primaryText}`}>
            {isEn ? 'Privacy & Zero-Cost Commitment' : 'Komitmen Privasi & Zero-Cost'}
          </h3>
        </div>
        <p className={`text-xs leading-relaxed ${surface.secondaryText}`}>
          Saku dibangun agar bisa dipakai harian tanpa biaya langganan. Catatan dompet, anggaran,
          aset, dan kalender keuanganmu tersimpan aman di akun Google masing-masing atau secara
          lokal, tetap siap offline, dan bisa diekspor kapan saja.
        </p>
      </div>

      <div className={`p-5 space-y-4 ${cardCls}`}>
        <div className="flex items-center gap-2">
          <Info className={`h-4 w-4 ${surface.accentTextOnSurface}`} />
          <h3 className={`text-sm font-extrabold ${surface.primaryText}`}>
            {isEn ? 'Release Notes' : 'Catatan Pembaruan'}
          </h3>
        </div>

        {changelog.map((rel) => (
          <div key={rel.version} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className={`font-extrabold ${surface.primaryText}`}>{rel.version}</span>
              <span className={surface.secondaryText}>{rel.date}</span>
            </div>
            <ul className={`space-y-1 text-xs leading-relaxed ${surface.secondaryText}`}>
              {rel.notes.map((n, i) => (
                <li key={i} className="flex gap-2">
                  <span className={`font-bold ${surface.accentTextOnSurface}`}>•</span>
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onOpenTutorial}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-xs font-extrabold text-[var(--saku-accent-fg)]"
      >
        <Smartphone className="h-4 w-4" />
        <span>{isEn ? 'Explore Guide & Tutorial' : 'Pelajari Fitur di Tutorial'}</span>
      </button>
    </div>
  );
}

export function AppInfoView({
  theme = 'dark',
  onBack,
  onOpenTutorial,
}: {
  theme?: AppThemeMode;
  onBack: () => void;
  onOpenTutorial: () => void;
}) {
  return (
    <SupportFrame title="Info Aplikasi & Versi" testId="app-info-view" theme={theme} onBack={onBack}>
      <AppInfoContent theme={theme} onOpenTutorial={onOpenTutorial} />
    </SupportFrame>
  );
}
