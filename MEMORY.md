# Agent Project Memory — CleanWash

Dokumen ini adalah memori status arsitektur proyek **CleanWash** untuk manusia dan AI Agent. Baca dokumen ini bersama [PRD.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/PRD.md), [AGENTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/AGENTS.md), [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md), dan [.claude/napkin.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/.claude/napkin.md) sebelum merencanakan atau mengubah kode.

> Jangan menandai pekerjaan atau phase sebagai `DONE` hanya karena kode sudah ditulis. Status `DONE` hanya sah setelah seluruh acceptance criteria, 6 Gerbang Kualitas di [napkin/PR_REVIEW_LIFECYCLE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/napkin/PR_REVIEW_LIFECYCLE.md), dan pembaruan wajib `WRITE.md` dipenuhi.

---

## 1. Project Snapshot

| Field | Current Value |
| --- | --- |
| **Product** | CleanWash — Sistem Informasi Manajemen Operasional Laundry |
| **SRS Reference** | [UTS.pdf](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/Archive/Outputtts/UTS.pdf) & [2UTS_CleanWash_Revisi_Parafrase_Format_Gambar_Jernih.docx](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/Archive/2UTS_CleanWash_Revisi_Parafrase_Format_Gambar_Jernih.docx) |
| **Current Phase** | Phase 3 — Pengantaran Multi-Pelanggan, Pelunasan Akhir, Serah Terima & Hardening |
| **Current Status** | `FINAL RELEASE READY & BRAND OVERHAULED` (Phase 1–3 + AgentsV2 + Logo & Palette Overhaul `DONE`) |
| **Last Updated** | 2026-12-02 |
| **Updated By** | Primary Agent (`Outlet Map, Delivery Ongkir, Staff WA Invite, Numeric Float Validation & Laporan Keuangan`) |

---

## 2. Product Intent

Membangun sistem informasi operasional laundry **CleanWash** berbasis web (**Laravel 12 + PHP 8.2+ + MySQL 8.4 + Inertia.js React TypeScript + Tailwind CSS**) untuk mengelola 4 aktor (*Pelanggan* sebagai pemicu/entitas, *Petugas/Kasir*, *Pegawai/Produksi*, *Petugas Pengantaran/Kurir*), 14 Use Case, 13 Class domain (+ `TahapLayanan`), dan 9 Kondisi Khusus secara konsisten, auditabel, dan bebas kehilangan konteks antar sesi pengembangan.

---

## 3. Invariants — Jangan Dilanggar

1. **Backend Laravel sebagai System of Record**: Seluruh kalkulasi tagihan, validasi voucher, perpindahan status produksi, pemotongan kompensasi, dan cek hak bayar akhir wajib dijalankan di backend service layer.
2. **Imutabilitas Snapshot Tarif (`KK-09`)**: `Transaksi.harga_satuan_snapshot` wajib disalin saat transaksi dibuat/diubah layanan; perubahan master `JenisLayanan.harga_satuan` tidak boleh mengubah nota lama.
3. **Presisi Nominal Keuangan**: Seluruh nominal uang di MySQL 8.4 wajib menggunakan `DECIMAL(12,2)` (dilarang `FLOAT`/`DOUBLE`).
4. **Klaim Voucher Atomik (`KK-03`)**: Validasi `masa_berlaku` & `status_penggunaan = TERSEDIA` serta penguncian menjadi `SUDAH_DIGUNAKAN` wajib berjalan dalam `DB::transaction()` + `lockForUpdate()`.
5. **Tahap Produksi Dinamis per Layanan**: `RiwayatStatusProduksi` wajib divalidasi terhadap `TahapLayanan` milik `JenisLayanan` (mis. layanan `perlu_setrika = false` seperti sepatu dilarang masuk tahap `Disetrika`), lengkap dengan `waktu_update` dan `id_pegawai`.
6. **Kompensasi Tertaut ke `DetailPakaian` (`KK-04`, `KK-05`)**: Laporan kerusakan/kehilangan wajib menunjuk `id_detail` pakaian spesifik dan memotong saldo tagihan transaksi secara transparan (termasuk pencatatan kelebihan ganti rugi bila > sisa tagihan).
7. **Penimbangan Ulang & Penyesuaian Status Lunas (`KK-01`)**: `timbangUlang()` wajib menghitung ulang `total_harga`; bila tadinya `LUNAS` namun tagihan bertambah, status pembayaran turun kembali ke `BELUM_LUNAS`.
8. **Pembatalan & Ubah Layanan Berbasis Tahap (`KK-02`, `KK-08`)**: `ubahLayanan()` dan `batalkanTransaksi()` wajib memeriksa `RiwayatStatusProduksi` terakhir dan menerapkan aturan biaya proses setelah pencucian (`Dicuci`) dimulai.
9. **Gerbang Hak Bayar Akhir (`KK-06`) & Isolasi Pengantaran (`KK-07`)**: Serah terima pakaian belum lunas diblokir kecuali `Pelanggan.boleh_bayar_akhir = true`. Kegagalan satu `ItemPengantaran` dan `jadwalkanUlang()` tidak boleh mengganggu status `ItemPengantaran` lain pada `Pengantaran` yang sama.
10. **Wajib Tulis `.md` Anti-Hilang Konteks**: Setiap akhir aktivitas/subtask, agent wajib membaca & memperbarui `WRITE.md` (dan `MEMORY.md`/`.claude/napkin.md` bila relevan) sebelum mengakhiri giliran atau melakukan handoff.

---

## 4. Confirmed Architecture Decisions (ADR)

| ID | Decision | Status | Reason |
| --- | --- | --- | --- |
| **ADR-001** | **Laravel 12 (PHP 8.2+)** sebagai framework backend utama | ACCEPTED | Mengikuti spesifikasi kebutuhan non-fungsional SRS CleanWash (§5.2) dan ketersediaan runtime PHP 8.4. |
| **ADR-002** | **MySQL 8.4** sebagai database relasional utama | ACCEPTED | Mengikuti SRS CleanWash (§5.2); mendukung `DECIMAL`, foreign key ketat, dan *row-level locking* (`FOR UPDATE`). |
| **ADR-003** | **Inertia.js + React + TypeScript + Tailwind CSS** untuk layer frontend | ACCEPTED | Memberikan batas tegas antara Backend (`app/`, `database/`, `routes/`) dan Frontend (`resources/js/`) sehingga subagent BE & FE bekerja optimal tanpa saling menimpa. |
| **ADR-004** | **Pemisahan Tabel `Transaksi`, `DetailPakaian`, dan `TahapLayanan`** | ACCEPTED | Memenuhi struktur Class Diagram SRS agar insiden kerusakan menunjuk item spesifik dan alur produksi mengikuti `perlu_setrika` tiap layanan. |
| **ADR-005** | **Kolom Snapshot Tarif (`harga_satuan_snapshot`) pada `Transaksi`** | ACCEPTED | Menjamin kondisi khusus `KK-09` (perubahan tarif master tidak mengubah nota lama). |
| **ADR-006** | **Tabel Asosiasi `ItemPengantaran` untuk relasi `*..*` `Transaksi`–`Pengantaran`** | ACCEPTED | Memenuhi `KK-07` agar satu kurir dapat membawa banyak transaksi lintas pelanggan dan menjadwalkan ulang satu nota gagal secara terpisah. |
| **ADR-007** | **Arsitektur Memori 3 Lapis (`WRITE.md` + `MEMORY.md` + `.claude/napkin.md`)** | ACCEPTED | Mengatasi celah `napkin.md` yang bukan log kronologis sehingga tidak ada kehilangan konteks antar sesi dan antar subagent. |
| **ADR-008** | **Orkestrasi 6 Subagent Terspesialisasi (`.agents/agents/*.md`)** | ACCEPTED | Memisahkan tanggung jawab `product-manager`, `ui-ux-designer`, `backend-developer`, `frontend-developer`, `fullstack-developer`, dan `qa-engineer` beserta *cross-agent review gate*. |
| **ADR-009** | **6 Gerbang Kualitas Adaptasi `napkin/PR_REVIEW_LIFECYCLE.md`** | ACCEPTED | Menggantikan gate Golang/Flutter dari acuan `PTT_app` menjadi gate Laravel Pint, TypeScript, PHPUnit/Pest, MySQL rollback, dan wajib isi `WRITE.md`. |
| **ADR-010** | **`App\Support\DecimalMoney` (skala 100 integer) & MySQL `3307` Terisolasi** | ACCEPTED | Runtime PHP 8.4 lokal tidak memiliki `ext-bcmath` maupun `ext-pdo_sqlite`, serta port `3306` dipakai proyek lain; seluruh aritmatika uang memakai integer skala 100 dan DB dev/test terisolasi di MySQL 8.4 port `3307`. |
| **ADR-011** | **Live Browser Regression QA (`@playwright/test`) Tanpa Mock** | ACCEPTED | Pengujian E2E browser menggunakan `@playwright/test` (`workers: 1`, `baseURL: http://127.0.0.1:8000`) terhadap server Laravel + MySQL 8.4 nyata (tanpa mock API), menghasilkan 28 screenshot bukti sekuensial di `docs/qa/screenshots/` dan laporan resmi di `docs/qa/QA_REGRESSION_REPORT.md`. |
| **ADR-012** | **CleanWash Design System (`Crisp Laundry-Tech Atelier`) & Bundled Fonts/Icons** | ACCEPTED | Sistem desain terpadu oleh subagent `ui-ux-designer` (`docs/design/DESIGN_SYSTEM.md`) memakai palet Deep Petrol Teal + Fresh Teal-Emerald, font lokal `@fontsource/plus-jakarta-sans` & `@fontsource/jetbrains-mono` (`tabular-nums`), dan ikon `lucide-react` tanpa ketergantungan CDN eksternal. |
| **ADR-013** | **Enforcement Lifecycle AgentsV2 & Canonical Documentation Gate** | ACCEPTED | Penerapan tata kelola AgentsV2 6-Phase: Intake -> Docs Gate (penulisan `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/TASKS.md` kanonikal Bahasa Inggris) -> Assembly -> Build -> Multi-Stage Review -> Docs Sync. |
| **ADR-014** | **Dedicated Public Web Profile & Instant Tracking pada Root URL (`/`)** | ACCEPTED | Route `GET /` dialihkan melayani halaman publik atelier (`Welcome.tsx` + `LandingController`) dengan asset AI resolusi tinggi di `public/images/`, widget pelacak nota instan `/lacak/{nota}`, katalog tarif, dan jam operasional. |
| **ADR-015** | **Mobile-First Operator Produksi & Universal Copyright by Yoga Attribution** | ACCEPTED | Optimalisasi layar smartphone (`390px`) untuk antrean kerja `Pegawai Produksi` (`/produksi`) via horizontal scrollable pills & tombol aksi 48px, serta penanaman hak cipta resmi "Copyright by Yoga" di seluruh halaman dan nota cetak. |
| **ADR-016** | **Mobile-First Kurir Ergonomics & Public Digital Receipt Viewing (`/nota/{nota}`)** | ACCEPTED | Penyediaan Mobile Bottom Navigation Bar (`nav.fixed.bottom-0`) per peran, layout kartu mobile kurir dengan aksi one-tap call `tel:` & direct Google Maps, default form nota kosong, dan akses publik cetak nota resmi tanpa login. |
| **ADR-017** | **Bespoke Hydro-Textile Monogram & Atelier French Navy Color Palette Overhaul** | ACCEPTED | Menggantikan logo template generik `<Droplets>` dengan monogram vektor bespoke `CleanWashLogo.tsx` (kurva putaran air C + rajutan serat kain W + bintang permata) dan merombak palet teal SaaS generik ke Atelier French Navy (`#0B132B`) & Royal Cobalt (`#2563EB` / `#1D4ED8` / `#EFF6FF`) di seluruh 15 halaman dan komponen. |
| **ADR-018** | **Leaflet.js + OpenStreetMap Multi-Stop Route Visualization for Couriers** | ACCEPTED | Menggunakan Leaflet.js + OpenStreetMap (OSM) gratis tanpa API key/billing Google untuk memetakan rute kurir multi-stop, custom SVG divIcons stop pins (#1, #2, ...) berkode warna status, polyline rute, dan fallback direct Google Maps navigation. |
| **ADR-019** | **Atomic Cash on Delivery Payment & Cashier Separation of Duties Reconciliation** | ACCEPTED | Pembayaran COD di pintu pelanggan diselesaikan dengan mencatat transaksi pelunasan DB atomik (`TUNAI_COD`) sebelum evaluasi serah terima pakaian (`sisa_tagihan = '0.00'`, 100% kepatuhan `KK-06`), dilengkapi widget digital wallet kas kurir dan gerbang rekonsiliasi kas oleh kasir loket (*Separation of Duties*). |

---

## 5. Phase Progress Summary

Status yang diizinkan: `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `DONE`.

| Phase | Scope | Status | Started | Completed | Evidence |
| --- | --- | --- | --- | --- | --- |
| **Phase 0 (Docs)** | PRD, AGENTS.md, 4 Subagent, Napkin & Context Ledger | `DONE` | 2026-11-10 | 2026-11-10 | [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#001` |
| **Phase 1** | Fondasi Sistem, Master Data & Penerimaan Transaksi (DP & Voucher) | `DONE` | 2026-11-10 | 2026-11-10 | [PHASE_1_CONTRACTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_1_CONTRACTS.md), [PHASE_1_CLOSING_EVIDENCE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_1_CLOSING_EVIDENCE.md), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#002`–`#009` |
| **Phase 2** | Operasional Produksi, Timbang Ulang, Ubah/Batal & Kompensasi Insiden | `DONE` | 2026-11-10 | 2026-11-10 | [PHASE_2_CONTRACTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_2_CONTRACTS.md), [PHASE_2_CLOSING_EVIDENCE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_2_CLOSING_EVIDENCE.md), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#010`–`#016` |
| **Phase 3** | Pengantaran Multi-Pelanggan, Pelunasan Akhir, Serah Terima & Hardening | `DONE` | 2026-11-10 | 2026-11-10 | [PHASE_3_CONTRACTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_3_CONTRACTS.md), [PHASE_3_CLOSING_EVIDENCE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_3_CLOSING_EVIDENCE.md), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#017`–`#022` |
| **Live Browser QA** | Subagent `qa-engineer`, Playwright E2E Regression Suite (`REG-00`–`REG-05`), & 28-Screenshot Report | `DONE` | 2026-11-10 | 2026-11-10 | [QA_REGRESSION_REPORT.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/qa/QA_REGRESSION_REPORT.md), [regression-cleanwash.spec.ts](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/tests/e2e/regression-cleanwash.spec.ts), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#023`–`#024` |
| **UI/UX Overhaul** | Subagent `ui-ux-designer`, Design System, App Shell & Role-Based Ergonomics Redesign + Re-QA | `DONE` | 2026-11-11 | 2026-11-11 | [DESIGN_SYSTEM.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/design/DESIGN_SYSTEM.md), [PAGE_BLUEPRINTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/design/PAGE_BLUEPRINTS.md), [QA_REGRESSION_REPORT.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/qa/QA_REGRESSION_REPORT.md), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#025`–`#033` |
| **AgentsV2 Enhancement** | Web Profile Landing Page, AI Imagery, Mobile Produksi Ergonomics, Universal Copyright by Yoga, & Docs Alignment | `DONE` | 2026-11-17 | 2026-11-17 | [docs/PRD.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/PRD.md), [docs/ARCHITECTURE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/ARCHITECTURE.md), [docs/TASKS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/TASKS.md), [landing-and-mobile.spec.ts](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/tests/e2e/landing-and-mobile.spec.ts), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#034`–`#037` |
| **Mobile Ergonomics & Public Nota** | Mobile Bottom Nav, Kartu Kurir & Tombol Call/Maps, Form Default Bersih, & Cetak Nota Publik | `DONE` | 2026-11-18 | 2026-11-18 | [landing-and-mobile.spec.ts](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/tests/e2e/landing-and-mobile.spec.ts), [32-mobile-kurir-run-sheet.png](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/qa/screenshots/32-mobile-kurir-run-sheet.png), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#038` |
| **Courier Map & COD** | Leaflet Multi-Stop Map, Pin GPS, Pembayaran COD (KK-06 Atomic), Cash-on-Hand Tracker & Rekonsiliasi Kas | `DONE` | 2026-11-19 | 2026-11-19 | [COURIER_MAPS_AND_CASH_SPEC.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/COURIER_MAPS_AND_CASH_SPEC.md), [courier-map-and-cod.spec.ts](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/tests/e2e/courier-map-and-cod.spec.ts), 4 Screenshots (`34`–`37`), & [WRITE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/WRITE.md) Entry `#042`–`#043` |

---

## 6. Detailed 3-Phase Checklist

### Phase 1 — Fondasi Sistem, Master Data & Penerimaan Transaksi (DP & Voucher)
- [x] `P1-01` (`product-manager`): Breakdown task detail & kontrak payload Inertia/Request Phase 1 ([PHASE_1_CONTRACTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_1_CONTRACTS.md)).
- [x] `P1-02` (`fullstack-developer`): Scaffolding Laravel 12 + MySQL 8.4 + Inertia React TS + Tailwind + CI Workflow.
- [x] `P1-03` (`backend-developer`): Migrasi seluruh tabel MySQL 8.4, seeder aktor/role (`Petugas`, `Pegawai`, `PetugasPengantaran`), Auth & RBAC Policy.
- [x] `P1-04` (`backend-developer`): CRUD Master `Pelanggan` (`boleh_bayar_akhir`), `JenisLayanan` + `TahapLayanan`, dan `Voucher`.
- [x] `P1-05` (`backend-developer`): Engine Penerimaan `Transaksi` + `DetailPakaian`, `harga_satuan_snapshot` (`KK-09`), validasi/lock atomik `Voucher` (`KK-03`), DP `Pembayaran`, & automated tests.
- [x] `P1-06` (`frontend-developer`): UI Login, App Shell per peran, Master CRUD pages, dan Form Kasir Penerimaan Nota dinamis.
- [x] `P1-07` (`fullstack-developer` + `product-manager`): Halaman Detail & Cetak Nomor Nota, integrasi E2E Phase 1, audit 6 Gerbang, & Phase 1 Sign-off ([PHASE_1_CLOSING_EVIDENCE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_1_CLOSING_EVIDENCE.md)).

### Phase 2 — Operasional Produksi, Timbang Ulang, Penyesuaian & Kompensasi Insiden
- [x] `P2-01` (`product-manager`): Spesifikasi aturan selisih ubah layanan, biaya pembatalan setelah cuci, dan formula kompensasi ([PHASE_2_CONTRACTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_2_CONTRACTS.md)).
- [x] `P2-02` (`backend-developer`): `ProduksiService` (`timbangUlang` + hitung ulang harga `KK-01`, state machine `RiwayatStatusProduksi` sesuai `TahapLayanan`).
- [x] `P2-03` (`backend-developer`): `ubahLayanan()` (`KK-02`) dan `batalkanTransaksi()` (`KK-08`) + unit/feature tests.
- [x] `P2-04` (`backend-developer`): `KompensasiService` untuk `LaporanKerusakanKehilangan` per `DetailPakaian` (`KK-04`, `KK-05`) + tests.
- [x] `P2-05` (`frontend-developer`): UI Antrean Produksi `Pegawai` (progres tahapan dinamis, timbang ulang, lapor insiden) & UI Ubah/Batal di sisi `Petugas`.
- [x] `P2-06` (`fullstack-developer` + `product-manager`): Integrasi notifikasi/indikator lintas aktor, E2E tests Phase 2, audit 6 Gerbang, & Phase 2 Sign-off ([PHASE_2_CLOSING_EVIDENCE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_2_CLOSING_EVIDENCE.md)).

### Phase 3 — Pengantaran Multi-Pelanggan, Pelunasan Akhir, Serah Terima & Hardening
- [x] `P3-01` (`product-manager`): Matriks UAT lengkap 14 Use Case & 9 Kondisi Khusus + spesifikasi Dashboard/Audit view ([PHASE_3_CONTRACTS.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_3_CONTRACTS.md)).
- [x] `P3-02` (`backend-developer`): `PengantaranService` (`Pengantaran` + `ItemPengantaran` `*..*`, status berurutan, `jadwalkanUlang` independen `KK-07`).
- [x] `P3-03` (`backend-developer`): `SerahTerimaService` (`cekHakBayarAkhir` `KK-06`, `catatPelunasan`, `updateStatusLunas`) & endpoint Dashboard/Audit Log.
- [x] `P3-04` (`frontend-developer`): UI Kurir (`PetugasPengantaran`), modal Pelunasan & Serah Terima Kasir, Dashboard & Audit Trail viewer.
- [x] `P3-05` (`fullstack-developer` + `product-manager`): Security & NFR audit (RBAC, CSRF, N+1, decimal precision, backup/restore check), UAT 14 Use Case & 9 Kondisi Khusus, & Final Release Sign-off ([PHASE_3_CLOSING_EVIDENCE.md](file:///home/yoga/Data/Kuliah/Sistem%20Informasi/docs/phases/PHASE_3_CLOSING_EVIDENCE.md)).
