<?php

namespace App\Http\Controllers;

use App\Enums\StatusPembayaran;
use App\Services\LaporanKeuanganService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LaporanKeuanganController extends Controller
{
    public function __construct(
        private readonly LaporanKeuanganService $laporanKeuanganService
    ) {}

    public function index(Request $request): Response
    {
        $this->authorize('audit.viewAny');

        $filters = $this->extractFilters($request);

        return Inertia::render('LaporanKeuangan/Index', [
            'report' => $this->laporanKeuanganService->generateReport($filters),
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $this->authorize('audit.viewAny');

        $filters = $this->extractFilters($request);
        $report = $this->laporanKeuanganService->generateReport($filters);
        $filename = 'laporan-keuangan-cleanwash-'.now('Asia/Jakarta')->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($report): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM for Excel compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Nomor Nota',
                'Tanggal Penerimaan',
                'Pelanggan',
                'Layanan',
                'Kuantitas',
                'Satuan',
                'Metode Pengambilan',
                'Subtotal Layanan',
                'Biaya Ongkir',
                'Potongan Voucher',
                'Kompensasi Insiden',
                'Biaya Pembatalan',
                'Total Tagihan',
                'Total Dibayar',
                'Sisa Tagihan',
                'Pengembalian Pelanggan',
                'Status Pembayaran',
                'Status Transaksi',
            ]);

            foreach ($report['items'] as $row) {
                fputcsv($handle, [
                    $row['nomor_nota'],
                    $row['tanggal_penerimaan'],
                    $row['pelanggan_nama'],
                    $row['layanan_nama'],
                    $row['kuantitas'],
                    $row['satuan'],
                    $row['metode_pengambilan'],
                    $row['subtotal_layanan'],
                    $row['biaya_ongkir'],
                    $row['nilai_voucher'],
                    $row['total_kompensasi'],
                    $row['biaya_pembatalan'],
                    $row['total_harga'],
                    $row['total_dibayar'],
                    $row['sisa_tagihan'],
                    $row['total_pengembalian'],
                    $row['status_pembayaran'],
                    $row['status_transaksi'],
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array{tanggal_dari: string, tanggal_sampai: string, status_pembayaran: string}
     */
    private function extractFilters(Request $request): array
    {
        $tanggalDari = trim((string) $request->query('tanggal_dari', ''));
        $tanggalSampai = trim((string) $request->query('tanggal_sampai', ''));
        $rawStatus = strtoupper(trim((string) $request->query('status_pembayaran', '')));
        $statusPembayaran = in_array($rawStatus, StatusPembayaran::values(), true) ? $rawStatus : '';

        return [
            'tanggal_dari' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggalDari) ? $tanggalDari : '',
            'tanggal_sampai' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggalSampai) ? $tanggalSampai : '',
            'status_pembayaran' => $statusPembayaran,
        ];
    }
}
