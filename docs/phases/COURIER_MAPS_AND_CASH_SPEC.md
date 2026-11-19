# Courier Multi-Stop Visual Map & Cash on Delivery (COD) Reconciliation Specification — CleanWash

| Field | Value |
| --- | --- |
| **Document ID** | `SPEC-COURIER-MAP-COD-01` |
| **Feature Target** | Courier Multi-Stop Visual Map & COD Cash Management / Reconciliation |
| **Target Workspace** | `Pengantaran/Show.tsx`, `Pengantaran/Index.tsx`, `Audit/Index.tsx` |
| **SRS Traceability** | `UC-01` (Pelunasan), `UC-02` (Serah Terima), `UC-14` (Pengantaran), `KK-06`, `KK-07`, `FR-05`, `FR-09`, `FR-10`, `FR-11` |
| **Architecture Baseline** | ADR-010 (`DecimalMoney`), ADR-016 (Mobile Courier Ergonomics), ADR-017 (French Navy & Royal Cobalt), ADR-018 (Leaflet Multi-Stop), ADR-019 (COD & Cash Handover) |
| **Status** | `LOCKED FOR IMPLEMENTATION` |

---

## 1. Problem Statement & User Personas

### 1.1 Masalah Operasional Lapangan
1. **Dilema Pelunasan Tunai di Pintu Pelanggan (COD Trap under KK-06):**
   Pelanggan reguler (`boleh_bayar_akhir = false`) yang masih memiliki sisa tagihan ingin melunasi secara tunai langsung kepada kurir saat serah terima pakaian. Sistem saat ini memblokir kurir dengan error `KK-06` jika sisa tagihan $> 0$, memaksa kurir menandai transaksi sebagai `GAGAL` antar atau melakukan transaksi di luar sistem (kebocoran kas & piutang menggantung).
2. **Ketiadaan Pelacak Kas di Tangan Kurir (*Cash on Hand Tracker*):**
   Selama bertugas di jalan, kurir mengumpulkan uang tunai COD dari berbagai nota. Tidak ada widget real-time yang mencatat akumulasi kas fisik yang dipegang kurir per sesi pengantaran.
3. **Ketiadaan Alur Rekonsiliasi Kas Fisik Resmi (Kurir $\rightarrow$ Kasir):**
   Saat kurir kembali ke outlet setelah menyelesaikan rute, belum ada mekanisme handover finansial di mana Petugas Kasir Loket menghitung fisik uang dan mengesahkan rekonsiliasi (*Separation of Duties*).
4. **Navigasi Kurir Linear Tanpa Gambaran Spasial (*Courier Blind Routing*):**
   Kurir hanya melihat kartu item linear tanpa peta visual yang menunjukkan urutan perhentian (#1, #2, #3, ...) dan klaster lokasi pelanggan.

---

## 2. Invarian SRS & Architecture Decisions (ADR)

### ADR-018: Leaflet.js & OpenStreetMap untuk Visualisasi Multi-Stop Kurir
- **Keputusan:** Menggunakan Leaflet.js (`leaflet` + `@types/leaflet`) dengan open tile OpenStreetMap (OSM) tanpa API key eksternal.
- **Rasional:** Menghindari biaya Google Maps Platform, bebas billing/quota issues, payload sangat ringan (~40KB), mobile-friendly (gesture zoom & pan), serta dilengkapi tombol deep-link Google Maps intent untuk kebutuhan turn-by-turn navigation native di smartphone kurir.

### ADR-019: Pelunasan Tunai Lapangan (COD) Atomik & Rekonsiliasi Kasir
- **Keputusan:** Pelunasan COD dicatat langsung ke tabel `pembayaran` dengan `metode_bayar = 'TUNAI_COD'` dan `id_petugas_antar = kurir.id_petugas_antar`.
- **Rasional:**
  - Menjaga kepatuhan 100% terhadap `KK-06`: Pembayaran dicatat terlebih dahulu dalam transaksi DB atomik sehingga status pembayaran berubah menjadi `LUNAS` (`sisa_tagihan = '0.00'`), yang secara deterministik membuat `SerahTerimaService::cekHakBayarAkhir()` mengembalikan `allowed = true`.
  - Kasir loket (`PETUGAS`) adalah otoritas tunggal yang berhak memvalidasi setoran fisik kas kurir saat sesi pengantaran ditutup.

---

## 3. Alur Bisnis & Sequence Diagram

### 3.1 Alur Serah Terima COD di Tempat Pelanggan

```mermaid
sequenceDiagram
    autonumber
    actor C as Pelanggan
    actor K as Petugas Pengantaran (Kurir)
    participant UI as Pengantaran/Show (UI)
    participant API as PengantaranController
    participant SVC as PengantaranService
    participant PAY as PembayaranService
    participant ST as SerahTerimaService
    participant DB as MySQL 8.4

    Note over K,UI: Kurir tiba di alamat pelanggan (Status: DALAM_PERJALANAN)
    C->>K: Menyerahkan uang tunai pelunasan (COD)
    K->>UI: Buka modal "Serah Terima & Terima Uang COD"
    K->>UI: Input nominal uang tunai diterima & klik Konfirmasi
    UI->>API: POST /pengantaran/item/{item}/terima-cod { nominal_tunai }
    API->>SVC: terimaPelunasanCod(item, kurir, nominalTunai)
    
    rect rgb(240, 248, 255)
        Note over SVC,DB: DB::transaction() + lockForUpdate()
        SVC->>PAY: catatPelunasanCod(transaksi, kurir, sisaTagihan)
        PAY->>DB: INSERT INTO pembayaran (nomor_nota, id_petugas_antar, nominal_bayar, jenis_bayar, metode_bayar)
        PAY->>DB: UPDATE transaksi SET status_pembayaran = 'LUNAS'
        SVC->>ST: cekHakBayarAkhir(transaksi) -> allowed: true (sisa == 0)
        SVC->>DB: UPDATE transaksi SET status_transaksi = 'DIAMBIL', diambil_pada = NOW()
        SVC->>DB: UPDATE item_pengantaran SET status_terima_pelanggan = 'DITERIMA'
        SVC->>DB: UPDATE pengantaran SET total_kas_diterima = total_kas_diterima + sisaTagihan
        SVC->>DB: INSERT INTO audit_logs (action = 'COD_PAYMENT_AND_HANDOVER')
    end

    SVC-->>API: ItemPengantaran & Pengantaran Updated
    API-->>UI: Inertia Redirect (Flash: Sukses terima COD & serah terima)
    UI-->>K: Status Hijau Diterima, Cash on Hand Tracker bertambah
    K->>C: Menyerahkan pakaian bersih + nota lunas
```

### 3.2 Alur Rekonsiliasi & Setoran Kas Kurir ke Kasir Loket

```mermaid
sequenceDiagram
    autonumber
    actor K as Kurir
    actor P as Petugas Kasir Loket
    participant UI as Pengantaran/Show / Index (UI)
    participant API as PengantaranController
    participant SVC as PengantaranService
    participant DB as MySQL 8.4

    Note over K,P: Kurir kembali ke Outlet membawa fisik uang kas COD
    K->>UI: Klik "Ajukan Setoran Kas Pengantaran"
    UI->>API: POST /pengantaran/{pengantaran}/ajukan-setoran
    API->>SVC: ajukanSetoranKas(pengantaran, kurir)
    SVC->>DB: UPDATE pengantaran SET status_setoran_kas = 'MENUNGGU_VALIDASI'
    SVC-->>UI: Status berubah menjadi "Menunggu Verifikasi Kasir"
    
    K->>P: Menyerahkan fisik uang kas kepada Kasir di Loket
    P->>P: Menghitung uang fisik & mencocokkan dengan sistem
    P->>UI: Buka modal "Validasi & Terima Setoran Kas"
    P->>UI: Input konfirmasi & klik "Sahkan Setoran"
    UI->>API: POST /pengantaran/{pengantaran}/validasi-setoran { catatan }
    API->>SVC: validasiSetoranKas(pengantaran, petugas, catatan)
    
    rect rgb(240, 248, 255)
        SVC->>DB: UPDATE pengantaran SET status_setoran_kas = 'TERVALIDASI_KASIR', id_petugas_kasir_verifikasi = petugas.id, waktu_setor_kas = NOW()
        SVC->>DB: INSERT INTO audit_logs (action = 'CASH_RECONCILIATION_VALIDATED')
    end
    
    SVC-->>API: Sesi Pengantaran Closed Finansial
    API-->>UI: Flash Sukses: Kas telah direkonsiliasi resmi
```

### 3.3 State Machine Status Setoran Kas Sesi Pengantaran

```mermaid
stateDiagram-v2
    [*] --> TIDAK_ADA_KAS: Sesi dibuat tanpa ada tagihan COD
    [*] --> BELUM_DISETOR: Terjadi transaksi COD pertama (total_kas > 0)
    TIDAK_ADA_KAS --> BELUM_DISETOR: Kurir menerima pelunasan COD
    BELUM_DISETOR --> MENUNGGU_VALIDASI: Kurir klik "Ajukan Setoran Kas"
    MENUNGGU_VALIDASI --> BELUM_DISETOR: Kasir tolak (misal fisik kurang)
    MENUNGGU_VALIDASI --> TERVALIDASI_KASIR: Kasir konfirmasi fisik uang cocok
    TERVALIDASI_KASIR --> [*]: Rekonsiliasi selesai & terkunci
```

---

## 4. Acceptance Criteria Terukur

### `AC-COD-01`: Multi-Stop Interactive Leaflet Map pada `Pengantaran/Show.tsx`
- **Given** Kurir membuka halaman sesi pengantaran aktif (`/pengantaran/{id}`).
- **When** Halaman dimuat,
- **Then**:
  1. Komponen peta interaktif Leaflet dirender dengan tiles OpenStreetMap (OSM) tanpa memicu error API key.
  2. Peta menampilkan titik Home Base Outlet (koordinat CleanWash Outlet Yogyakarta) dengan ikon depot khusus.
  3. Setiap item pengantaran dirender sebagai pin marker bernomor urut stop (#1, #2, #3, ...) sesuai urutan pengantaran.
  4. Warna pin marker menyesuaikan status item: Abu-abu (`MENUNGGU`), Biru (`DIAMBIL`), Oranye/Kuning (`DALAM_PERJALANAN`), Hijau (`DITERIMA`), Merah (`GAGAL`).
  5. Garis polyline biru lembut (`#2563EB`) menghubungkan rute Outlet $\rightarrow$ Stop #1 $\rightarrow$ Stop #2 $\rightarrow$ ...
  6. Mengklik marker menampilkan popup interaktif: Nomor Nota, Nama Pelanggan, Alamat, Status Bayar (Lunas / COD Rp XX.XXX), dan tombol cepat buka Google Maps.
  7. Tampilan peta 100% responsif pada viewport mobile smartphone (`390px`) dengan tinggi yang ergonomis (`h-72` di mobile, `h-96` di desktop).

### `AC-COD-02`: Dialog / Modal Serah Terima COD & Kalkulator Kembalian
- **Given** Item pengantaran berstatus `DALAM_PERJALANAN` dan transaksi memiliki `sisa_tagihan > '0.00'`.
- **When** Kurir menekan tombol *"Terima Pembayaran COD & Serahkan Pakaian"*,
- **Then**:
  1. Terbuka modal dialog COD yang menampilkan: Nama Pelanggan, Nomor Nota, Sisa Tagihan Wajib Bayar, dan field input `Uang Tunai Diterima`.
  2. Input uang tunai otomatis memvalidasi nominal: tidak boleh negatif, wajib `>= sisa_tagihan` untuk pelanggan reguler.
  3. Sistem menghitung kembalian uang secara real-time via `DecimalMoney`: `kembalian = max(0, uang_tunai_diterima - sisa_tagihan)`.
  4. Tombol konfirmasi serah terima COD hanya aktif jika uang tunai valid.

### `AC-COD-03`: Eksekusi Atomik Pelunasan COD & Pemenuhan `KK-06`
- **Given** Kurir mengonfirmasi penerimaan COD di modal,
- **When** Request `POST /pengantaran/item/{item}/terima-cod` dikirim,
- **Then**:
  1. Backend mengeksekusi dalam `DB::transaction()` dengan `lockForUpdate()`.
  2. Diterbitkan record `pembayaran`: `nomor_nota`, `nominal_bayar = sisa_tagihan`, `jenis_bayar = PELUNASAN`, `metode_bayar = TUNAI_COD`, `id_petugas_antar = kurir.id_petugas_antar`.
  3. `transaksi.status_pembayaran` diperbarui menjadi `LUNAS` (`sisa_tagihan = '0.00'`).
  4. Verifikasi `cekHakBayarAkhir()` lolos karena sisa tagihan `0.00` (`allowed = true`, `KK-06` terpenuhi 100%).
  5. `transaksi.status_transaksi` menjadi `DIAMBIL`, `item_pengantaran.status_terima_pelanggan` menjadi `DITERIMA`.
  6. Kolom `pengantaran.total_kas_diterima` bertambah sebesar nominal pelunasan COD.
  7. Diterbitkan `AuditLog`: `action = 'COD_PAYMENT_AND_HANDOVER'`.

### `AC-COD-04`: Real-Time Cash on Hand Tracker pada Header Sesi
- **Given** Sesi pengantaran memiliki minimal 1 penerimaan COD,
- **When** Halaman `Pengantaran/Show.tsx` atau `Pengantaran/Index.tsx` dibuka,
- **Then**:
  1. Header sesi menampilkan widget *Cash on Hand*:
     - Total Kas Tunai COD: `Rp XX.XXX` (diformat rapi).
     - Jumlah Transaksi COD: `X Nota`.
     - Status Setoran: Badge status (`BELUM_DISETOR` amber, `MENUNGGU_VALIDASI` biru, `TERVALIDASI_KASIR` emerald).
  2. Kurir dapat melihat daftar riwayat penerimaan kas tunai per nota dalam sesi tersebut.

### `AC-COD-05`: Pengajuan Rekonsiliasi Kas oleh Kurir Selesai Sesi
- **Given** Seluruh item pengantaran telah terminal (`DITERIMA` atau `GAGAL`), status sesi menjadi `SELESAI`, dan `total_kas_diterima > '0.00'`,
- **When** Kurir kembali ke outlet dan menekan tombol *"Ajukan Setoran Kas ke Kasir"*,
- **Then**:
  1. Request `POST /pengantaran/{pengantaran}/ajukan-setoran` dikirim.
  2. Backend memvalidasi kurir adalah pemilik sesi dan status kas adalah `BELUM_DISETOR`.
  3. Status setoran kas berubah menjadi `MENUNGGU_VALIDASI`.
  4. Diterbitkan `AuditLog`: `action = 'CASH_SETTLEMENT_SUBMITTED'`.

### `AC-COD-06`: Verifikasi & Konfirmasi Setoran Kas oleh Kasir Loket
- **Given** Pengantaran memiliki `status_setoran_kas = 'MENUNGGU_VALIDASI'`,
- **When** Petugas Kasir Loket (`PETUGAS`) membuka detail pengantaran dan menekan tombol *"Validasi & Terima Setoran Kas"*,
- **Then**:
  1. Kasir memasukkan catatan verifikasi (opsional, misal "Fisik uang pas Rp 120.000 diterima di loket").
  2. Request `POST /pengantaran/{pengantaran}/validasi-setoran` dikirim.
  3. Backend memverifikasi aktor adalah `PETUGAS` (role `PENGANTAR` ditolak `403`).
  4. Backend memperbarui `status_setoran_kas = 'TERVALIDASI_KASIR'`, mencatat `id_petugas_kasir_verifikasi = kasir.id_petugas`, dan `waktu_setor_kas = now()`.
  5. Sesi rekonsiliasi kas resmi terkunci (*Closed Financial Cycle*).
  6. Diterbitkan `AuditLog`: `action = 'CASH_RECONCILIATION_VALIDATED'`.

---

## 5. Kontrak Database & Rencana Migrasi

### 5.1 Migrasi: `add_coordinates_to_pelanggan_table`
```php
Schema::table('pelanggan', function (Blueprint $table) {
    $table->decimal('latitude', 10, 8)->nullable()->after('alamat');
    $table->decimal('longitude', 11, 8)->nullable()->after('latitude');
});
```

### 5.2 Migrasi: `add_cod_fields_to_pembayaran_table`
```php
Schema::table('pembayaran', function (Blueprint $table) {
    $table->unsignedBigInteger('id_petugas')->nullable()->change();
    $table->unsignedBigInteger('id_petugas_antar')->nullable()->after('id_petugas');
    $table->string('metode_bayar', 20)->default('TUNAI_LOKET')->after('jenis_bayar'); // TUNAI_LOKET, TUNAI_COD
    $table->unsignedBigInteger('id_pengantaran')->nullable()->after('nomor_nota');

    $table->foreign('id_petugas_antar')->references('id_petugas_antar')->on('petugas_pengantaran')->restrictOnDelete();
    $table->foreign('id_pengantaran')->references('id_pengantaran')->on('pengantaran')->nullOnDelete();
});
```

### 5.3 Migrasi: `add_cash_settlement_to_pengantaran_table`
```php
Schema::table('pengantaran', function (Blueprint $table) {
    $table->decimal('total_kas_diterima', 12, 2)->default('0.00')->after('status_pengantaran');
    $table->string('status_setoran_kas', 30)->default('TIDAK_ADA_KAS')->after('total_kas_diterima'); // TIDAK_ADA_KAS, BELUM_DISETOR, MENUNGGU_VALIDASI, TERVALIDASI_KASIR
    $table->unsignedBigInteger('id_petugas_kasir_verifikasi')->nullable()->after('status_setoran_kas');
    $table->dateTime('waktu_setor_kas')->nullable()->after('id_petugas_kasir_verifikasi');
    $table->text('catatan_setoran')->nullable()->after('waktu_setor_kas');

    $table->foreign('id_petugas_kasir_verifikasi')->references('id_petugas')->on('petugas')->restrictOnDelete();
});
```

---

## 6. Kontrak Routes & API

| Method & URI | Route Name | Role | Controller & Action |
| --- | --- | --- | --- |
| `POST /pengantaran/item/{item}/terima-cod` | `pengantaran.item.terima-cod` | `PENGANTAR` (Assigned) | `PengantaranController@terimaCod` |
| `POST /pengantaran/{pengantaran}/ajukan-setoran` | `pengantaran.ajukan-setoran` | `PENGANTAR` (Assigned) | `PengantaranController@ajukanSetoranKas` |
| `POST /pengantaran/{pengantaran}/validasi-setoran` | `pengantaran.validasi-setoran` | `PETUGAS` | `PengantaranController@validasiSetoranKas` |

---

## 7. Kontrak Inertia Props & TypeScript Interfaces

Di `resources/js/types/index.ts`:

```typescript
export type StatusSetoranKas = 
    | 'TIDAK_ADA_KAS' 
    | 'BELUM_DISETOR' 
    | 'MENUNGGU_VALIDASI' 
    | 'TERVALIDASI_KASIR';

export interface PelangganLocation {
    id_pelanggan: number;
    nama: string;
    no_telepon: string;
    alamat: string;
    latitude: number | null;
    longitude: number | null;
    boleh_bayar_akhir: boolean;
}

export interface PengantaranCashSummary {
    total_kas_diterima: string;
    status_setoran_kas: StatusSetoranKas;
    total_transaksi_cod: number;
    id_petugas_kasir_verifikasi: number | null;
    nama_kasir_verifikasi?: string | null;
    waktu_setor_kas: string | null;
    catatan_setoran: string | null;
}

export interface PengantaranShowProps {
    auth: AuthUserProps;
    pengantaran: PengantaranDetail & PengantaranCashSummary;
    kurirOptions: KurirOption[];
    outletLocation: {
        nama: string;
        alamat: string;
        latitude: number;
        longitude: number;
    };
}
```
