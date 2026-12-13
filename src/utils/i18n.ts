import type { AppSettings } from '../types/finance';

export type AppLanguage = AppSettings['language'];

export interface AppStrings {
  nav: {
    home: string;
    wallets: string;
    analytics: string;
    more: string;
    addTx: string;
  };
  home: {
    totalBalance: string;
    fromLastMonth: string;
    record: string;
    transfer: string;
    shortcuts: string;
    manage: string;
    newShortcut: string;
    spendingThisMonth: string;
    remainingBudget: string;
    usedPercent: string;
    cashflowThisMonth: string;
    surplus: string;
    deficit: string;
    walletsAndBills: string;
    walletsLabel: string;
    activeBillsSuffix: string;
    inLabel: string;
    outLabel: string;
    safeLabel: string;
    perDay: string;
  };
  transactions: {
    title: string;
    all: string;
    expense: string;
    income: string;
    transfer: string;
    searchPlaceholder: string;
    emptyTitle: string;
    today: string;
    yesterday: string;
  };
  wallets: {
    title: string;
    activeWalletsBalance: string;
    add: string;
    swipeHint: string;
    record: string;
    transfer: string;
    design: string;
    analytics: string;
    activityPrefix: string;
    inLabel: string;
    outLabel: string;
    inMonthLabel: string;
    outMonthLabel: string;
    activeBadge: string;
    creditCard: string;
    billLabel: string;
    availableLimitLabel: string;
    payBill: string;
    statementDayLabel: string;
    dueDayLabel: string;
    overLimitLabel: string;
  };
  analytics: {
    title: string;
    aiBtn: string;
    exportBtn: string;
    shareReport: string;
  };
  more: {
    viewProfile: string;
    aiTitle: string;
    aiSubtitle: string;
    ask: string;
    emoneyTitle: string;
    emoneySubtitle: string;
    scan: string;
    splitBillTitle: string;
    splitBillSubtitle: string;
    splitBillStart: string;
    toolsHeading: string;
    budgeting: string;
    subscriptions: string;
    targets: string;
    debts: string;
    assets: string;
    calendar: string;
    supportHeading: string;
    tutorial: string;
    help: string;
    about: string;
  };
  settings: {
    title: string;
    backToMore: string;
    account: string;
    profileData: string;
    email: string;
    storageMode: string;
    storageValue: string;
    storageGuestValue: string;
    freeBadge: string;
    appearance: string;
    theme: string;
    themeDesc: string;
    accentColor: string;
    accentDesc: string;
    language: string;
    currency: string;
    currencyDesc: string;
    ticker: string;
    tickerDesc: string;
    tickerMotion: string;
    tickerMoving: string;
    tickerStatic: string;
    navbarStyle: string;
    navbarDefault: string;
    navbarGlass: string;
    animation: string;
    animOff: string;
    animFast: string;
    animFull: string;
    haptics: string;
    hapticsDesc: string;
    finance: string;
    cycle: string;
    cyclePrefix: string;
    budgetWarning: string;
    budgetWarningDesc: string;
    categoriesBudget: string;
    activeCountSuffix: string;
    securityNotif: string;
    biometric: string;
    biometricOn: string;
    biometricOff: string;
    testLock: string;
    setPin: string;
    changePin: string;
    billReminder: string;
    billReminderOff: string;
    testNotif: string;
    manageRecurring: string;
    data: string;
    demoMode: string;
    demoModeActiveDesc: string;
    demoModeDesc: string;
    exportData: string;
    exportDesc: string;
    importData: string;
    importDesc: string;
    resetData: string;
    resetLocalData: string;
    resetConfirm: string;
    resetLocalConfirm: string;
    cancel: string;
    reset: string;
  };
}

const ID_STRINGS: AppStrings = {
  nav: {
    home: 'Beranda',
    wallets: 'Dompet',
    analytics: 'Laporan',
    more: 'Lainnya',
    addTx: 'Catat transaksi baru',
  },
  home: {
    totalBalance: 'Total saldo',
    fromLastMonth: 'bulan ini',
    record: 'Catat',
    transfer: 'Transfer',
    shortcuts: 'Pintasan',
    manage: 'Atur',
    newShortcut: 'Baru',
    spendingThisMonth: 'Pengeluaran Bulan Ini',
    remainingBudget: 'Sisa Anggaran',
    usedPercent: 'terpakai',
    cashflowThisMonth: 'Arus Kas Bulan Ini',
    surplus: 'Surplus',
    deficit: 'Defisit',
    walletsAndBills: 'Dompet & Tagihan',
    walletsLabel: 'Dompet',
    activeBillsSuffix: 'tagihan rutin aktif bulan ini',
    inLabel: 'Masuk',
    outLabel: 'Keluar',
    safeLabel: 'Aman',
    perDay: '/hr',
  },
  transactions: {
    title: 'Transaksi',
    all: 'Semua',
    expense: 'Pengeluaran',
    income: 'Pemasukan',
    transfer: 'Transfer',
    searchPlaceholder: 'Cari transaksi, kategori, dompet...',
    emptyTitle: 'Belum ada transaksi yang cocok',
    today: 'Hari ini',
    yesterday: 'Kemarin',
  },
  wallets: {
    title: 'Dompet',
    activeWalletsBalance: 'dompet aktif · total saldo',
    add: 'Tambah',
    swipeHint: 'Geser kartu samping untuk ganti · tarik ke bawah lihat semua',
    record: 'Catat',
    transfer: 'Transfer',
    design: 'Desain',
    analytics: 'Analitik',
    activityPrefix: 'Aktivitas',
    inLabel: 'Masuk',
    outLabel: 'Keluar',
    inMonthLabel: 'Masuk bulan ini',
    outMonthLabel: 'Keluar bulan ini',
    activeBadge: 'Aktif',
    creditCard: 'Kartu Kredit',
    billLabel: 'Tagihan',
    availableLimitLabel: 'Sisa limit',
    payBill: 'Bayar Tagihan',
    statementDayLabel: 'Tgl cetak',
    dueDayLabel: 'Jatuh tempo',
    overLimitLabel: 'Melebihi limit',
  },
  analytics: {
    title: 'Laporan',
    aiBtn: 'AI',
    exportBtn: 'Ekspor',
    shareReport: 'Bagikan Rapor',
  },
  more: {
    viewProfile: 'Lihat Profil & Lencana ›',
    aiTitle: 'Kira AI Assistant',
    aiSubtitle: 'Catat via suara, foto struk, teks & tanya keuangan',
    ask: 'Tanya',
    emoneyTitle: 'Cek Saldo e-Money',
    emoneySubtitle: 'Tempel kartu Flazz, e-money, TapCash, KMT',
    scan: 'Pindai',
    splitBillTitle: 'Patungan (Split Bill)',
    splitBillSubtitle: 'Bagi tagihan makan & otomatis catat piutang',
    splitBillStart: 'Hitung',
    toolsHeading: 'Alat Keuangan Saku',
    budgeting: 'Budgeting',
    subscriptions: 'Rutin & Cicilan',
    targets: 'Target Tabungan',
    debts: 'Hutang & Piutang',
    assets: 'Aset & Kekayaan',
    calendar: 'Kalender Keuangan',
    supportHeading: 'Panduan & Info Aplikasi',
    tutorial: 'Tutorial & Panduan',
    help: 'Pusat Bantuan (FAQ)',
    about: 'Info Aplikasi & Versi',
  },
  settings: {
    title: 'Pengaturan',
    backToMore: 'Kembali ke Lainnya',
    account: 'Akun',
    profileData: 'Profil & data diri',
    email: 'Email',
    storageMode: 'Mode Penyimpanan',
    storageValue: 'Cloud Firestore · Sinkron Akun Google',
    storageGuestValue: 'Penyimpanan Lokal · Hanya di perangkat ini',
    freeBadge: 'Gratis',
    appearance: 'Tampilan & Gaya',
    theme: 'Tema',
    themeDesc: 'Pilih tampilan antarmuka Saku yang nyaman',
    accentColor: 'Warna Aksen',
    accentDesc: 'Sesuaikan warna tombol & sorotan utama',
    language: 'Bahasa',
    currency: 'Mata Uang',
    currencyDesc: 'Format tampilan saldo dan transaksi',
    ticker: 'Ticker harga pasar',
    tickerDesc: 'Kurs valuta & harga pasar di atas',
    tickerMotion: 'Gerak ticker',
    tickerMoving: 'Jalan terus',
    tickerStatic: 'Diam',
    navbarStyle: 'Gaya navbar',
    navbarDefault: 'Default',
    navbarGlass: 'Kaca',
    animation: 'Animasi',
    animOff: 'Mati',
    animFast: 'Cepat',
    animFull: 'Penuh',
    haptics: 'Getar haptik',
    hapticsDesc: 'Umpan balik getar halus saat interaksi penting',
    finance: 'Keuangan',
    cycle: 'Siklus Keuangan',
    cyclePrefix: 'Mulai tanggal',
    budgetWarning: 'Peringatan lewat anggaran',
    budgetWarningDesc: 'Beri tanda jika kategori mendekati batas',
    categoriesBudget: 'Kategori & Anggaran',
    activeCountSuffix: 'aktif',
    securityNotif: 'Keamanan & notifikasi',
    biometric: 'Kunci Biometrik (Sidik Jari / FaceID)',
    biometricOn: 'Aktif saat aplikasi dibuka',
    biometricOff: 'Nonaktif · Lindungi saldo saat aplikasi dibuka',
    testLock: 'Tes Kunci Sekarang',
    setPin: 'Atur PIN Cadangan',
    changePin: 'Ubah PIN Cadangan',
    billReminder: 'Notifikasi Tagihan H-1 (Local Notifications)',
    billReminderOff: 'Nonaktif · Pengingat H-1 dimatikan',
    testNotif: 'Uji Notifikasi',
    manageRecurring: 'Kelola Jadwal Rutin',
    data: 'Data',
    demoMode: 'Data Demo',
    demoModeActiveDesc: 'Aktif · Menampilkan data contoh, data aslimu aman',
    demoModeDesc: 'Coba tampilan Saku dengan data transaksi contoh',
    exportData: 'Ekspor Data',
    exportDesc: 'Cadangan JSON gratis & portabel',
    importData: 'Impor Data',
    importDesc: 'Pulihkan dari file cadangan JSON',
    resetData: 'Hapus & Reset Data Akun',
    resetLocalData: 'Hapus & Reset Data Lokal',
    resetConfirm: 'Hapus semua transaksi & dompet akun ini?',
    resetLocalConfirm: 'Hapus semua transaksi & dompet di perangkat ini?',
    cancel: 'Batal',
    reset: 'Hapus & Reset',
  },
};

const EN_STRINGS: AppStrings = {
  nav: {
    home: 'Home',
    wallets: 'Wallets',
    analytics: 'Reports',
    more: 'More',
    addTx: 'Record new transaction',
  },
  home: {
    totalBalance: 'Total balance',
    fromLastMonth: 'this month',
    record: 'Record',
    transfer: 'Transfer',
    shortcuts: 'Shortcuts',
    manage: 'Edit',
    newShortcut: 'New',
    spendingThisMonth: 'Monthly Spending',
    remainingBudget: 'Remaining Budget',
    usedPercent: 'used',
    cashflowThisMonth: 'Monthly Cash Flow',
    surplus: 'Surplus',
    deficit: 'Deficit',
    walletsAndBills: 'Wallets & Bills',
    walletsLabel: 'Wallets',
    activeBillsSuffix: 'active recurring bills this month',
    inLabel: 'In',
    outLabel: 'Out',
    safeLabel: 'Safe',
    perDay: '/day',
  },
  transactions: {
    title: 'Transactions',
    all: 'All',
    expense: 'Expense',
    income: 'Income',
    transfer: 'Transfer',
    searchPlaceholder: 'Search title, category, wallet...',
    emptyTitle: 'No matching transactions found',
    today: 'Today',
    yesterday: 'Yesterday',
  },
  wallets: {
    title: 'Wallets',
    activeWalletsBalance: 'active wallets · total balance',
    add: 'Add',
    swipeHint: 'Swipe card sideways to switch · pull down to view all',
    record: 'Record',
    transfer: 'Transfer',
    design: 'Design',
    analytics: 'Analytics',
    activityPrefix: 'Activity',
    inLabel: 'In',
    outLabel: 'Out',
    inMonthLabel: 'In this month',
    outMonthLabel: 'Out this month',
    activeBadge: 'Active',
    creditCard: 'Credit Card',
    billLabel: 'Current bill',
    availableLimitLabel: 'Available limit',
    payBill: 'Pay Bill',
    statementDayLabel: 'Statement day',
    dueDayLabel: 'Due day',
    overLimitLabel: 'Over limit',
  },
  analytics: {
    title: 'Reports',
    aiBtn: 'AI',
    exportBtn: 'Export',
    shareReport: 'Share Report',
  },
  more: {
    viewProfile: 'View Profile & Badges ›',
    aiTitle: 'Kira AI Assistant',
    aiSubtitle: 'Log via voice, receipt scan, text & ask finance',
    ask: 'Ask',
    emoneyTitle: 'Check e-Money Balance',
    emoneySubtitle: 'Tap Flazz, e-money, TapCash, or KMT card',
    scan: 'Scan',
    splitBillTitle: 'Split Bill',
    splitBillSubtitle: 'Split bills fairly & auto-log who owes you',
    splitBillStart: 'Split',
    toolsHeading: 'Saku Finance Tools',
    budgeting: 'Budgeting',
    subscriptions: 'Recurring & Bills',
    targets: 'Savings Goals',
    debts: 'Debts & Loans',
    assets: 'Assets & Wealth',
    calendar: 'Finance Calendar',
    supportHeading: 'Guides & App Info',
    tutorial: 'Tutorial & Guide',
    help: 'Help Center (FAQ)',
    about: 'App Info & Version',
  },
  settings: {
    title: 'Settings',
    backToMore: 'Back to More',
    account: 'Account',
    profileData: 'Profile & identity',
    email: 'Email',
    storageMode: 'Storage Mode',
    storageValue: 'Cloud Firestore · Google Account Sync',
    storageGuestValue: 'Local Storage · On this device only',
    freeBadge: 'Free',
    appearance: 'Appearance & Style',
    theme: 'Theme',
    themeDesc: 'Choose your preferred Saku interface style',
    accentColor: 'Accent Color',
    accentDesc: 'Customize primary buttons and highlights',
    language: 'Language',
    currency: 'Currency',
    currencyDesc: 'Display currency format for balances',
    ticker: 'Market rate ticker',
    tickerDesc: 'Live FX & commodity rates bar at top',
    tickerMotion: 'Ticker motion',
    tickerMoving: 'Scrolling',
    tickerStatic: 'Static',
    navbarStyle: 'Navbar style',
    navbarDefault: 'Default',
    navbarGlass: 'Glass',
    animation: 'Animations',
    animOff: 'Off',
    animFast: 'Fast',
    animFull: 'Full',
    haptics: 'Haptic feedback',
    hapticsDesc: 'Subtle tactile vibration on key actions',
    finance: 'Finance',
    cycle: 'Financial Cycle',
    cyclePrefix: 'Starts on day',
    budgetWarning: 'Budget overrun warning',
    budgetWarningDesc: 'Alert when a category approaches its limit',
    categoriesBudget: 'Categories & Budgets',
    activeCountSuffix: 'active',
    securityNotif: 'Security & notifications',
    biometric: 'Biometric Lock (Fingerprint / FaceID)',
    biometricOn: 'Active on app launch',
    biometricOff: 'Off · Protect balances on launch',
    testLock: 'Test Lock Now',
    setPin: 'Set Backup PIN',
    changePin: 'Change Backup PIN',
    billReminder: 'H-1 Bill Reminders (Local Notifications)',
    billReminderOff: 'Off · Day-before reminders disabled',
    testNotif: 'Test Notification',
    manageRecurring: 'Manage Schedules',
    data: 'Data',
    demoMode: 'Demo Data',
    demoModeActiveDesc: 'On · Showing sample data while keeping yours safe',
    demoModeDesc: 'Explore Saku with sample wallets and transactions',
    exportData: 'Export Data',
    exportDesc: 'Free & portable JSON backup',
    importData: 'Import Data',
    importDesc: 'Restore from a JSON backup file',
    resetData: 'Delete & Reset Account Data',
    resetLocalData: 'Delete & Reset Local Data',
    resetConfirm: 'Delete all wallets & transactions in this account?',
    resetLocalConfirm: 'Delete all wallets & transactions on this device?',
    cancel: 'Cancel',
    reset: 'Delete & Reset',
  },
};

export function getTranslations(language: AppLanguage = 'Indonesia'): AppStrings {
  return language === 'English' ? EN_STRINGS : ID_STRINGS;
}
