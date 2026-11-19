<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pembayaran', function (Blueprint $table) {
            $table->unsignedBigInteger('id_petugas')->nullable()->change();
            $table->unsignedBigInteger('id_petugas_antar')->nullable()->after('id_petugas');
            $table->string('metode_bayar', 20)->default('TUNAI_LOKET')->after('jenis_bayar');
            $table->unsignedBigInteger('id_pengantaran')->nullable()->after('nomor_nota');

            $table->foreign('id_petugas_antar')
                ->references('id_petugas_antar')
                ->on('petugas_pengantaran')
                ->restrictOnDelete();

            $table->foreign('id_pengantaran')
                ->references('id_pengantaran')
                ->on('pengantaran')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('pembayaran', function (Blueprint $table) {
            $table->dropForeign(['id_petugas_antar']);
            $table->dropForeign(['id_pengantaran']);
            $table->dropColumn(['id_petugas_antar', 'metode_bayar', 'id_pengantaran']);
            $table->unsignedBigInteger('id_petugas')->nullable(false)->change();
        });
    }
};
