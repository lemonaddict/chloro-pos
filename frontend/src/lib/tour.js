import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

const SEEN_PREFIX = 'chloropos-tour-seen:';

let activeDriver = null;
let autoTimer = null;

function isVisible(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function visibleEl(selectors) {
  const list = Array.isArray(selectors) ? selectors : [selectors];
  for (const sel of list) {
    const el = document.querySelector(sel);
    if (isVisible(el)) return el;
  }
  return undefined;
}

function step(selectors, title, description, side = 'bottom', align = 'start') {
  if (!selectors) {
    return { popover: { title, description } };
  }
  return {
    element: () => visibleEl(selectors),
    popover: { title, description, side, align },
  };
}

function buildSteps(path, role) {
  if (path === '/' || !path) {
    const steps = [];
    if (role === 'owner') {
      steps.push(
        step(
          '#tour-nav',
          'Menu Utama ChloroPOS',
          'Gunakan menu ini untuk berpindah antara layar Kasir, Stok, Ringkasan laporan, Akun kasir, dan Pengaturan usaha.',
          'right',
          'start',
        ),
      );
    } else {
      steps.push(
        step(
          null,
          'Selamat datang di Kasir ChloroPOS',
          'Layar ini dirancang agar transaksi berjalan cepat lewat sentuhan, shortcut keyboard, maupun scanner barcode.',
        ),
      );
    }
    steps.push(
      step(
        '#tour-cashier-search',
        'Cari Produk & Scanner Barcode (F2)',
        'Ketik nama atau SKU produk, atau langsung scan barcode di sini. Tekan F2 kapan saja untuk memfokuskan pencarian.',
        'bottom',
        'start',
      ),
      step(
        '#tour-cashier-categories',
        'Filter Kategori',
        'Ketuk kategori untuk menyaring produk supaya lebih cepat ditemukan saat antrean ramai.',
        'bottom',
        'start',
      ),
      step(
        '#tour-cashier-products',
        'Katalog Produk',
        'Ketuk kartu produk untuk memasukkannya ke keranjang. Produk yang stoknya habis otomatis tidak bisa dipilih.',
        'top',
        'center',
      ),
      step(
        '#tour-cashier-cart',
        'Penjualan Saat Ini',
        'Ubah jumlah barang dengan tombol − dan +, atau ketuk Kosongkan untuk membatalkan transaksi sebelum dibayar.',
        'left',
        'start',
      ),
      step(
        '#tour-cashier-pay',
        'Bayar & Cetak Struk (F1)',
        'Ketuk Bayar atau tekan F1 untuk memilih metode Tunai, QRIS, Transfer, atau Kartu lalu mencetak struk 72 mm.',
        'top',
        'end',
      ),
      step(
        '#tour-help-btn',
        'Panduan Halaman',
        role === 'owner'
          ? 'Klik Panduan di halaman mana pun (Stok, Ringkasan, Akun kasir, atau Pengaturan) untuk melihat panduan khusus halaman tersebut.'
          : 'Klik Panduan kapan saja jika Anda ingin memutar ulang tur layar kasir ini.',
        'bottom',
        'end',
      ),
    );
    return steps;
  }

  if (path === '/stok') {
    return [
      step(
        '#tour-inventory-add',
        'Tambah Produk Baru',
        'Daftarkan produk baru lengkap dengan SKU, barcode, harga jual (Rupiah penuh), kategori, stok awal, dan batas peringatan stok menipis.',
        'bottom',
        'end',
      ),
      step(
        '#tour-inventory-search',
        'Cari di Daftar Stok',
        'Cari produk dengan cepat berdasarkan nama, SKU, atau kode barcode.',
        'bottom',
        'start',
      ),
      step(
        '#tour-inventory-category',
        'Tambah Kategori',
        'Buat kategori baru agar produk rapi dan mudah disaring di layar Kasir.',
        'bottom',
        'start',
      ),
      step(
        ['#tour-inventory-table', '#tour-inventory-empty'],
        'Daftar Stok & Aksi Cepat',
        'Pantau stok dan harga setiap barang. Gunakan Atur stok untuk restock/koreksi/barang rusak, atau Ubah untuk mengedit harga dan detail produk.',
        'top',
        'center',
      ),
    ];
  }

  if (path === '/ringkasan') {
    return [
      step(
        '#tour-dashboard-controls',
        'Rentang Hari & Segarkan',
        'Pilih ringkasan 7, 14, atau 30 hari terakhir dan ketuk Segarkan untuk memuat angka penjualan terbaru.',
        'bottom',
        'end',
      ),
      step(
        '#tour-dashboard-today',
        'Ringkasan Penjualan Hari Ini',
        'Lihat total omzet dan jumlah transaksi hari ini dibandingkan rata-rata hari biasa.',
        'bottom',
        'start',
      ),
      step(
        '#tour-dashboard-chart',
        'Grafik Penjualan Harian',
        'Pantau tren omzet harian terhadap garis rata-rata hari biasa untuk melihat performa toko.',
        'top',
        'center',
      ),
      step(
        '#tour-dashboard-insights',
        'Produk Terlaris & Stok Menipis',
        'Ketahui barang paling laku sekaligus produk yang stoknya menipis atau habis agar bisa segera di-restock.',
        'top',
        'center',
      ),
      step(
        '#tour-dashboard-export',
        'Unduh Laporan Excel',
        'Pilih rentang tanggal lalu unduh file Excel 5 lembar (Ringkasan Harian, Transaksi, Item Terjual, Stok Saat Ini, dan Riwayat Stok).',
        'top',
        'start',
      ),
    ];
  }

  if (path === '/akun-kasir') {
    return [
      step(
        '#tour-cashiers-quota',
        'Jatah Akun Kasir',
        'Menampilkan jumlah kasir aktif saat ini dibandingkan batas kuota kasir toko Anda.',
        'bottom',
        'start',
      ),
      step(
        '#tour-cashiers-add',
        'Tambah Kasir Baru',
        'Buat akun khusus kasir. Kasir hanya mengakses layar penjualan tanpa bisa melihat stok, laporan, atau pengaturan usaha.',
        'bottom',
        'end',
      ),
      step(
        '#tour-cashiers-list',
        'Kode Kasir & Keamanan',
        'Kasir masuk dengan username toko dan kode kasir unik (bukan kata sandi pemilik). Klik Kode baru jika kode hilang atau karyawan berhenti.',
        'top',
        'center',
      ),
    ];
  }

  if (path === '/pengaturan') {
    return [
      step(
        '#tour-settings-theme',
        'Tema Tampilan',
        'Pilih tampilan Terang, Gelap, atau otomatis mengikuti pengaturan sistem perangkat Anda.',
        'bottom',
        'start',
      ),
      step(
        '#tour-settings-profile',
        'Profil Usaha di Struk',
        'Lengkapi nama usaha, alamat, nomor telepon, dan NPWP agar tercetak lengkap pada setiap nota transaksi.',
        'top',
        'start',
      ),
      step(
        '#tour-settings-tax',
        'Pengaturan Pajak',
        'Nyalakan pajak (misalnya PPN) dan tentukan apakah harga barang sudah termasuk pajak atau pajak ditambahkan saat bayar.',
        'top',
        'start',
      ),
      step(
        '#tour-settings-preview',
        'Pratinjau Struk Langsung',
        'Lihat contoh hasil cetak struk 72 mm secara real-time saat mengubah profil usaha, pajak, atau catatan kaki struk.',
        'left',
        'start',
      ),
      step(
        '#tour-settings-save',
        'Simpan Pengaturan',
        'Klik Simpan pengaturan setelah selesai agar perubahan langsung diterapkan ke transaksi berikutnya.',
        'top',
        'start',
      ),
    ];
  }

  if (path === '/pengguna') {
    return [
      step(
        '#tour-users-add',
        'Tambah Pelanggan SOHO',
        'Buat akun pemilik toko baru lengkap dengan username toko, kata sandi awal yang kuat, dan kuota kasirnya.',
        'bottom',
        'end',
      ),
      step(
        '#tour-users-list',
        'Kelola Akun Pelanggan',
        'Atur jatah kasir, reset password pemilik, atau aktif/nonaktifkan akun toko. Admin tidak pernah melihat data penjualan maupun stok pelanggan.',
        'top',
        'center',
      ),
    ];
  }

  return [];
}

export function hasSeenTour(role) {
  if (!role) return true;
  try {
    return localStorage.getItem(`${SEEN_PREFIX}${role}`) === '1';
  } catch {
    return true;
  }
}

export function markTourSeen(role) {
  if (!role) return;
  try {
    localStorage.setItem(`${SEEN_PREFIX}${role}`, '1');
  } catch {
    /* ignore storage errors */
  }
}

export function destroyTour() {
  if (autoTimer) {
    clearTimeout(autoTimer);
    autoTimer = null;
  }
  if (activeDriver) {
    activeDriver.destroy();
    activeDriver = null;
  }
}

export function startPageTour(path, role) {
  const steps = buildSteps(path, role);
  if (steps.length === 0) return;

  destroyTour();
  markTourSeen(role);

  const instance = driver({
    popoverClass: 'chloropos-tour',
    showProgress: true,
    progressText: '{{current}} dari {{total}}',
    nextBtnText: 'Lanjut',
    prevBtnText: 'Kembali',
    doneBtnText: 'Selesai',
    closeBtnLabel: 'Tutup panduan',
    allowClose: true,
    smoothScroll: true,
    scrollIntoView: { block: 'nearest', inline: 'nearest' },
    skipMissingElement: true,
    stagePadding: 8,
    stageRadius: 12,
    overlayOpacity: 0.55,
    steps,
    onDestroyed: () => {
      if (activeDriver === instance) activeDriver = null;
      // Ensure the root document never retains accidental scroll offsets after tour ends.
      if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0;
      if (document.body.scrollTop !== 0) document.body.scrollTop = 0;
    },
  });

  activeDriver = instance;
  instance.drive();
}

export function maybeStartInitialTour(path, role) {
  if (!role || hasSeenTour(role)) return;
  if (autoTimer) clearTimeout(autoTimer);
  autoTimer = setTimeout(() => {
    autoTimer = null;
    if (!hasSeenTour(role)) startPageTour(path, role);
  }, 450);
}
