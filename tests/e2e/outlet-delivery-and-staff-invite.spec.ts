import { expect, test } from '@playwright/test';
import {
    attachRuntimeMonitor,
    captureScreenshot,
    loginAs,
    logout,
    resetAndSeedDatabase,
    selectOptionByText,
    verifyLiveServerReachable,
    type RuntimeMonitor,
} from './helpers/qa-harness';

test.describe.serial('Outlet Location, Delivery Ongkir, Staff WA Invite & Financial Report E2E', () => {
    let monitor: RuntimeMonitor;

    test.beforeAll(() => {
        verifyLiveServerReachable();
        resetAndSeedDatabase();
    });

    test.beforeEach(async ({ page }) => {
        monitor = attachRuntimeMonitor(page);
    });

    test.afterEach(async () => {
        monitor.assertClean('Outlet Delivery & Staff Invite Suite');
        monitor.dispose();
    });

    test('E2E-01 — Pengaturan Outlet Map & Float/No-String Input Validation', async ({
        page,
    }) => {
        await loginAs(page, 'PETUGAS');
        await page.goto('/pengaturan-outlet');

        await expect(
            page.getByRole('heading', { name: /Pengaturan Outlet & Ongkir/i }),
        ).toBeVisible();

        // Verify Leaflet map container renders
        await expect(page.locator('.leaflet-container')).toBeVisible();

        // Verify float works (1.50) and letters are blocked
        const radiusInput = page.locator('#radius_bebas_ongkir_km');
        await radiusInput.fill('');
        await radiusInput.pressSequentially('1.abc50');
        await expect(radiusInput).toHaveValue('1.50');

        await page.getByRole('button', { name: /Simpan Pengaturan/i }).click();
        await expect(page.getByText(/berhasil disimpan/i)).toBeVisible();

        await captureScreenshot(page, '45-pengaturan-lokasi-outlet-map.png');
    });

    test('E2E-02 — Transaksi Delivery Ongkir, Float Weight & Ubah Metode Pengambilan', async ({
        page,
    }) => {
        await loginAs(page, 'PETUGAS');
        await page.goto('/transaksi/create');

        await selectOptionByText(page.locator('#transaksi-pelanggan'), 'Siti Aminah');
        await selectOptionByText(page.locator('#transaksi-layanan'), 'Cuci Setrika');

        // Verify float weight input works and blocks letters
        const qtyInput = page.locator('#transaksi-kuantitas');
        await qtyInput.fill('');
        await qtyInput.pressSequentially('2.xyz75');
        await expect(qtyInput).toHaveValue('2.75');

        await page.locator('#detail-jenis-0').fill('Kemeja & Celana');
        await page.locator('#detail-potong-0').fill('6');
        await page.locator('#detail-kondisi-0').fill('Baik');

        // Select Diantar Kurir
        await page.getByText('Diantar Kurir ke Rumah').click();
        await expect(page.getByText('Biaya Pengantaran')).toBeVisible();

        await page.getByRole('button', { name: /Terbitkan Nota & Simpan/i }).click();
        await expect(page).toHaveURL(/\/transaksi\/CW-/);

        await expect(page.getByText(/Diantar Kurir/i).first()).toBeVisible();
        await captureScreenshot(page, '46-transaksi-delivery-ongkir.png');

        // Test Ubah Metode Pengambilan Modal
        await page.getByRole('button', { name: /Ubah Metode/i }).click();
        await expect(
            page.getByRole('heading', { name: /Ubah Metode Pengambilan Cucian/i }),
        ).toBeVisible();
        await page.getByText(/Ambil Sendiri di Outlet \(Rp 0\)/i).click();
        await page.getByRole('button', { name: /Simpan Perubahan/i }).click();
        await expect(page.getByText(/Ambil Sendiri di Outlet/i).first()).toBeVisible();
    });

    test('E2E-03 — Kelola Staf WhatsApp Invitation & Candidate Self-Activation', async ({
        page,
    }) => {
        await loginAs(page, 'PETUGAS');
        await page.goto('/staf');

        await expect(
            page.getByRole('heading', { name: /Kelola Akun Staf/i }),
        ).toBeVisible();

        await page.getByRole('button', { name: /Undang Calon Staf/i }).click();
        await page.locator('#invite_nama').fill('Kurir Test E2E');
        await page.locator('#invite_email').fill('kurir.e2e@cleanwash.test');
        await page.locator('#invite_no_whatsapp').fill('081299988877');
        await page.locator('#invite_role').selectOption('PENGANTAR');
        await page.getByRole('button', { name: /Buat Undangan & Generate Link WA/i }).click();

        await expect(page.getByText('Kurir Test E2E').first()).toBeVisible();
        await captureScreenshot(page, '47-kelola-staf-wa-invitation.png');

        // Extract activation URL from WhatsApp href or data
        const waLink = page.locator('a[href*="wa.me"]').first();
        const waHref = await waLink.getAttribute('href');
        expect(waHref).toBeTruthy();
        const decodedText = decodeURIComponent(waHref ?? '');
        const match = decodedText.match(/https?:\/\/[^\s]+\/aktivasi\/[a-f0-9]+/i);
        expect(match).toBeTruthy();
        const aktivasiPath = new URL(match![0]).pathname;

        // Logout and activate as candidate
        await logout(page);
        await page.goto(aktivasiPath);
        await expect(page.getByText('Kurir Test E2E').first()).toBeVisible();

        await page.locator('#password').fill('PasswordKuat123!');
        await page.locator('#password_confirmation').fill('PasswordKuat123!');
        await page.getByRole('button', { name: /Aktifkan Akun/i }).click();

        await expect(page).toHaveURL(/\/dashboard/);
        await captureScreenshot(page, '48-aktivasi-akun-staf.png');
    });

    test('E2E-04 — Sistem Informasi Laporan Keuangan Terintegrasi', async ({
        page,
    }) => {
        await loginAs(page, 'PETUGAS');
        await page.goto('/laporan-keuangan');

        await expect(
            page.getByRole('heading', { name: /Laporan Keuangan/i }),
        ).toBeVisible();
        await expect(page.getByText('Total Omzet Bersih')).toBeVisible();
        await expect(page.getByText('Total Kas Masuk')).toBeVisible();
        await expect(
            page.getByText('Struktur Pendapatan & Pengurang Tagihan'),
        ).toBeVisible();
        await expect(
            page.getByText('Rekonsiliasi Kas Masuk & Setoran COD Kurir'),
        ).toBeVisible();
        await expect(
            page.getByText('Performa Pendapatan per Jenis Layanan'),
        ).toBeVisible();

        await captureScreenshot(page, '49-laporan-keuangan.png');
    });
});
