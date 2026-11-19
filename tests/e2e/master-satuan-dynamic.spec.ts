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

test.describe.serial('Master Satuan Dinamis & Custom Service Units E2E Suite', () => {
    let monitor: RuntimeMonitor;

    test.beforeAll(() => {
        verifyLiveServerReachable();
        resetAndSeedDatabase();
    });

    test.beforeEach(async ({ page }) => {
        monitor = attachRuntimeMonitor(page);
    });

    test.afterEach(async () => {
        monitor.assertClean('Master Satuan Dinamis Suite');
        monitor.dispose();
    });

    test('E2E-SATUAN-01 — Petugas opens Kelola Satuan modal, creates new unit, and updates Cuci Sepatu to pasang', async ({
        page,
    }) => {
        await loginAs(page, 'PETUGAS');
        await page.goto('/layanan');

        // 1. Verify Master Layanan page has "Kelola Satuan" button
        const kelolaBtn = page.getByRole('button', { name: 'Kelola Satuan' });
        await expect(kelolaBtn).toBeVisible();

        // 2. Open Kelola Satuan modal
        await kelolaBtn.click();
        const modal = page.locator('dialog[open]');
        await expect(modal).toBeVisible();
        await expect(
            modal.getByRole('heading', { name: 'Kelola Satuan Layanan' }),
        ).toBeVisible();

        // Verify default seeded units appear in table
        await expect(modal.getByText('Kilogram (kg)')).toBeVisible();
        await expect(modal.getByText('Pieces (pcs)')).toBeVisible();
        await expect(modal.getByText('Pasang (Sepatu, Sandal, Kaus Kaki)')).toBeVisible();

        // 3. Click "Tambah Satuan"
        await modal.getByRole('button', { name: 'Tambah Satuan' }).click();

        // Fill form for new unit "lusin"
        await modal.locator('input[placeholder*="pasang, lembar"]').fill('lusin');
        await modal.locator('input[placeholder*="Pasang, Lembar"]').fill('Lusin (12 pcs)');
        await modal.locator('input[placeholder*="Khusus sepatu"]').fill('Satuan untuk 12 unit pakaian');

        // Submit form
        await modal.getByRole('button', { name: 'Simpan Satuan' }).click();

        // Verify "lusin" now appears in the table
        await expect(modal.getByText('Lusin (12 pcs)')).toBeVisible();
        await expect(modal.locator('span').filter({ hasText: /^lusin$/ })).toBeVisible();

        // Capture screenshot of Kelola Satuan Modal
        await captureScreenshot(page, '40-kelola-satuan-modal.png');

        // Close Kelola Satuan modal
        await modal.getByRole('button', { name: 'Tutup', exact: true }).click();
        await expect(modal).not.toBeVisible();

        // 4. Edit "Cuci Sepatu (REGULER)" to use unit "pasang"
        const sepatuRow = page.locator('tr').filter({ hasText: 'Cuci Sepatu' }).filter({ hasText: 'REGULER' });
        await expect(sepatuRow).toBeVisible();

        await sepatuRow.getByRole('button', { name: 'Edit' }).click();
        const editModal = page.locator('dialog[open]');
        await expect(editModal).toBeVisible();
        await expect(
            editModal.getByRole('heading', { name: 'Edit Jenis Layanan' }),
        ).toBeVisible();

        // Verify Metode Hitung is JUMLAH and Satuan select is visible
        const satuanSelect = editModal.locator('select#layanan-satuan');
        await expect(satuanSelect).toBeVisible();

        // Select "pasang"
        await satuanSelect.selectOption('pasang');

        // Submit edit form
        await editModal.getByRole('button', { name: 'Simpan Perubahan' }).click();
        await expect(editModal).not.toBeVisible();

        // Verify table row updated with unit "pasang"
        await expect(sepatuRow).toContainText('JUMLAH (pasang)');
        await expect(sepatuRow).toContainText('/pasang');

        // Capture screenshot of updated Master Layanan table
        await captureScreenshot(page, '41-cuci-sepatu-satuan-pasang.png');

        // 5. Navigate to Transaksi Create page to verify reception unit
        await page.goto('/transaksi/create');
        await expect(page.getByRole('heading', { name: 'Penerimaan Nota Baru' })).toBeVisible();

        // Select Cuci Sepatu REGULER from service dropdown
        await selectOptionByText(page.locator('select#transaksi-layanan'), 'Cuci Sepatu (REGULER)');

        // Verify quantity input label reflects "Jumlah (pasang)"
        await expect(page.locator('label[for="transaksi-kuantitas"]')).toContainText('Jumlah (pasang)');
        // Verify input adorner shows "pasang"
        await expect(page.locator('#transaksi-kuantitas ~ span')).toContainText('pasang');

        // Capture screenshot of Reception form with dynamic unit
        await captureScreenshot(page, '42-transaksi-create-satuan-pasang.png');

        await logout(page);
    });
});
