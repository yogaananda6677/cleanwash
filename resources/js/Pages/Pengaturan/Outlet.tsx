import { Head, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    DollarSign,
    Info,
    MapPin,
    Navigation,
    Phone,
    Save,
    Truck,
} from 'lucide-react';
import LocationPickerMap from '@/Components/LocationPickerMap';
import AppLayout from '@/Layouts/AppLayout';
import { formatRupiah, handleNumericKeyDown, sanitizeNumericInput } from '@/lib/format';
import type { PengaturanOutletProps } from '@/types';
import { useState, type FormEvent } from 'react';

export default function PengaturanOutletIndex({
    outletSetting,
}: PengaturanOutletProps) {
    const { data, setData, put, processing, errors } = useForm({
        nama_outlet: outletSetting.nama_outlet || '',
        alamat_lengkap: outletSetting.alamat_lengkap || '',
        no_telepon: outletSetting.no_telepon || '',
        latitude: Number(outletSetting.latitude) || -7.80000000,
        longitude: Number(outletSetting.longitude) || 110.37000000,
        radius_bebas_ongkir_km: String(outletSetting.radius_bebas_ongkir_km || '2.00'),
        tarif_ongkir_dasar: String(outletSetting.tarif_ongkir_dasar || '5000.00'),
        tarif_ongkir_per_km: String(outletSetting.tarif_ongkir_per_km || '2000.00'),
        is_ongkir_aktif: Boolean(outletSetting.is_ongkir_aktif),
    });

    const [testJarakKm, setTestJarakKm] = useState('5');

    const handleCoordsChange = (coords: {
        latitude: number | null;
        longitude: number | null;
    }) => {
        if (coords.latitude !== null && coords.longitude !== null) {
            setData((prev) => ({
                ...prev,
                latitude: coords.latitude!,
                longitude: coords.longitude!,
            }));
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        put('/pengaturan-outlet', {
            preserveScroll: true,
        });
    };

    // Calculate simulated test fee
    const simJarak = parseFloat(testJarakKm) || 0;
    const simRadius = parseFloat(data.radius_bebas_ongkir_km) || 0;
    const simDasar = parseFloat(data.tarif_ongkir_dasar) || 0;
    const simPerKm = parseFloat(data.tarif_ongkir_per_km) || 0;

    let simBiaya = 0;
    let simKeterangan = '';

    if (!data.is_ongkir_aktif) {
        simBiaya = 0;
        simKeterangan = 'Layanan ongkos kirim nonaktif (Gratis)';
    } else if (simJarak <= simRadius) {
        simBiaya = 0;
        simKeterangan = `Gratis Ongkir! Jarak ${simJarak} km berada di dalam radius bebas ${simRadius} km.`;
    } else {
        const extraKm = simJarak - simRadius;
        simBiaya = simDasar + extraKm * simPerKm;
        simKeterangan = `Tarif dasar ${formatRupiah(simDasar)} + (${extraKm.toFixed(1)} km × ${formatRupiah(simPerKm)}/km)`;
    }

    return (
        <AppLayout
            title="Pengaturan Outlet & Ongkir"
            subtitle="Atur titik GPS pusat outlet CleanWash dan konfigurasi tarif pengantaran berjenjang."
        >
            <Head title="Pengaturan Lokasi Outlet & Ongkir" />

            <div className="mx-auto max-w-7xl space-y-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {/* Left Column: Outlet Profile & Ongkir Rules (5 cols) */}
                        <div className="space-y-6 lg:col-span-5">
                            {/* Card 1: Identitas Outlet */}
                            <div className="rounded-2xl border border-[#D8E2E6] bg-white p-6 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                                <div className="mb-5 flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                        <Building2 className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-base font-semibold text-slate-900">
                                            Profil Outlet Fisik
                                        </h2>
                                        <p className="text-xs text-slate-500">
                                            Lokasi pangkal operasional & titik awal rute kurir
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label
                                            htmlFor="nama_outlet"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Nama Outlet
                                        </label>
                                        <input
                                            type="text"
                                            id="nama_outlet"
                                            value={data.nama_outlet}
                                            onChange={(e) => setData('nama_outlet', e.target.value)}
                                            required
                                            className="mt-1 block w-full rounded-xl border border-[#7C8C9D] bg-white shadow-xs px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                            placeholder="Contoh: CleanWash Central Kediri"
                                        />
                                        {errors.nama_outlet && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.nama_outlet}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="no_telepon"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Nomor Telepon / WhatsApp Outlet
                                        </label>
                                        <div className="relative mt-1">
                                            <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                                            <input
                                                type="text"
                                                id="no_telepon"
                                                value={data.no_telepon}
                                                onChange={(e) => setData('no_telepon', e.target.value)}
                                                required
                                                className="block w-full rounded-xl border border-[#7C8C9D] bg-white shadow-xs py-2.5 pr-3.5 pl-10 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                                placeholder="081234567890"
                                            />
                                        </div>
                                        {errors.no_telepon && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.no_telepon}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="alamat_lengkap"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Alamat Lengkap Outlet
                                        </label>
                                        <textarea
                                            id="alamat_lengkap"
                                            rows={3}
                                            value={data.alamat_lengkap}
                                            onChange={(e) => setData('alamat_lengkap', e.target.value)}
                                            required
                                            className="mt-1 block w-full rounded-xl border border-[#7C8C9D] bg-white shadow-xs px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                            placeholder="Tuliskan jalan, nomor, kelurahan, kecamatan, dan kota..."
                                        />
                                        {errors.alamat_lengkap && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.alamat_lengkap}</p>
                                        )}
                                    </div>

                                    <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-blue-800">
                                        <div className="flex items-start gap-2">
                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                                            <div>
                                                <span className="font-semibold">Koordinat GPS Aktif:</span>
                                                <p className="mt-0.5 font-mono text-[11px]">
                                                    Lat: {Number(data.latitude).toFixed(6)}, Lng: {Number(data.longitude).toFixed(6)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card 2: Aturan Tarif Ongkos Kirim */}
                            <div className="rounded-2xl border border-[#D8E2E6] bg-white p-6 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                                <div className="mb-5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                            <Truck className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h2 className="text-base font-semibold text-slate-900">
                                                Tarif Ongkos Kirim
                                            </h2>
                                            <p className="text-xs text-slate-500">
                                                Skema tarif berjenjang berbasis jarak jalan
                                            </p>
                                        </div>
                                    </div>

                                    <label className="relative inline-flex cursor-pointer items-center">
                                        <input
                                            type="checkbox"
                                            checked={data.is_ongkir_aktif}
                                            onChange={(e) => setData('is_ongkir_aktif', e.target.checked)}
                                            className="peer sr-only"
                                        />
                                        <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-slate-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-hidden"></div>
                                    </label>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label
                                            htmlFor="radius_bebas_ongkir_km"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Radius Bebas Ongkir (km)
                                        </label>
                                        <p className="mb-1 text-[11px] text-slate-500">
                                            Pengantaran di dalam radius ini otomatis gratis (Rp 0).
                                        </p>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                id="radius_bebas_ongkir_km"
                                                value={data.radius_bebas_ongkir_km}
                                                onKeyDown={(e) => handleNumericKeyDown(e, { allowDecimal: true })}
                                                onChange={(e) =>
                                                    setData(
                                                        'radius_bebas_ongkir_km',
                                                        sanitizeNumericInput(e.target.value, {
                                                            allowDecimal: true,
                                                            maxDecimals: 2,
                                                        }),
                                                    )
                                                }
                                                required
                                                className="block w-full rounded-xl border border-[#7C8C9D] bg-white shadow-xs px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                                placeholder="2.00"
                                            />
                                            <span className="pointer-events-none absolute right-3.5 top-2.5 text-xs font-medium text-slate-400">
                                                km
                                            </span>
                                        </div>
                                        {errors.radius_bebas_ongkir_km && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.radius_bebas_ongkir_km}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="tarif_ongkir_dasar"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Tarif Dasar Pengantaran (Rp)
                                        </label>
                                        <p className="mb-1 text-[11px] text-slate-500">
                                            Biaya awal saat jarak melebihi radius bebas ongkir.
                                        </p>
                                        <div className="relative">
                                            <span className="pointer-events-none absolute left-3.5 top-2.5 text-xs font-medium text-slate-400">
                                                Rp
                                            </span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                id="tarif_ongkir_dasar"
                                                value={data.tarif_ongkir_dasar}
                                                onKeyDown={(e) => handleNumericKeyDown(e, { allowDecimal: true })}
                                                onChange={(e) =>
                                                    setData(
                                                        'tarif_ongkir_dasar',
                                                        sanitizeNumericInput(e.target.value, {
                                                            allowDecimal: true,
                                                            maxDecimals: 2,
                                                        }),
                                                    )
                                                }
                                                required
                                                className="block w-full rounded-xl border border-[#7C8C9D] bg-white shadow-xs py-2.5 pr-3.5 pl-10 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                                placeholder="5000"
                                            />
                                        </div>
                                        {errors.tarif_ongkir_dasar && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.tarif_ongkir_dasar}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="tarif_ongkir_per_km"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Tarif Tambahan per Kilometer (Rp / km)
                                        </label>
                                        <p className="mb-1 text-[11px] text-slate-500">
                                            Dikalikan dengan selisih jarak di luar radius bebas.
                                        </p>
                                        <div className="relative">
                                            <span className="pointer-events-none absolute left-3.5 top-2.5 text-xs font-medium text-slate-400">
                                                Rp
                                            </span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                id="tarif_ongkir_per_km"
                                                value={data.tarif_ongkir_per_km}
                                                onKeyDown={(e) => handleNumericKeyDown(e, { allowDecimal: true })}
                                                onChange={(e) =>
                                                    setData(
                                                        'tarif_ongkir_per_km',
                                                        sanitizeNumericInput(e.target.value, {
                                                            allowDecimal: true,
                                                            maxDecimals: 2,
                                                        }),
                                                    )
                                                }
                                                required
                                                className="block w-full rounded-xl border border-[#7C8C9D] bg-white shadow-xs py-2.5 pr-14 pl-10 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                                placeholder="2000"
                                            />
                                            <span className="pointer-events-none absolute right-3.5 top-2.5 text-xs font-medium text-slate-400">
                                                / km
                                            </span>
                                        </div>
                                        {errors.tarif_ongkir_per_km && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.tarif_ongkir_per_km}</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Simulator Card */}
                            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                                    <Info className="h-4 w-4 text-amber-600" />
                                    <span>Simulasi Kalkulasi Ongkos Kirim</span>
                                </div>
                                <div className="mt-3 flex items-center gap-3">
                                    <label htmlFor="test_jarak" className="text-xs text-slate-600">
                                        Coba Jarak:
                                    </label>
                                    <div className="relative w-28">
                                        <input
                                            type="text"
                                            inputMode="decimal"
                                            id="test_jarak"
                                            value={testJarakKm}
                                            onKeyDown={(e) => handleNumericKeyDown(e, { allowDecimal: true })}
                                            onChange={(e) =>
                                                setTestJarakKm(
                                                    sanitizeNumericInput(e.target.value, {
                                                        allowDecimal: true,
                                                        maxDecimals: 2,
                                                    }),
                                                )
                                            }
                                            className="block w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-hidden"
                                        />
                                        <span className="pointer-events-none absolute right-2 top-1.5 text-xs text-slate-400">
                                            km
                                        </span>
                                    </div>
                                    <div className="flex-1 text-right">
                                        <span className="text-sm font-bold text-amber-900">
                                            {formatRupiah(simBiaya)}
                                        </span>
                                    </div>
                                </div>
                                <p className="mt-2 text-[11px] text-amber-700">
                                    {simKeterangan}
                                </p>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl min-h-[2.625rem] bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] focus:outline-hidden focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50"
                                >
                                    <Save className="h-4 w-4" />
                                    <span>{processing ? 'Menyimpan...' : 'Simpan Pengaturan Outlet'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Right Column: Interactive Map (7 cols) */}
                        <div className="space-y-6 lg:col-span-7">
                            <div className="h-full rounded-2xl border border-[#D8E2E6] bg-white p-6 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                                <div className="mb-4 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <MapPin className="h-5 w-5 text-blue-600" />
                                        <h2 className="text-base font-semibold text-slate-900">
                                            Peta Titik Pusat Outlet CleanWash
                                        </h2>
                                    </div>
                                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-medium text-blue-800">
                                        Pangkal Kurir
                                    </span>
                                </div>
                                <p className="mb-4 text-xs text-slate-500">
                                    Klik pada peta atau geser pin marker merah untuk menetapkan posisi GPS akurat outlet. Jarak pengantaran ke rumah pelanggan akan diukur dari titik ini.
                                </p>

                                <div className="overflow-hidden rounded-xl border border-slate-200">
                                    <LocationPickerMap
                                        latitude={data.latitude}
                                        longitude={data.longitude}
                                        alamatText={data.alamat_lengkap}
                                        onChange={handleCoordsChange}
                                        className="w-full"
                                        title="Titik Lokasi Pusat Outlet CleanWash"
                                        helperText="Klik pada peta atau geser pin untuk menetapkan posisi GPS pusat outlet sebagai titik pangkal ongkos kirim."
                                    />
                                </div>

                                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                                    <div className="flex items-center gap-1.5">
                                        <Navigation className="h-3.5 w-3.5 text-blue-500" />
                                        <span>Gunakan kotak pencarian di atas peta untuk mencari nama jalan atau landmark</span>
                                    </div>
                                    <span className="font-mono text-[11px]">
                                        [{Number(data.latitude).toFixed(6)}, {Number(data.longitude).toFixed(6)}]
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
