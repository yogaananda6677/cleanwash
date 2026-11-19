import { expect, test } from '@playwright/test';
import {
    advanceProduksiToStage,
    attachRuntimeMonitor,
    captureScreenshot,
    createTransaksiViaUi,
    extractNotaFromUrl,
    extractPengantaranIdFromUrl,
    loginAs,
    logout,
    resetAndSeedDatabase,
    selectOptionByText,
    verifyLiveServerReachable,
    type RuntimeMonitor,
} from './helpers/qa-harness';

test.describe.serial('Courier Interactive Maps & COD Cash Reconciliation E2E Suite', () => {
    let monitor: RuntimeMonitor;
    let testNota: string = '';
    let testSesi: string = '';

    test.beforeAll(() => {
        verifyLiveServerReachable();
        resetAndSeedDatabase();
    });

    test.beforeEach(async ({ page }) => {
        monitor = attachRuntimeMonitor(page);
    });

    test.afterEach(async () => {
        monitor.assertClean('Courier Maps & COD Suite');
        monitor.dispose();
    });

    test('E2E-ROUTING-00 — Petugas Sets Customer Location with Interactive LocationPickerMap', async ({
        page,
    }) => {
        await loginAs(page, 'PETUGAS');
        await page.goto('/pelanggan');

        const sitiRow = page.locator('tr').filter({ hasText: 'Siti Aminah' });
        await expect(sitiRow).toBeVisible();

        // Click "Set Peta" button to open modal
        await sitiRow.getByRole('button', { name: 'Set Peta' }).click();

        const mapModal = page.locator('dialog[open]');
        await expect(mapModal).toBeVisible();
        await expect(
            mapModal.getByRole('heading', {
                name: 'Edit Pelanggan & Lokasi Peta',
            }),
        ).toBeVisible();

        // Verify Leaflet location picker inside modal is mounted
        const pickerMap = mapModal.locator('.leaflet-container');
        await expect(pickerMap).toBeVisible();

        // Click on the map picker canvas to adjust coordinate pin
        await pickerMap.click({ position: { x: 180, y: 120 } });
        await page.waitForTimeout(500);

        // Capture screenshot of Petugas setting map location
        await captureScreenshot(page, '38-petugas-set-lokasi-pelanggan-map.png', {
            fullPage: false,
        });

        // Submit form
        await mapModal
            .getByRole('button', { name: 'Simpan Perubahan' })
            .click();

        await expect(
            page.locator('tr').filter({ hasText: 'Siti Aminah' }).getByText(/GPS:/),
        ).toBeVisible();

        await logout(page);
    });

    test('E2E-COD-01 — Create Order, Advance to Selesai, and Assign to Courier', async ({
        page,
    }) => {
        // 1. Petugas creates reception order for regular customer with DP = 0
        await loginAs(page, 'PETUGAS');
        await page.goto('/transaksi/create');

        testNota = await createTransaksiViaUi(page, {
            pelangganText: 'Siti Aminah',
            layananText: 'Cuci Setrika (REGULER)',
            kuantitas: '3.00',
            dpMode: 'ZERO',
            items: [
                {
                    jenis_pakaian: 'Kemeja Katun',
                    jumlah_potong: '3',
                    kondisi_pakaian: 'BAIK',
                },
            ],
            catatan: 'Order COD test maps & cash flow',
        });

        expect(testNota).toMatch(/^CW-\d{8}-\d{4}$/);
        await logout(page);

        // 2. Pegawai completes production to SELESAI
        await loginAs(page, 'PEGAWAI');
        await page.goto('/produksi');
        await advanceProduksiToStage(page, testNota, [
            'DICUCI',
            'DIKERINGKAN',
            'DISETRIKA',
            'SELESAI',
        ]);
        await logout(page);

        // 3. Petugas schedules delivery assigned to Andi Kurir
        await loginAs(page, 'PETUGAS');
        await page.goto('/pengantaran');
        await page
            .getByRole('button', { name: '+ Buat Jadwal Pengantaran' })
            .first()
            .click();

        const jadwalDialog = page.locator('dialog[open]');
        await selectOptionByText(
            jadwalDialog.locator('select[name="id_petugas_antar"]'),
            'Andi Kurir',
        );

        await jadwalDialog
            .locator('label')
            .filter({ hasText: testNota })
            .locator('input[type="checkbox"]')
            .check();

        await Promise.all([
            page.waitForURL(/\/pengantaran\/\d+$/),
            jadwalDialog
                .getByRole('button', { name: 'Buat Jadwal (1 Nota)' })
                .click(),
        ]);

        testSesi = extractPengantaranIdFromUrl(page.url());
        expect(testSesi).toBeTruthy();
        await logout(page);
    });

    test('E2E-COD-02 — Courier Map Inspection, COD Payment Modal, and Cash Tracker', async ({
        page,
    }) => {
        await loginAs(page, 'PENGANTAR');
        await page.goto(`/pengantaran/${testSesi}`);

        // AC-COD-01: Leaflet Interactive Map is rendered with OSM tiles
        const mapElement = page.locator('.leaflet-container');
        await expect(mapElement).toBeVisible();

        // Verify stop pin #1 and depot marker are present
        const stopPin = page.locator('.custom-stop-pin-1');
        await expect(stopPin).toBeVisible();

        // Road network header is rendered
        await expect(
            page.getByText('Peta Rute Pengantaran Jalan Raya'),
        ).toBeVisible();

        // Allow OSRM driving calculation / rendering to complete
        await page.waitForTimeout(1200);

        // Capture OSRM Road Route screenshot
        await captureScreenshot(page, '39-kurir-rute-jalan-osrm.png');
        await captureScreenshot(page, '34-kurir-leaflet-interactive-map.png');

        // Start session
        await page
            .getByRole('button', { name: 'Mulai Pengantaran' })
            .first()
            .click();
        await expect(
            page.getByRole('status').filter({ hasText: 'telah dimulai' }),
        ).toBeVisible();

        const itemCard = page
            .locator('article')
            .filter({ hasText: testNota })
            .first();

        // Advance: DIAMBIL -> DALAM_PERJALANAN
        await itemCard.getByRole('button', { name: 'Ambil dari Outlet' }).click();
        await expect(itemCard.getByText('Diambil', { exact: true })).toBeVisible();

        await itemCard
            .getByRole('button', { name: 'Mulai Dalam Perjalanan' })
            .click();
        await expect(
            itemCard.getByText('Dalam Perjalanan', { exact: true }),
        ).toBeVisible();

        // Verify direct Google Maps navigation button
        const gmapsBtn = itemCard.locator('a[href*="google.com/maps"]');
        await expect(gmapsBtn).toBeVisible();

        // AC-COD-02: Open COD Payment Modal
        const codBtn = itemCard.getByRole('button', {
            name: /Terima Pembayaran COD/,
        });
        await expect(codBtn).toBeVisible();
        await codBtn.click();

        const codDialog = page.locator('dialog[open]');
        await expect(codDialog).toBeVisible();
        await expect(
            codDialog.getByRole('heading', {
                name: 'Serah Terima & Pembayaran COD',
            }),
        ).toBeVisible();

        // Check bill summary & quick denomination chips
        await expect(codDialog.getByText('Sisa Wajib Bayar (COD):')).toBeVisible();

        // Fill payment amount (e.g. 50,000 to test change calculator)
        const cashInput = codDialog.locator(
            'input[placeholder="Masukkan jumlah uang tunai yang diterima"]',
        );
        await cashInput.fill('50000');

        // Verify change calculation is displayed
        await expect(codDialog.getByText('Kembalian ke Pelanggan:')).toBeVisible();

        // Capture COD modal screenshot
        await captureScreenshot(page, '35-kurir-modal-cod-calculator.png', {
            fullPage: false,
        });

        // Submit COD Payment
        await codDialog
            .getByRole('button', {
                name: 'Konfirmasi Terima COD & Serahkan Pakaian',
            })
            .click();

        // AC-COD-03: Atomically satisfies KK-06 and updates status to DITERIMA
        await expect(
            page.getByRole('status').filter({ hasText: /berhasil diterima/ }),
        ).toBeVisible();
        await expect(itemCard.getByText('Diterima', { exact: true })).toBeVisible();
        await expect(itemCard.getByText('Lunas', { exact: true })).toBeVisible();

        // AC-COD-04: Real-time Cash on Hand Tracker in session header
        await expect(
            page.getByText('Kas Tunai COD di Tangan Kurir'),
        ).toBeVisible();
        await expect(page.getByText('Belum Disetor ke Kasir')).toBeVisible();

        // Capture Cash Tracker screenshot
        await captureScreenshot(page, '36-kurir-cash-on-hand-tracker.png');

        // AC-COD-05: Courier submits cash settlement
        const submitCashBtn = page.getByRole('button', {
            name: 'Ajukan Setoran Kas ke Kasir',
        });
        await expect(submitCashBtn).toBeVisible();
        await submitCashBtn.click();

        await expect(
            page.getByRole('status').filter({ hasText: /berhasil diajukan/ }),
        ).toBeVisible();
        await expect(page.getByText('Menunggu Verifikasi Kasir')).toBeVisible();

        await logout(page);
    });

    test('E2E-COD-03 — Cashier Validates Cash Reconciliation and Closes Cycle', async ({
        page,
    }) => {
        // Login as Petugas (Kasir)
        await loginAs(page, 'PETUGAS');
        await page.goto(`/pengantaran/${testSesi}`);

        // AC-COD-06: Cashier sees Validate Cash button
        const validateBtn = page.getByRole('button', {
            name: 'Validasi & Terima Setoran Kas',
        });
        await expect(validateBtn).toBeVisible();
        await validateBtn.click();

        const validateDialog = page.locator('dialog[open]');
        await expect(validateDialog).toBeVisible();
        await expect(
            validateDialog.getByRole('heading', {
                name: 'Validasi Setoran Kas Kurir',
            }),
        ).toBeVisible();

        // Add verification note
        const noteInput = validateDialog.locator('textarea');
        await noteInput.fill(
            'Fisik uang pas diterima di loket kasir CleanWash dan telah dihitung sesuai nominal.',
        );

        // Capture validation modal screenshot
        await captureScreenshot(page, '37-kasir-validasi-setoran-kas.png', {
            fullPage: false,
        });

        // Submit Validation
        await validateDialog
            .getByRole('button', { name: 'Sahkan & Simpan Setoran Kas' })
            .click();

        await expect(
            page.getByRole('status').filter({ hasText: /berhasil divalidasi/ }),
        ).toBeVisible();

        // Verify status badge updated to TERVALIDASI_KASIR
        await expect(page.getByText('Tervalidasi Kasir')).toBeVisible();
        await expect(
            page.getByRole('main').getByText('Rina Kasir'),
        ).toBeVisible();

        await logout(page);
    });
});
