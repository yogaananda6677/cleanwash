import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ExternalLink, MapPin, Navigation, RefreshCw } from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import type { ItemPengantaranDetail, OutletLocation, StatusItemPengantaran } from '@/types';

interface CourierMapProps {
    outlet: OutletLocation;
    items: ItemPengantaranDetail[];
    className?: string;
}

const STATUS_COLOR_CONFIG: Record<StatusItemPengantaran, { bg: string; border: string; label: string }> = {
    MENUNGGU: { bg: '#64748B', border: '#CBD5E1', label: 'Menunggu' },
    DIAMBIL: { bg: '#2563EB', border: '#93C5FD', label: 'Diambil' },
    DALAM_PERJALANAN: { bg: '#F59E0B', border: '#FDE68A', label: 'Dalam Perjalanan' },
    DITERIMA: { bg: '#10B981', border: '#A7F3D0', label: 'Diterima' },
    GAGAL: { bg: '#E11D48', border: '#FECDD3', label: 'Gagal' },
};

export default function CourierMap({ outlet, items, className = '' }: CourierMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const [stopsWithCoordsCount, setStopsWithCoordsCount] = useState<number>(0);

    // Filter items with coordinates
    const stopsWithCoords = items.filter(
        (item) => item.transaksi.pelanggan.latitude !== null && item.transaksi.pelanggan.longitude !== null,
    );

    useEffect(() => {
        setStopsWithCoordsCount(stopsWithCoords.length);

        if (!mapContainerRef.current) return;

        // Initialize map if not yet created
        if (!mapInstanceRef.current) {
            const map = L.map(mapContainerRef.current, {
                center: [outlet.latitude, outlet.longitude],
                zoom: 13,
                zoomControl: true,
                scrollWheelZoom: false, // Prevent accidental scrolling on mobile touch
            });

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
                maxZoom: 19,
            }).addTo(map);

            mapInstanceRef.current = map;
        }

        const map = mapInstanceRef.current;

        // Clear existing markers & polylines
        map.eachLayer((layer) => {
            if (layer instanceof L.Marker || layer instanceof L.Polyline) {
                map.removeLayer(layer);
            }
        });

        // 1. Add Outlet Marker (Depot)
        const outletIcon = L.divIcon({
            className: 'custom-outlet-pin',
            html: `
                <div class="relative flex items-center justify-center w-10 h-10 -ml-5 -mt-5 rounded-full bg-slate-900 border-2 border-white shadow-xl text-white">
                    <svg class="w-5 h-5 text-amber-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <span class="absolute -top-1 -right-1 flex h-3 w-3">
                        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span class="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                    </span>
                </div>
            `,
            iconSize: [40, 40],
            iconAnchor: [20, 20],
        });

        const outletMarker = L.marker([outlet.latitude, outlet.longitude], { icon: outletIcon }).addTo(map);
        outletMarker.bindPopup(`
            <div class="p-2 min-w-[200px] text-xs">
                <span class="inline-block px-2 py-0.5 mb-1 text-[10px] font-bold tracking-wider uppercase bg-slate-900 text-white rounded">
                    Home Base Outlet
                </span>
                <h4 class="font-bold text-sm text-slate-900">${outlet.nama}</h4>
                <p class="mt-1 text-slate-600">${outlet.alamat}</p>
                <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Titik Awal & Akhir Kurir</span>
                </div>
            </div>
        `);

        // 2. Add Stop Markers
        const latLngs: L.LatLngTuple[] = [[outlet.latitude, outlet.longitude]];

        items.forEach((item, index) => {
            const stopNumber = index + 1;
            const pel = item.transaksi.pelanggan;
            const lat = pel.latitude;
            const lng = pel.longitude;

            if (typeof lat !== 'number' || typeof lng !== 'number') return;

            latLngs.push([lat, lng]);

            const config = STATUS_COLOR_CONFIG[item.status_terima_pelanggan];
            const hasSisa = parseFloat(item.transaksi.sisa_tagihan) > 0;
            const isCod = hasSisa && !pel.boleh_bayar_akhir;

            const stopIcon = L.divIcon({
                className: `custom-stop-pin-${stopNumber}`,
                html: `
                    <div class="relative flex items-center justify-center w-8 h-8 -ml-4 -mt-4 rounded-full border-2 border-white shadow-lg text-white font-bold text-xs" style="background-color: ${config.bg};">
                        <span>#${stopNumber}</span>
                        ${item.status_terima_pelanggan === 'DALAM_PERJALANAN' ? `
                            <span class="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                            </span>
                        ` : ''}
                    </div>
                `,
                iconSize: [32, 32],
                iconAnchor: [16, 16],
            });

            const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

            const marker = L.marker([lat, lng], { icon: stopIcon }).addTo(map);
            marker.bindPopup(`
                <div class="p-2 min-w-[220px] max-w-[280px] text-xs">
                    <div class="flex items-center justify-between gap-2 mb-1.5">
                        <span class="inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded text-white" style="background-color: ${config.bg};">
                            Stop #${stopNumber} &bull; ${config.label}
                        </span>
                        <span class="font-mono text-[11px] font-semibold text-slate-500">${item.nomor_nota}</span>
                    </div>
                    <h4 class="font-bold text-sm text-slate-900">${pel.nama}</h4>
                    <p class="mt-0.5 text-slate-600 line-clamp-2">${pel.alamat}</p>
                    <div class="mt-1.5 flex items-center gap-1.5 text-slate-500">
                        <span>Telp:</span>
                        <a href="tel:${pel.no_telepon}" class="font-semibold text-blue-600 hover:underline">${pel.no_telepon}</a>
                    </div>
                    <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <div>
                            ${hasSisa ? `
                                <span class="text-[11px] text-slate-500">Tagihan:</span>
                                <span class="ml-1 font-bold ${isCod ? 'text-amber-600' : 'text-slate-800'}">
                                    ${formatRupiah(item.transaksi.sisa_tagihan)} ${isCod ? '(COD)' : '(PayLater)'}
                                </span>
                            ` : `
                                <span class="font-bold text-emerald-600">LUNAS</span>
                            `}
                        </div>
                        <a
                            href="${googleMapsUrl}"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold rounded-lg shadow-xs transition"
                        >
                            <span>Navigasi</span>
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                        </a>
                    </div>
                </div>
            `);
        });

        // 3. Connect route with dashed polyline if we have at least 1 stop
        if (latLngs.length > 1) {
            L.polyline(latLngs, {
                color: '#2563EB',
                weight: 4,
                opacity: 0.75,
                dashArray: '8, 8',
                lineJoin: 'round',
            }).addTo(map);

            // Fit bounds to enclose depot and all customer stops
            const bounds = L.latLngBounds(latLngs);
            map.fitBounds(bounds, { padding: [45, 45], maxZoom: 16 });
        } else {
            map.setView([outlet.latitude, outlet.longitude], 14);
        }

        // Handle resize properly
        const resizeTimer = setTimeout(() => {
            map.invalidateSize();
        }, 200);

        return () => {
            clearTimeout(resizeTimer);
        };
    }, [outlet, items]);

    const handleRecenter = () => {
        if (!mapInstanceRef.current) return;
        const latLngs: L.LatLngTuple[] = [[outlet.latitude, outlet.longitude]];
        stopsWithCoords.forEach((item) => {
            const lat = item.transaksi.pelanggan.latitude;
            const lng = item.transaksi.pelanggan.longitude;
            if (typeof lat === 'number' && typeof lng === 'number') {
                latLngs.push([lat, lng]);
            }
        });

        if (latLngs.length > 1) {
            mapInstanceRef.current.fitBounds(L.latLngBounds(latLngs), { padding: [40, 40] });
        } else {
            mapInstanceRef.current.setView([outlet.latitude, outlet.longitude], 14);
        }
    };

    return (
        <div className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs ${className}`}>
            {/* Map Header / Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 backdrop-blur-xs">
                <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
                        <Navigation className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                        <h3 className="text-xs font-bold text-slate-900">Peta Rute Multi-Stop Pengantaran</h3>
                        <p className="text-[11px] text-slate-500">
                            {stopsWithCoordsCount} dari {items.length} stop terpetakan secara visual
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleRecenter}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 active:scale-95 transition"
                        title="Reset Tampilan Peta Rute"
                    >
                        <RefreshCw className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        <span className="hidden sm:inline">Pusatkan Rute</span>
                    </button>
                </div>
            </div>

            {/* Map Canvas */}
            <div
                ref={mapContainerRef}
                className="h-72 w-full sm:h-96 z-0"
                style={{ minHeight: '280px' }}
                aria-label="Peta interaktif rute kurir multi-stop"
            />

            {/* Map Legend / Guidance Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-2 text-[11px] text-slate-600">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />
                        <span>Depot Outlet</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                        <span>Diambil</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                        <span>Dalam Perjalanan</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                        <span>Diterima</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                        <span>Gagal</span>
                    </span>
                </div>

                <span className="text-[10px] text-slate-400">
                    Klik marker untuk melihat detail nota & buka navigasi Google Maps
                </span>
            </div>
        </div>
    );
}
