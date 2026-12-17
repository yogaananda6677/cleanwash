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

test.describe.serial('Numeric-Only Inputs & Dynamic Shoe Terms E2E Suite', () => {
    let monitor: RuntimeMonitor;

    test.beforeAll(() => {
        verifyLiveServerReachable();
        resetAndSeedDatabase();
    });

    test.beforeEach(async ({ page }) => {
        monitor = attachRuntimeMonitor(page);
    });

    test.afterEach(async () => {
        monitor.assertClean('Numeric Input & Shoe Terms Suite');
        monitor.dispose();
    });

    test('E2E-NUM-01 — Strict numeric inputs block letters & dynamic terminology for Cuci Sepatu creates nota without clothes confusion', async ({
        page,
    }) => {
        await loginAs(page, 'PETUGAS');
        await page.goto('/transaksi/create');

        // 1. Select Customer Siti Aminah
        await selectOptionByText(page.locator('#transaksi-pelanggan'), 'Siti Aminah');

        // 2. Select "Cuci Sepatu"
        await selectOptionByText(page.locator('#transaksi-layanan'), 'Cuci Sepatu');

        // 3. Verify Dynamic Section 2 Terminology adapts to Shoes
        await expect(
            page.getByRole('heading', {
                name: 'Rincian Sepatu / Alas Kaki yang Diterima',
            }),
        ).toBeVisible();

        await expect(
            page.getByText(
                'Catat rincian fisik sepatu (merk, model, warna) untuk identifikasi pencucian dan perlindungan klaim insiden.',
            ),
        ).toBeVisible();

        // Verify column labels
        await expect(page.getByText('Merk / Jenis Sepatu')).toBeVisible();
        await expect(page.locator('label[for="transaksi-kuantitas"]')).toHaveText('Jumlah (pasang)');
        await expect(page.locator('label[for="detail-potong-0"]')).toHaveText('Jumlah (pasang)');

        // 4. Verify intelligent auto-prefill
        const jenisInput = page.locator('#detail-jenis-0');
        await expect(jenisInput).toHaveValue('Sepatu');

        const qtyInput = page.locator('#transaksi-kuantitas');
        await expect(qtyInput).toHaveValue('1');

        const potongInput = page.locator('#detail-potong-0');
        await expect(potongInput).toHaveValue('1');

        // 5. Test strict numeric keyboard interception on quantity input
        await qtyInput.focus();
        await page.keyboard.type('jj'); // Attempting to type 'jj' (like in user screenshot)
        // Verify 'jj' was completely blocked and never entered
        await expect(qtyInput).toHaveValue('1');

        // Clear and type '2'
        await qtyInput.fill('');
        await page.keyboard.type('xyz');
        await expect(qtyInput).toHaveValue('');
        await page.keyboard.type('2');
        await expect(qtyInput).toHaveValue('2');

        // Verify potongInput was automatically synced to 2
        await expect(potongInput).toHaveValue('2');

        // 6. Test strict numeric keyboard interception on potongInput
        await potongInput.focus();
        await page.keyboard.type('abc');
        await expect(potongInput).toHaveValue('2');

        // 7. Test strict numeric input on DP input
        const dpInput = page.locator('#transaksi-dp');
        await dpInput.focus();
        await page.keyboard.type('letters');
        await expect(dpInput).toHaveValue('0');
        await dpInput.fill('');
        await page.keyboard.type('15000');
        await expect(dpInput).toHaveValue('15000');

        // Capture screenshot of numeric-only input and shoe terminology
        await captureScreenshot(page, '43-numeric-only-input-prevent-letters.png');

        // Customize the shoe description to verify cashier can still type details
        await jenisInput.fill('Sneakers Nike Air Jordan Putih');
        await page.locator('#detail-kondisi-0').fill('Noda lumpur ringan di midsole');

        await captureScreenshot(page, '44-rincian-sepatu-dynamic-terms.png');

        // 8. Submit form directly
        const submitBtn = page.getByRole('button', {
            name: /Terbitkan Nota & Simpan Transaksi|Terbitkan Nota/i,
        });
        await submitBtn.click();

        // 9. Verify navigation to the new transaction show page
        await page.waitForURL(/\/transaksi\/CW-/);
        await expect(page.getByRole('heading', { name: /Detail Nota/i })).toBeVisible();

        // Verify Show page also reflects dynamic shoe terminology
        await expect(
            page.getByRole('heading', {
                name: /Rincian Sepatu \/ Alas Kaki yang Diterima/i,
            }),
        ).toBeVisible();
        await expect(page.getByText('Total 2 pasang')).toBeVisible();
        await expect(page.getByText('Sneakers Nike Air Jordan Putih')).toBeVisible();
        await expect(page.getByText('2 pasang').first()).toBeVisible();

        await logout(page);
    });
});
