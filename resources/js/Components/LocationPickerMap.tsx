import { useEffect, useRef, useState, type FormEvent } from 'react';
import L from 'leaflet';
import { Check, CheckCircle2, LocateFixed, MapPin, Navigation, Search, Trash2, X } from 'lucide-react';

interface LocationPickerMapProps {
    latitude: number | null;
    longitude: number | null;
    alamatText?: string;
    onChange: (coords: { latitude: number | null; longitude: number | null }) => void;
    className?: string;
    title?: string;
    helperText?: string;
}

const OUTLET_DEFAULT: L.LatLngTuple = [-7.79558, 110.36949]; // CleanWash Yogyakarta Center

export default function LocationPickerMap({
    latitude,
    longitude,
    alamatText = '',
    onChange,
    className = '',
    title = 'Titik Lokasi Peta Pelanggan',
    helperText = 'Klik pada peta atau cari alamat untuk meletakkan pin lokasi pelanggan. Pin dapat digeser langsung untuk presisi.',
}: LocationPickerMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const markerRef = useRef<L.Marker | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchFeedback, setSearchFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const hasCoordinates = typeof latitude === 'number' && typeof longitude === 'number' && !isNaN(latitude) && !isNaN(longitude);

    // Sync search query when address prop updates and query is empty
    useEffect(() => {
        if (alamatText && !searchQuery) {
            setSearchQuery(alamatText);
        }
    }, [alamatText]);

    // Initialize Map
    useEffect(() => {
        if (!mapContainerRef.current) return;

        if (!mapInstanceRef.current) {
            const initialCenter: L.LatLngTuple = hasCoordinates ? [latitude, longitude] : OUTLET_DEFAULT;
            const initialZoom = hasCoordinates ? 16 : 13;

            const map = L.map(mapContainerRef.current, {
                center: initialCenter,
                zoom: initialZoom,
                zoomControl: true,
                scrollWheelZoom: false,
            });

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
                maxZoom: 19,
            }).addTo(map);

            // Click listener on map to move/place pin
            map.on('click', (e: L.LeafletMouseEvent) => {
                const newLat = parseFloat(e.latlng.lat.toFixed(6));
                const newLng = parseFloat(e.latlng.lng.toFixed(6));
                onChange({ latitude: newLat, longitude: newLng });
                setSearchFeedback(null);
            });

            mapInstanceRef.current = map;
        }

        const map = mapInstanceRef.current;

        // Custom Pin Icon for customer location
        const pinIcon = L.divIcon({
            className: 'custom-customer-pin',
            html: `
                <div class="relative flex items-center justify-center w-9 h-9 -ml-4.5 -mt-4.5 rounded-full bg-rose-600 border-2 border-white shadow-xl text-white">
                    <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span class="absolute -top-1 -right-1 flex h-3 w-3">
                        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                        <span class="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                    </span>
                </div>
            `,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
        });

        // Update or remove marker based on hasCoordinates
        if (hasCoordinates) {
            if (markerRef.current) {
                markerRef.current.setLatLng([latitude, longitude]);
            } else {
                const marker = L.marker([latitude, longitude], {
                    icon: pinIcon,
                    draggable: true,
                    autoPan: true,
                }).addTo(map);

                marker.on('dragend', (e) => {
                    const latLng = e.target.getLatLng();
                    onChange({
                        latitude: parseFloat(latLng.lat.toFixed(6)),
                        longitude: parseFloat(latLng.lng.toFixed(6)),
                    });
                });

                marker.bindPopup(`
                    <div class="p-1 text-xs">
                        <span class="font-bold text-slate-800">Titik Alamat Pelanggan</span>
                        <p class="text-[11px] text-slate-500 mt-0.5">Geser pin untuk penyesuaian presisi</p>
                    </div>
                `);

                markerRef.current = marker;
            }
        } else if (markerRef.current) {
            map.removeLayer(markerRef.current);
            markerRef.current = null;
        }

        const resizeTimer = setTimeout(() => {
            map.invalidateSize();
        }, 200);

        return () => {
            clearTimeout(resizeTimer);
        };
    }, [latitude, longitude, hasCoordinates, onChange]);

    // Handle Geocoding Search (Nominatim)
    const handleSearch = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        const query = searchQuery.trim();
        if (!query) return;

        setSearching(true);
        setSearchFeedback(null);

        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 6000);

            const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(timer);

            if (!res.ok) throw new Error('Network error');
            const data = await res.json();

            if (Array.isArray(data) && data.length > 0) {
                const targetLat = parseFloat(parseFloat(data[0].lat).toFixed(6));
                const targetLng = parseFloat(parseFloat(data[0].lon).toFixed(6));

                onChange({ latitude: targetLat, longitude: targetLng });

                if (mapInstanceRef.current) {
                    mapInstanceRef.current.flyTo([targetLat, targetLng], 16, { duration: 1.2 });
                }

                setSearchFeedback({
                    type: 'success',
                    message: `Lokasi ditemukan: ${data[0].display_name.split(',').slice(0, 3).join(',')}`,
                });
            } else {
                setSearchFeedback({
                    type: 'error',
                    message: 'Alamat tidak ditemukan di database peta. Silakan klik langsung pada lokasi peta.',
                });
            }
        } catch {
            setSearchFeedback({
                type: 'error',
                message: 'Gagal mencari alamat secara otomatis. Silakan tentukan pin langsung pada peta.',
            });
        } finally {
            setSearching(false);
        }
    };

    const handleCenterOutlet = () => {
        if (mapInstanceRef.current) {
            mapInstanceRef.current.flyTo(OUTLET_DEFAULT, 15);
        }
    };

    const handleClearCoords = () => {
        onChange({ latitude: null, longitude: null });
        setSearchFeedback(null);
    };

    return (
        <div className={`space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 ${className}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-rose-600" aria-hidden="true" />
                    <span className="text-xs font-bold text-slate-900">{title}</span>
                </div>

                {/* Coordinate Badge */}
                {hasCoordinates ? (
                    <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="font-mono">
                            {latitude.toFixed(5)}, {longitude.toFixed(5)}
                        </span>
                    </div>
                ) : (
                    <div className="rounded-lg bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Belum diset (Klik peta untuk menandai)
                    </div>
                )}
            </div>

            {/* Address Search Bar */}
            <div className="flex gap-1.5">
                <div className="relative flex-1">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSearch();
                            }
                        }}
                        placeholder="Ketik nama jalan / area untuk mencari di peta..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                </div>
                <button
                    type="button"
                    onClick={() => handleSearch()}
                    disabled={searching || !searchQuery.trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-blue-700 disabled:opacity-50 transition"
                >
                    {searching ? 'Mencari...' : 'Cari'}
                </button>
            </div>

            {/* Feedback message */}
            {searchFeedback && (
                <div
                    className={`rounded-lg p-2 text-[11px] ${
                        searchFeedback.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                >
                    {searchFeedback.message}
                </div>
            )}

            {/* Map Canvas */}
            <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-slate-200 shadow-inner">
                <div
                    ref={mapContainerRef}
                    className="h-56 w-full z-0"
                    style={{ minHeight: '220px' }}
                    aria-label="Pemilih koordinat peta pelanggan"
                />

                {/* Floating Quick Controls inside Map */}
                <div className="absolute top-2 right-2 z-40 flex flex-col gap-1.5">
                    <button
                        type="button"
                        onClick={handleCenterOutlet}
                        title="Pusatkan ke Outlet CleanWash"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white/95 px-2 py-1 text-[11px] font-medium text-slate-700 shadow-md backdrop-blur-xs hover:bg-white active:scale-95 transition"
                    >
                        <LocateFixed className="h-3 w-3 text-slate-600" />
                        <span className="hidden sm:inline">Outlet</span>
                    </button>
                    {hasCoordinates && (
                        <button
                            type="button"
                            onClick={handleClearCoords}
                            title="Hapus koordinat pin"
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white/95 px-2 py-1 text-[11px] font-medium text-rose-600 shadow-md backdrop-blur-xs hover:bg-rose-50 active:scale-95 transition"
                        >
                            <Trash2 className="h-3 w-3 text-rose-500" />
                            <span className="hidden sm:inline">Hapus Pin</span>
                        </button>
                    )}
                </div>
            </div>

            <p className="text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700">Petunjuk Petugas:</span> {helperText}
            </p>
        </div>
    );
}
