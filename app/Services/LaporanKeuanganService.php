<?php

namespace App\Services;

use App\Enums\JenisBayar;
use App\Enums\MetodeBayar;
use App\Enums\StatusPembayaran;
use App\Enums\StatusSetoranKas;
use App\Enums\StatusTransaksi;
use App\Models\Pengantaran;
use App\Models\Transaksi;
use App\Support\DecimalMoney;
use BackedEnum;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class LaporanKeuanganService
{
    public function __construct(
        private readonly PembayaranService $pembayaranService
    ) {}

    /**
     * Build integrated financial report across transactions, payments, vouchers, ongkir,
     * incident compensations, courier COD cash handovers, and pay-later receivables.
     *
     * @param  array{tanggal_dari?: string|null, tanggal_sampai?: string|null, status_pembayaran?: string|null}  $filters
     * @return array<string, mixed>
     */
    public function generateReport(array $filters = []): array
    {
        $tanggalDari = trim((string) ($filters['tanggal_dari'] ?? ''));
        $tanggalSampai = trim((string) ($filters['tanggal_sampai'] ?? ''));
        $rawStatus = strtoupper(trim((string) ($filters['status_pembayaran'] ?? '')));
        $statusPembayaran = in_array($rawStatus, StatusPembayaran::values(), true) ? $rawStatus : '';

        $startAt = $tanggalDari !== ''
            ? Carbon::parse($tanggalDari, 'Asia/Jakarta')->startOfDay()
            : null;
        $endAt = $tanggalSampai !== ''
            ? Carbon::parse($tanggalSampai, 'Asia/Jakarta')->endOfDay()
            : null;

        $transaksiRows = Transaksi::query()
            ->with(['pelanggan:id_pelanggan,nama,no_telepon,boleh_bayar_akhir', 'layanan:id_layanan,nama_layanan,satuan,tingkat_kecepatan', 'pembayaran', 'laporanKerusakanKehilangan'])
            ->when($startAt !== null, fn ($q) => $q->where('tanggal_penerimaan', '>=', $startAt))
            ->when($endAt !== null, fn ($q) => $q->where('tanggal_penerimaan', '<=', $endAt))
            ->when($statusPembayaran !== '', fn ($q) => $q->where('status_pembayaran', $statusPembayaran))
            ->orderByDesc('tanggal_penerimaan')
            ->orderByDesc('nomor_nota')
            ->get();

        // Accumulators in decimal strings (via DecimalMoney)
        $pendapatanLayanan = '0.00';
        $pendapatanOngkir = '0.00';
        $pendapatanBiayaPembatalan = '0.00';
        $totalPotonganVoucher = '0.00';
        $totalKompensasiDipotong = '0.00';
        $totalKelebihanGantiRugi = '0.00';
        $totalTagihanNetto = '0.00';
        $totalKasMasuk = '0.00';
        $totalKasDp = '0.00';
        $totalKasPelunasan = '0.00';
        $totalKasTunaiLoket = '0.00';
        $totalKasQris = '0.00';
        $totalKasTransferBank = '0.00';
        $totalKasCodKurir = '0.00';
        $totalPiutangBerjalan = '0.00';
        $totalPiutangPayLaterDiambil = '0.00';
        $totalPengembalianPelanggan = '0.00';
        $totalRefundDicairkan = '0.00';

        $jumlahTransaksiAktif = 0;
        $jumlahTransaksiDibatalkan = 0;
        $jumlahTransaksiDiantar = 0;
        $jumlahNotaPiutang = 0;

        /** @var array<int, array<string, mixed>> $layananStats */
        $layananStats = [];
        $items = [];

        foreach ($transaksiRows as $t) {
            $statusTrx = $this->enumValue($t->status_transaksi);
            $statusPay = $this->enumValue($t->status_pembayaran);
            $isDibatalkan = $statusTrx === StatusTransaksi::DIBATALKAN->value;

            $subtotalLayanan = DecimalMoney::multiplyQuantity(
                (string) $t->berat_atau_jumlah,
                (string) $t->harga_satuan_snapshot
            );
            $biayaOngkir = (string) ($t->biaya_ongkir ?? '0.00');
            $nilaiVoucher = (string) ($t->nilai_voucher_snapshot ?? '0.00');
            $kompensasiDipotong = (string) ($t->total_kompensasi ?? '0.00');
            $biayaPembatalan = (string) ($t->biaya_pembatalan ?? '0.00');
            $totalHarga = (string) $t->total_harga;

            // Total paid & refunds via PembayaranService math
            $totalDibayar = $this->pembayaranService->hitungTotalDibayar($t);
            $sisaTagihan = DecimalMoney::maxZero(DecimalMoney::subtract($totalHarga, $totalDibayar));
            $kelebihanBayarTunai = DecimalMoney::maxZero(DecimalMoney::subtract($totalDibayar, $totalHarga));

            $kelebihanGantiRugi = '0.00';
            foreach ($t->laporanKerusakanKehilangan as $lap) {
                if ($lap->id_petugas !== null) {
                    $kelebihanGantiRugi = DecimalMoney::add($kelebihanGantiRugi, (string) $lap->kelebihan_ganti_rugi);
                }
            }
            $totalPengembalian = DecimalMoney::add($kelebihanBayarTunai, $kelebihanGantiRugi);

            // Payment breakdown
            foreach ($t->pembayaran as $bayar) {
                $nominal = (string) $bayar->nominal_bayar;
                $jenis = $this->enumValue($bayar->jenis_bayar);
                $metode = $this->enumValue($bayar->metode_bayar);

                $totalKasMasuk = DecimalMoney::add($totalKasMasuk, $nominal);
                if ($jenis === JenisBayar::DP->value) {
                    $totalKasDp = DecimalMoney::add($totalKasDp, $nominal);
                } else {
                    $totalKasPelunasan = DecimalMoney::add($totalKasPelunasan, $nominal);
                }

                if ($metode === MetodeBayar::TUNAI_COD->value) {
                    $totalKasCodKurir = DecimalMoney::add($totalKasCodKurir, $nominal);
                } elseif ($metode === MetodeBayar::QRIS->value) {
                    $totalKasQris = DecimalMoney::add($totalKasQris, $nominal);
                } elseif ($metode === MetodeBayar::TRANSFER_BANK->value) {
                    $totalKasTransferBank = DecimalMoney::add($totalKasTransferBank, $nominal);
                } else {
                    $totalKasTunaiLoket = DecimalMoney::add($totalKasTunaiLoket, $nominal);
                }
            }

            if ($isDibatalkan) {
                $jumlahTransaksiDibatalkan++;
                $pendapatanBiayaPembatalan = DecimalMoney::add($pendapatanBiayaPembatalan, $biayaPembatalan);
                $totalTagihanNetto = DecimalMoney::add($totalTagihanNetto, $totalHarga);
            } else {
                $jumlahTransaksiAktif++;
                if (($t->metode_pengambilan ?? 'AMBIL_SENDIRI') === 'DIANTAR') {
                    $jumlahTransaksiDiantar++;
                }

                $pendapatanLayanan = DecimalMoney::add($pendapatanLayanan, $subtotalLayanan);
                $pendapatanOngkir = DecimalMoney::add($pendapatanOngkir, $biayaOngkir);
                $totalPotonganVoucher = DecimalMoney::add($totalPotonganVoucher, $nilaiVoucher);
                $totalKompensasiDipotong = DecimalMoney::add($totalKompensasiDipotong, $kompensasiDipotong);
                $totalKelebihanGantiRugi = DecimalMoney::add($totalKelebihanGantiRugi, $kelebihanGantiRugi);
                $totalTagihanNetto = DecimalMoney::add($totalTagihanNetto, $totalHarga);

                // Breakdown per layanan
                $layananId = (int) $t->id_layanan;
                if (! isset($layananStats[$layananId])) {
                    $layananStats[$layananId] = [
                        'id_layanan' => $layananId,
                        'nama_layanan' => $t->layanan?->nama_layanan ?? '-',
                        'satuan' => $this->enumValue($t->layanan?->satuan ?? 'kg'),
                        'jumlah_transaksi' => 0,
                        'total_kuantitas' => '0.00',
                        'total_subtotal' => '0.00',
                        'total_netto' => '0.00',
                    ];
                }
                $layananStats[$layananId]['jumlah_transaksi']++;
                $layananStats[$layananId]['total_kuantitas'] = DecimalMoney::add(
                    $layananStats[$layananId]['total_kuantitas'],
                    (string) $t->berat_atau_jumlah
                );
                $layananStats[$layananId]['total_subtotal'] = DecimalMoney::add(
                    $layananStats[$layananId]['total_subtotal'],
                    $subtotalLayanan
                );
                $layananStats[$layananId]['total_netto'] = DecimalMoney::add(
                    $layananStats[$layananId]['total_netto'],
                    $totalHarga
                );
            }

            if (DecimalMoney::compare($sisaTagihan, '0.00') > 0 && ! $isDibatalkan) {
                $totalPiutangBerjalan = DecimalMoney::add($totalPiutangBerjalan, $sisaTagihan);
                $jumlahNotaPiutang++;

                if ($statusTrx === StatusTransaksi::DIAMBIL->value) {
                    $totalPiutangPayLaterDiambil = DecimalMoney::add($totalPiutangPayLaterDiambil, $sisaTagihan);
                }
            }

            $danaDikembalikan = (string) ($t->dana_dikembalikan ?? '0.00');
            $totalPengembalianPelanggan = DecimalMoney::add($totalPengembalianPelanggan, $totalPengembalian);
            $totalRefundDicairkan = DecimalMoney::add($totalRefundDicairkan, $danaDikembalikan);

            $items[] = [
                'nomor_nota' => $t->nomor_nota,
                'tanggal_penerimaan' => $t->tanggal_penerimaan?->toISOString(),
                'pelanggan_nama' => $t->pelanggan?->nama ?? '-',
                'boleh_bayar_akhir' => (bool) ($t->pelanggan?->boleh_bayar_akhir ?? false),
                'layanan_nama' => $t->layanan?->nama_layanan ?? '-',
                'kuantitas' => (string) $t->berat_atau_jumlah,
                'satuan' => $this->enumValue($t->layanan?->satuan ?? 'kg'),
                'metode_pengambilan' => $t->metode_pengambilan ?? 'AMBIL_SENDIRI',
                'subtotal_layanan' => $subtotalLayanan,
                'biaya_ongkir' => $biayaOngkir,
                'nilai_voucher' => $nilaiVoucher,
                'total_kompensasi' => $kompensasiDipotong,
                'biaya_pembatalan' => $biayaPembatalan,
                'total_harga' => $totalHarga,
                'total_dibayar' => $totalDibayar,
                'sisa_tagihan' => $sisaTagihan,
                'total_pengembalian' => $totalPengembalian,
                'status_pembayaran' => $statusPay,
                'status_transaksi' => $statusTrx,
            ];
        }

        // Courier COD Setoran Kas Reconciliation
        $setoranSummary = $this->summarizeCourierCash($startAt, $endAt);

        // Sort layanan breakdown by total_netto descending
        $breakdownLayanan = array_values($layananStats);
        usort(
            $breakdownLayanan,
            fn (array $a, array $b): int => DecimalMoney::compare($b['total_netto'], $a['total_netto'])
        );

        return [
            'filters' => [
                'tanggal_dari' => $tanggalDari,
                'tanggal_sampai' => $tanggalSampai,
                'status_pembayaran' => $statusPembayaran,
            ],
            'summary' => [
                'jumlah_transaksi_total' => $transaksiRows->count(),
                'jumlah_transaksi_aktif' => $jumlahTransaksiAktif,
                'jumlah_transaksi_dibatalkan' => $jumlahTransaksiDibatalkan,
                'jumlah_transaksi_diantar' => $jumlahTransaksiDiantar,
                'jumlah_nota_piutang' => $jumlahNotaPiutang,
                'pendapatan_layanan' => $pendapatanLayanan,
                'pendapatan_ongkir' => $pendapatanOngkir,
                'pendapatan_biaya_pembatalan' => $pendapatanBiayaPembatalan,
                'total_potongan_voucher' => $totalPotonganVoucher,
                'total_kompensasi_dipotong' => $totalKompensasiDipotong,
                'total_kelebihan_ganti_rugi' => $totalKelebihanGantiRugi,
                'total_tagihan_netto' => $totalTagihanNetto,
                'total_kas_masuk' => $totalKasMasuk,
                'total_kas_dp' => $totalKasDp,
                'total_kas_pelunasan' => $totalKasPelunasan,
                'total_kas_tunai_loket' => $totalKasTunaiLoket,
                'total_kas_qris' => $totalKasQris,
                'total_kas_transfer_bank' => $totalKasTransferBank,
                'total_kas_non_tunai' => DecimalMoney::add($totalKasQris, $totalKasTransferBank),
                'total_kas_cod_kurir' => $totalKasCodKurir,
                'total_piutang_berjalan' => $totalPiutangBerjalan,
                'total_piutang_paylater_diambil' => $totalPiutangPayLaterDiambil,
                'total_pengembalian_pelanggan' => $totalPengembalianPelanggan,
                'total_refund_dicairkan' => $totalRefundDicairkan,
                'total_refund_belum_dicairkan' => DecimalMoney::maxZero(DecimalMoney::subtract($totalPengembalianPelanggan, $totalRefundDicairkan)),
                'saldo_kas_bersih' => DecimalMoney::subtract($totalKasMasuk, $totalRefundDicairkan),
                'setoran_cod' => $setoranSummary,
            ],
            'breakdown_layanan' => $breakdownLayanan,
            'items' => $items,
        ];
    }

    /**
     * Summarize courier COD cash status across delivery runs.
     *
     * @return array{tervalidasi: string, menunggu_validasi: string, belum_disetor: string}
     */
    private function summarizeCourierCash(?Carbon $startAt, ?Carbon $endAt): array
    {
        /** @var Collection<int, Pengantaran> $runs */
        $runs = Pengantaran::query()
            ->when($startAt !== null, fn ($q) => $q->whereDate('tanggal_pengantaran', '>=', $startAt->toDateString()))
            ->when($endAt !== null, fn ($q) => $q->whereDate('tanggal_pengantaran', '<=', $endAt->toDateString()))
            ->get(['id_pengantaran', 'total_kas_diterima', 'status_setoran_kas']);

        $tervalidasi = '0.00';
        $menunggu = '0.00';
        $belum = '0.00';

        foreach ($runs as $run) {
            $kas = (string) ($run->total_kas_diterima ?? '0.00');
            if (DecimalMoney::compare($kas, '0.00') <= 0) {
                continue;
            }

            $status = $this->enumValue($run->status_setoran_kas);
            if ($status === StatusSetoranKas::TERVALIDASI_KASIR->value) {
                $tervalidasi = DecimalMoney::add($tervalidasi, $kas);
            } elseif ($status === StatusSetoranKas::MENUNGGU_VALIDASI->value) {
                $menunggu = DecimalMoney::add($menunggu, $kas);
            } else {
                $belum = DecimalMoney::add($belum, $kas);
            }
        }

        return [
            'tervalidasi' => $tervalidasi,
            'menunggu_validasi' => $menunggu,
            'belum_disetor' => $belum,
        ];
    }

    private function enumValue(mixed $value): string
    {
        return $value instanceof BackedEnum ? (string) $value->value : (string) $value;
    }
}
