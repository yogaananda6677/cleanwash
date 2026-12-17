import { useForm } from '@inertiajs/react';
import { AlertCircle, Banknote, CheckCircle2, DollarSign, HandCoins, Info, X } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import Modal from '@/Components/Modal';
import { formatRupiah, handleNumericKeyDown, sanitizeNumericInput } from '@/lib/format';
import type { ItemPengantaranDetail } from '@/types';

interface CodPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: ItemPengantaranDetail | null;
}

export default function CodPaymentModal({ isOpen, onClose, item }: CodPaymentModalProps) {
    const inputId = useId();
    const form = useForm({
        nominal_tunai_diterima: '',
    });

    const [clientError, setClientError] = useState<string | null>(null);

    const sisaTagihanNum = item ? parseFloat(item.transaksi.sisa_tagihan) : 0;
    const nominalTunaiNum = parseFloat(form.data.nominal_tunai_diterima) || 0;
    const bolehBayarAkhir = item?.transaksi.pelanggan.boleh_bayar_akhir ?? false;

    // Calculate real-time change
    const nominalBayarNum = Math.min(nominalTunaiNum, sisaTagihanNum);
    const kembalianNum = Math.max(0, nominalTunaiNum - sisaTagihanNum);
    const isKurang = nominalTunaiNum < sisaTagihanNum;

    useEffect(() => {
        if (isOpen && item) {
            // Default to exact amount for convenience
            form.setData('nominal_tunai_diterima', String(Math.round(sisaTagihanNum)));
            form.clearErrors();
            setClientError(null);
        }
    }, [isOpen, item]);

    if (!item) return null;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setClientError(null);

        if (nominalTunaiNum <= 0) {
            setClientError('Nominal uang tunai yang diterima wajib diisi lebih dari Rp 0.');
            return;
        }

        if (!bolehBayarAkhir && isKurang) {
            setClientError(
                `Nominal uang tunai (${formatRupiah(String(nominalTunaiNum))}) kurang dari sisa tagihan (${formatRupiah(item.transaksi.sisa_tagihan)}). Pelanggan tidak memiliki hak bayar akhir (KK-06).`,
            );
            return;
        }

        form.post(`/pengantaran/item/${item.id_item_antar}/terima-cod`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    const setQuickNominal = (nominal: number) => {
        form.setData('nominal_tunai_diterima', String(nominal));
        setClientError(null);
    };

    // Calculate quick options (e.g. 50k, 100k, or exact)
    const quickOptions = [Math.round(sisaTagihanNum)];
    if (sisaTagihanNum < 50000) quickOptions.push(50000);
    if (sisaTagihanNum < 100000) quickOptions.push(100000);
    const uniqueQuickOptions = Array.from(new Set(quickOptions)).sort((a, b) => a - b);

    return (
        <Modal
            open={isOpen}
            onClose={onClose}
            title="Serah Terima & Pembayaran COD"
            subtitle={`Nota ${item.nomor_nota} • ${item.transaksi.pelanggan.nama}`}
            maxWidth="lg"
            closeDisabled={form.processing}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Bill Summary Card */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-slate-500">Total Harga Nota:</span>
                            <span className="font-mono font-semibold text-slate-800">{formatRupiah(item.transaksi.total_harga)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-slate-500">Sudah Dibayar (DP):</span>
                            <span className="font-mono font-semibold text-emerald-600">{formatRupiah(item.transaksi.total_dibayar)}</span>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                            <span className="font-bold text-slate-900">Sisa Wajib Bayar (COD):</span>
                            <span className="font-mono text-sm font-bold text-amber-600">
                                {formatRupiah(item.transaksi.sisa_tagihan)}
                            </span>
                        </div>
                    </div>

                    {/* Cash Received Input */}
                    <div>
                        <label htmlFor={inputId} className="block text-xs font-bold text-slate-800 mb-1">
                            Uang Tunai Diterima dari Pelanggan (Rp) <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative mt-1">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs font-bold text-slate-500">
                                Rp
                            </span>
                            <input
                                id={inputId}
                                type="text"
                                inputMode="decimal"
                                value={form.data.nominal_tunai_diterima}
                                onKeyDown={(e) =>
                                    handleNumericKeyDown(e, {
                                        allowDecimal: true,
                                    })
                                }
                                onChange={(e) => {
                                    form.setData(
                                        'nominal_tunai_diterima',
                                        sanitizeNumericInput(e.target.value, {
                                            allowDecimal: true,
                                            maxDecimals: 2,
                                        }),
                                    );
                                    setClientError(null);
                                }}
                                placeholder="Masukkan jumlah uang tunai yang diterima"
                                className="block w-full rounded-xl border border-slate-300 pl-11 pr-4 py-2.5 font-mono text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-emerald-500"
                                required
                            />
                        </div>

                        {/* Quick Nominal Chips */}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-slate-500 mr-1">Pilihan Cepat:</span>
                            {uniqueQuickOptions.map((opt) => (
                                <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setQuickNominal(opt)}
                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 transition"
                                >
                                    {opt === Math.round(sisaTagihanNum) ? `Uang Pas (${formatRupiah(String(opt))})` : formatRupiah(String(opt))}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Change Calculator Banner */}
                    <div className="rounded-xl border p-3.5 text-xs transition">
                        {isKurang && !bolehBayarAkhir ? (
                            <div className="flex items-start gap-2 text-rose-700 bg-rose-50/50 -m-3.5 p-3.5 rounded-xl border border-rose-200">
                                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                                <div>
                                    <p className="font-bold">Uang Tunai Kurang Rp {formatRupiah(String(sisaTagihanNum - nominalTunaiNum)).replace('Rp ', '')}</p>
                                    <p className="mt-0.5 text-[11px] text-rose-600">
                                        Pelanggan reguler wajib melunasi seluruh sisa tagihan untuk serah terima (KK-06).
                                    </p>
                                </div>
                            </div>
                        ) : kembalianNum > 0 ? (
                            <div className="flex items-center justify-between bg-emerald-50/60 -m-3.5 p-3.5 rounded-xl border border-emerald-200 text-emerald-900">
                                <div>
                                    <span className="text-[11px] text-emerald-700">Kembalian ke Pelanggan:</span>
                                    <p className="font-mono text-base font-bold text-emerald-700">
                                        {formatRupiah(String(kembalianNum))}
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Kembalian Siap
                                </span>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between text-slate-700">
                                <span>Kembalian:</span>
                                <span className="font-mono font-bold text-slate-900">Rp 0 (Uang Pas)</span>
                            </div>
                        )}
                    </div>

                    {/* Error Alerts */}
                    {(clientError || form.errors.nominal_tunai_diterima) && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                            {clientError || form.errors.nominal_tunai_diterima}
                        </div>
                    )}

                    {/* Information Note */}
                    <div className="flex items-start gap-2 rounded-xl bg-blue-50/60 p-3 text-[11px] text-blue-800 border border-blue-100">
                        <Info className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" aria-hidden="true" />
                        <p className="leading-relaxed">
                            Setelah konfirmasi, pembayaran COD akan dicatat otomatis ke kas kurir, transaksi menjadi <strong>LUNAS</strong>, dan status pakaian menjadi <strong>DITERIMA</strong> pelanggan.
                        </p>
                    </div>

                    {/* Action Buttons */}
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
                            disabled={form.processing || (!bolehBayarAkhir && isKurang) || nominalTunaiNum <= 0}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition"
                        >
                            <HandCoins className="h-4 w-4" aria-hidden="true" />
                            <span>{form.processing ? 'Menyimpan...' : 'Konfirmasi Terima COD & Serahkan Pakaian'}</span>
                        </button>
                    </div>
                </form>
        </Modal>
    );
}
