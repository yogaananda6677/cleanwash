<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('pengaturan_outlet', function (Blueprint $table) {
            $table->id();
            $table->string('nama_outlet', 100)->default('CleanWash Central');
            $table->text('alamat_lengkap');
            $table->string('no_telepon', 25)->default('081234567890');
            $table->decimal('latitude', 10, 8)->default(-7.80000000);
            $table->decimal('longitude', 11, 8)->default(110.37000000);
            $table->decimal('radius_bebas_ongkir_km', 5, 2)->default(2.00);
            $table->decimal('tarif_ongkir_dasar', 12, 2)->default(5000.00);
            $table->decimal('tarif_ongkir_per_km', 12, 2)->default(2000.00);
            $table->boolean('is_ongkir_aktif')->default(true);
            $table->timestamps();
        });

        // Insert initial default outlet (Polinema Kampus 1 Kediri / Jl. Mayor Bismo)
        DB::table('pengaturan_outlet')->insert([
            'nama_outlet' => 'CleanWash Central Yogyakarta',
            'alamat_lengkap' => 'Jl. Malioboro No. 27, Sosromenduran, Kota Yogyakarta',
            'no_telepon' => '081234567890',
            'latitude' => -7.79558000,
            'longitude' => 110.36949000,
            'radius_bebas_ongkir_km' => 2.00,
            'tarif_ongkir_dasar' => 5000.00,
            'tarif_ongkir_per_km' => 2000.00,
            'is_ongkir_aktif' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pengaturan_outlet');
    }
};
