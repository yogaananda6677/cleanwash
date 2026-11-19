<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pengantaran', function (Blueprint $table) {
            $table->decimal('total_kas_diterima', 12, 2)->default('0.00')->after('status_pengantaran');
            $table->string('status_setoran_kas', 30)->default('TIDAK_ADA_KAS')->after('total_kas_diterima');
            $table->unsignedBigInteger('id_petugas_kasir_verifikasi')->nullable()->after('status_setoran_kas');
            $table->dateTime('waktu_setor_kas')->nullable()->after('id_petugas_kasir_verifikasi');
            $table->text('catatan_setoran')->nullable()->after('waktu_setor_kas');

            $table->foreign('id_petugas_kasir_verifikasi')
                ->references('id_petugas')
                ->on('petugas')
                ->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('pengantaran', function (Blueprint $table) {
            $table->dropForeign(['id_petugas_kasir_verifikasi']);
            $table->dropColumn([
                'total_kas_diterima',
                'status_setoran_kas',
                'id_petugas_kasir_verifikasi',
                'waktu_setor_kas',
                'catatan_setoran',
            ]);
        });
    }
};
