<?php

namespace App\Services;

use App\Models\PengaturanOutlet;
use App\Support\DecimalMoney;

class PengaturanOutletService
{
    public function getSetting(): PengaturanOutlet
    {
        $setting = PengaturanOutlet::first();

        if (! $setting) {
            $setting = PengaturanOutlet::create([
                'nama_outlet' => 'CleanWash Central Yogyakarta',
                'alamat_lengkap' => 'Jl. Malioboro No. 27, Sosromenduran, Kota Yogyakarta',
                'no_telepon' => '081234567890',
                'latitude' => -7.79558000,
                'longitude' => 110.36949000,
                'radius_bebas_ongkir_km' => 2.00,
                'tarif_ongkir_dasar' => 5000.00,
                'tarif_ongkir_per_km' => 2000.00,
                'is_ongkir_aktif' => true,
            ]);
        }

        return $setting;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateSetting(array $data): PengaturanOutlet
    {
        $setting = $this->getSetting();

        $setting->update([
            'nama_outlet' => $data['nama_outlet'] ?? $setting->nama_outlet,
            'alamat_lengkap' => $data['alamat_lengkap'] ?? $setting->alamat_lengkap,
            'no_telepon' => $data['no_telepon'] ?? $setting->no_telepon,
            'latitude' => $data['latitude'] ?? $setting->latitude,
            'longitude' => $data['longitude'] ?? $setting->longitude,
            'radius_bebas_ongkir_km' => $data['radius_bebas_ongkir_km'] ?? $setting->radius_bebas_ongkir_km,
            'tarif_ongkir_dasar' => $data['tarif_ongkir_dasar'] ?? $setting->tarif_ongkir_dasar,
            'tarif_ongkir_per_km' => $data['tarif_ongkir_per_km'] ?? $setting->tarif_ongkir_per_km,
            'is_ongkir_aktif' => array_key_exists('is_ongkir_aktif', $data) ? (bool) $data['is_ongkir_aktif'] : $setting->is_ongkir_aktif,
        ]);

        return $setting->fresh();
    }

    /**
     * Calculate straight-line distance in kilometers using the Haversine formula.
     */
    public function hitungJarakKm(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371; // Earth radius in km

        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) * sin($dLat / 2) +
            cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
            sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return round($earthRadius * $c, 2);
    }

    /**
     * Calculate delivery fee based on customer coordinates and outlet settings.
     *
     * @return array{biaya_ongkir: string, jarak_km: float, is_free: bool, keterangan: string}
     */
    public function hitungOngkir(?float $customerLat, ?float $customerLng): array
    {
        $setting = $this->getSetting();

        if (! $setting->is_ongkir_aktif) {
            return [
                'biaya_ongkir' => '0.00',
                'jarak_km' => 0.0,
                'is_free' => true,
                'keterangan' => 'Layanan ongkos kirim nonaktif (Gratis)',
            ];
        }

        if ($customerLat === null || $customerLng === null) {
            // Default base delivery fee when coordinates not yet marked
            $baseCents = DecimalMoney::toCents((string) $setting->tarif_ongkir_dasar);

            return [
                'biaya_ongkir' => DecimalMoney::toDecimalString($baseCents),
                'jarak_km' => 0.0,
                'is_free' => false,
                'keterangan' => 'Tarif dasar pengantaran (titik GPS pelanggan belum ditentukan)',
            ];
        }

        $jarakKm = $this->hitungJarakKm(
            (float) $setting->latitude,
            (float) $setting->longitude,
            $customerLat,
            $customerLng
        );

        $radiusBebas = (float) $setting->radius_bebas_ongkir_km;

        if ($jarakKm <= $radiusBebas) {
            return [
                'biaya_ongkir' => '0.00',
                'jarak_km' => $jarakKm,
                'is_free' => true,
                'keterangan' => "Gratis Ongkir! Jarak {$jarakKm} km berada di dalam radius bebas {$radiusBebas} km.",
            ];
        }

        // Formula: tarif_ongkir_dasar + (jarak_km - radius_bebas) * tarif_ongkir_per_km
        $extraKm = $jarakKm - $radiusBebas;
        $baseCents = DecimalMoney::toCents((string) $setting->tarif_ongkir_dasar);
        $perKmCents = DecimalMoney::toCents((string) $setting->tarif_ongkir_per_km);
        $extraCents = (int) round($extraKm * $perKmCents);

        $totalOngkirCents = $baseCents + $extraCents;

        return [
            'biaya_ongkir' => DecimalMoney::toDecimalString($totalOngkirCents),
            'jarak_km' => $jarakKm,
            'is_free' => false,
            'keterangan' => "Jarak {$jarakKm} km ({$extraKm} km melebihi radius bebas {$radiusBebas} km)",
        ];
    }
}
