import { useForm } from '@inertiajs/react';
import { BadgeCheck, Banknote, CheckCircle, Info, ShieldCheck, X } from 'lucide-react';
import { useId, type FormEvent } from 'react';
import Modal from '@/Components/Modal';
import { formatRupiah } from '@/lib/format';
import type { PengantaranSummary } from '@/types';

interface ValidasiSetoranKasModalProps {
    isOpen: boolean;
    onClose: () => void;
    pengantaran: PengantaranSummary;
}

export default function ValidasiSetoranKasModal({
    isOpen,
    onClose,
    pengantaran,
}: ValidasiSetoranKasModalProps) {
    const inputId = useId();
    const form = useForm({
        catatan_setoran: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/pengantaran/${pengantaran.id_pengantaran}/validasi-setoran`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    return (
        <Modal
            open={isOpen}
            onClose={onClose}
            title="Validasi Setoran Kas Kurir"
            subtitle={`Sesi #${pengantaran.id_pengantaran} • Kurir: ${pengantaran.petugas_pengantaran.nama_petugas_antar}`}
            maxWidth="md"
            closeDisabled={form.processing}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Amount Banner */}
                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-center">
                        <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                            Fisik Uang Tunai Wajib Diterima
                        </span>
                        <p className="mt-1 font-mono text-2xl font-black text-blue-900">
                            {formatRupiah(pengantaran.total_kas_diterima)}
                        </p>
                        <div className="mt-2 flex items-center justify-center gap-3 text-xs text-blue-700">
                            <span>{pengantaran.total_transaksi_cod} Transaksi COD</span>
                            <span>&bull;</span>
                            <span>Status: Menunggu Kasir</span>
                        </div>
                    </div>

                    {/* Verification Note Input */}
                    <div>
                        <label htmlFor={inputId} className="block text-xs font-bold text-slate-800 mb-1">
                            Catatan Verifikasi Kasir (Opsional)
                        </label>
                        <textarea
                            id={inputId}
                            rows={3}
                            value={form.data.catatan_setoran}
                            onChange={(e) => form.setData('catatan_setoran', e.target.value)}
                            placeholder="Contoh: Fisik uang pas Rp 120.000 telah dihitung dan disimpan di kas kasir."
                            className="block w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-blue-500"
                        />
                        {form.errors.catatan_setoran && (
                            <p className="mt-1 text-xs text-rose-600">{form.errors.catatan_setoran}</p>
                        )}
                    </div>

                    {/* Separation of Duties Note */}
                    <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600 border border-slate-200">
                        <Info className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" aria-hidden="true" />
                        <p className="leading-relaxed">
                            Pastikan Anda telah menghitung fisik uang tunai dari kurir sebelum menekan tombol pengesahan. Rekonsiliasi kas ini akan terkunci secara permanen dan tercatat di audit log.
                        </p>
                    </div>

                    {/* Actions */}
                    <div className="mt-5 flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={form.processing}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50 transition"
                        >
                            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                            <span>{form.processing ? 'Menyimpan...' : 'Sahkan & Simpan Setoran Kas'}</span>
                        </button>
                    </div>
                </form>
        </Modal>
    );
}
