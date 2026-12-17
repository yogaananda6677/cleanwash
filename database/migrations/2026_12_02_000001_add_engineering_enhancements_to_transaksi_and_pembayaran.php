<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transaksi', function (Blueprint $table) {
            $table->enum('metode_penerimaan', ['DATANG_LANGSUNG', 'DIJEMPUT_KURIR'])
                ->default('DATANG_LANGSUNG')
                ->after('catatan_khusus');
            $table->timestamp('estimasi_selesai')
                ->nullable()
                ->after('tanggal_penerimaan');
            $table->decimal('dana_dikembalikan', 12, 2)
                ->default('0.00')
                ->after('biaya_ongkir');
            $table->timestamp('waktu_pengembalian_dana')
                ->nullable()
                ->after('dana_dikembalikan');
        });

        // Expand pembayaran.metode_bayar enum to support QRIS and TRANSFER_BANK
        DB::statement("ALTER TABLE pembayaran MODIFY COLUMN metode_bayar ENUM('TUNAI_LOKET', 'TUNAI_COD', 'QRIS', 'TRANSFER_BANK') NOT NULL DEFAULT 'TUNAI_LOKET'");
    }

    public function down(): void
    {
        DB::statement("UPDATE pembayaran SET metode_bayar = 'TUNAI_LOKET' WHERE metode_bayar IN ('QRIS', 'TRANSFER_BANK')");
        DB::statement("ALTER TABLE pembayaran MODIFY COLUMN metode_bayar ENUM('TUNAI_LOKET', 'TUNAI_COD') NOT NULL DEFAULT 'TUNAI_LOKET'");

        Schema::table('transaksi', function (Blueprint $table) {
            $table->dropColumn([
                'metode_penerimaan',
                'estimasi_selesai',
                'dana_dikembalikan',
                'waktu_pengembalian_dana',
            ]);
        });
    }
};
