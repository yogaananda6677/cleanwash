<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('transaksi', function (Blueprint $table) {
            $table->string('metode_pengambilan', 20)->default('AMBIL_SENDIRI')->after('catatan_khusus');
            $table->decimal('biaya_ongkir', 12, 2)->default('0.00')->after('biaya_pembatalan');
            $table->index('metode_pengambilan');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transaksi', function (Blueprint $table) {
            $table->dropIndex(['metode_pengambilan']);
            $table->dropColumn(['metode_pengambilan', 'biaya_ongkir']);
        });
    }
};
