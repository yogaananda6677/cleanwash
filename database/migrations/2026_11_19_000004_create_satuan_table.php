<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('satuan', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id('id_satuan');
            $table->string('kode_satuan', 30)->unique();
            $table->string('nama_satuan', 100);
            $table->string('metode_hitung', 20)->default('JUMLAH');
            $table->string('keterangan', 255)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        DB::table('satuan')->insertOrIgnore([
            [
                'kode_satuan' => 'kg',
                'nama_satuan' => 'Kilogram (kg)',
                'metode_hitung' => 'BERAT',
                'keterangan' => 'Satuan standar sistem untuk penimbangan cucian kiloan.',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'kode_satuan' => 'pcs',
                'nama_satuan' => 'Pieces (pcs)',
                'metode_hitung' => 'JUMLAH',
                'keterangan' => 'Satuan standar sistem untuk pakaian / item satuan umum.',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'kode_satuan' => 'pasang',
                'nama_satuan' => 'Pasang',
                'metode_hitung' => 'JUMLAH',
                'keterangan' => 'Satuan untuk sepatu, sandal, kaos kaki, dll.',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'kode_satuan' => 'lembar',
                'nama_satuan' => 'Lembar',
                'metode_hitung' => 'JUMLAH',
                'keterangan' => 'Satuan untuk selimut, sprei, tirai, handuk, dll.',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'kode_satuan' => 'stel',
                'nama_satuan' => 'Stel',
                'metode_hitung' => 'JUMLAH',
                'keterangan' => 'Satuan untuk setelan jas, kebaya, seragam lengkap, dll.',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('satuan');
    }
};
