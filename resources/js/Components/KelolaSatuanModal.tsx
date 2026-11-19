import { router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    Check,
    CheckCircle2,
    Layers,
    Pencil,
    Plus,
    Scale,
    Tag,
    Trash2,
    X,
} from 'lucide-react';
import { useId, useState } from 'react';
import Modal from '@/Components/Modal';
import type { SatuanItem } from '@/types';

interface KelolaSatuanModalProps {
    open: boolean;
    onClose: () => void;
    satuanList: SatuanItem[];
    onSelectSatuan?: (kodeSatuan: string) => void;
}

export default function KelolaSatuanModal({
    open,
    onClose,
    satuanList,
    onSelectSatuan,
}: KelolaSatuanModalProps) {
    const formId = useId();
    const [isAdding, setIsAdding] = useState(false);
    const [editingSatuan, setEditingSatuan] = useState<SatuanItem | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const {
        data,
        setData,
        post,
        put,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm<{
        kode_satuan: string;
        nama_satuan: string;
        metode_hitung: 'JUMLAH' | 'BERAT';
        keterangan: string;
        is_active: boolean;
    }>({
        kode_satuan: '',
        nama_satuan: '',
        metode_hitung: 'JUMLAH',
        keterangan: '',
        is_active: true,
    });

    const startAdd = () => {
        setEditingSatuan(null);
        clearErrors();
        reset();
        setData({
            kode_satuan: '',
            nama_satuan: '',
            metode_hitung: 'JUMLAH',
            keterangan: '',
            is_active: true,
        });
        setIsAdding(true);
    };

    const startEdit = (item: SatuanItem) => {
        setIsAdding(false);
        setEditingSatuan(item);
        clearErrors();
        setData({
            kode_satuan: item.kode_satuan,
            nama_satuan: item.nama_satuan,
            metode_hitung: item.metode_hitung,
            keterangan: item.keterangan ?? '',
            is_active: item.is_active,
        });
    };

    const cancelForm = () => {
        setIsAdding(false);
        setEditingSatuan(null);
        clearErrors();
        reset();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingSatuan) {
            put(`/satuan/${editingSatuan.id_satuan}`, {
                preserveScroll: true,
                onSuccess: () => {
                    cancelForm();
                },
            });
        } else {
            post('/satuan', {
                preserveScroll: true,
                onSuccess: () => {
                    cancelForm();
                },
            });
        }
    };

    const handleDelete = (item: SatuanItem) => {
        if (item.kode_satuan === 'kg' || item.kode_satuan === 'pcs') {
            return;
        }

        if (item.jenis_layanan_count && item.jenis_layanan_count > 0) {
            alert(
                `Satuan [${item.nama_satuan}] tidak dapat dihapus karena masih digunakan oleh ${item.jenis_layanan_count} jenis layanan.`,
            );
            return;
        }

        if (
            !confirm(
                `Yakin ingin menghapus satuan [${item.nama_satuan}] (${item.kode_satuan})?`,
            )
        ) {
            return;
        }

        setDeletingId(item.id_satuan);
        router.delete(`/satuan/${item.id_satuan}`, {
            preserveScroll: true,
            onFinish: () => setDeletingId(null),
        });
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Kelola Satuan Layanan"
            subtitle="Atur satuan hitung untuk layanan laundry (misal: pasang untuk sepatu, lembar untuk sprei, stel untuk jas, pcs untuk baju umum)."
            maxWidth="xl"
            footer={
                <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[2.5rem] items-center justify-center rounded-xl border border-[#D8E2E6] bg-white px-5 text-sm font-semibold text-[#0F172A] shadow-sm transition hover:bg-[#F8FAFC]"
                >
                    Tutup
                </button>
            }
        >
            <div className="space-y-5">
                {/* Header bar with Add Button */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-3.5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-white shadow-sm">
                            <Tag className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-sky-800">
                                Daftar Master Satuan
                            </p>
                            <p className="text-xs text-sky-700">
                                {satuanList.length} satuan terdaftar di sistem CleanWash.
                            </p>
                        </div>
                    </div>

                    {!isAdding && !editingSatuan && (
                        <button
                            type="button"
                            onClick={startAdd}
                            className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 active:bg-sky-800"
                        >
                            <Plus className="h-4 w-4" />
                            Tambah Satuan
                        </button>
                    )}
                </div>

                {/* Inline Add / Edit Form */}
                {(isAdding || editingSatuan) && (
                    <form
                        id={formId}
                        onSubmit={handleSubmit}
                        className="rounded-xl border border-[#0284C7]/30 bg-white p-4 shadow-md transition space-y-4"
                    >
                        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                                {editingSatuan ? (
                                    <>
                                        <Pencil className="h-3.5 w-3.5 text-sky-600" />
                                        Edit Satuan: {editingSatuan.nama_satuan}
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-3.5 w-3.5 text-sky-600" />
                                        Tambah Satuan Baru
                                    </>
                                )}
                            </span>
                            <button
                                type="button"
                                onClick={cancelForm}
                                className="inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#0F172A]"
                            >
                                <X className="h-4 w-4" /> Batal
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A]">
                                    Kode Satuan <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={data.kode_satuan}
                                    onChange={(e) =>
                                        setData(
                                            'kode_satuan',
                                            e.target.value
                                                .toLowerCase()
                                                .replace(/[^a-z0-9_-]/g, ''),
                                        )
                                    }
                                    placeholder="misal: pasang, lembar, stel, lusin"
                                    disabled={
                                        editingSatuan?.kode_satuan === 'kg' ||
                                        editingSatuan?.kode_satuan === 'pcs'
                                    }
                                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#0F172A] placeholder-[#94A3B8] shadow-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:bg-gray-100 disabled:text-gray-500"
                                    required
                                />
                                {errors.kode_satuan && (
                                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                                        {errors.kode_satuan}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A]">
                                    Nama Satuan <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={data.nama_satuan}
                                    onChange={(e) =>
                                        setData('nama_satuan', e.target.value)
                                    }
                                    placeholder="misal: Pasang, Lembar, Lusin"
                                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder-[#94A3B8] shadow-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                                    required
                                />
                                {errors.nama_satuan && (
                                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                                        {errors.nama_satuan}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A]">
                                    Metode Hitung Layanan <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    value={data.metode_hitung}
                                    onChange={(e) =>
                                        setData(
                                            'metode_hitung',
                                            e.target.value as 'JUMLAH' | 'BERAT',
                                        )
                                    }
                                    disabled={
                                        editingSatuan?.kode_satuan === 'kg' ||
                                        editingSatuan?.kode_satuan === 'pcs'
                                    }
                                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] shadow-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:bg-gray-100"
                                >
                                    <option value="JUMLAH">
                                        JUMLAH (Hitung Per Buah / Unit / Pasang)
                                    </option>
                                    <option value="BERAT">
                                        BERAT (Timbangan Kiloan)
                                    </option>
                                </select>
                                {errors.metode_hitung && (
                                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                                        {errors.metode_hitung}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A]">
                                    Keterangan / Penggunaan
                                </label>
                                <input
                                    type="text"
                                    value={data.keterangan}
                                    onChange={(e) =>
                                        setData('keterangan', e.target.value)
                                    }
                                    placeholder="misal: Khusus sepatu, sandal, kaos kaki"
                                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder-[#94A3B8] shadow-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                                />
                                {errors.keterangan && (
                                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                                        {errors.keterangan}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={cancelForm}
                                className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
                            >
                                <Check className="h-3.5 w-3.5" />
                                {editingSatuan
                                    ? 'Perbarui Satuan'
                                    : 'Simpan Satuan'}
                            </button>
                        </div>
                    </form>
                )}

                {/* Table of Units */}
                <div className="overflow-hidden rounded-xl border border-[#E2E8F0] shadow-sm">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#475569] border-b border-[#E2E8F0]">
                            <tr>
                                <th className="px-3.5 py-2.5">Satuan</th>
                                <th className="px-3 py-2.5">Metode</th>
                                <th className="hidden sm:table-cell px-3 py-2.5">Keterangan</th>
                                <th className="px-3 py-2.5 text-center">Terpakai</th>
                                <th className="px-3.5 py-2.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] bg-white">
                            {satuanList.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-8 text-center text-xs text-[#64748B]"
                                    >
                                        Belum ada satuan terdaftar.
                                    </td>
                                </tr>
                            ) : (
                                satuanList.map((item) => {
                                    const isSystem =
                                        item.kode_satuan === 'kg' ||
                                        item.kode_satuan === 'pcs';
                                    const inUse =
                                        (item.jenis_layanan_count ?? 0) > 0;

                                    return (
                                        <tr
                                            key={item.id_satuan}
                                            className="hover:bg-slate-50/70 transition"
                                        >
                                            <td className="px-3.5 py-2.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-[#0F172A]">
                                                        {item.nama_satuan}
                                                    </span>
                                                    <span className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                                                        {item.kode_satuan}
                                                    </span>
                                                    {isSystem && (
                                                        <span className="rounded bg-sky-100 px-1.5 py-0.2 text-[10px] font-medium text-sky-800">
                                                            Sistem
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                {item.metode_hitung === 'BERAT' ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                                                        <Scale className="h-2.5 w-2.5" />
                                                        BERAT
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-200">
                                                        <Layers className="h-2.5 w-2.5" />
                                                        JUMLAH
                                                    </span>
                                                )}
                                            </td>
                                            <td className="hidden sm:table-cell px-3 py-2.5 text-[#64748B]">
                                                {item.keterangan || '—'}
                                            </td>
                                            <td className="px-3 py-2.5 text-center font-medium text-[#475569]">
                                                {item.jenis_layanan_count !== undefined ? (
                                                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 font-semibold">
                                                        {item.jenis_layanan_count} Layanan
                                                    </span>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1">
                                                    {onSelectSatuan && item.metode_hitung === 'JUMLAH' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                onSelectSatuan(item.kode_satuan);
                                                                onClose();
                                                            }}
                                                            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition mr-1"
                                                            title="Gunakan satuan ini untuk jenis layanan"
                                                        >
                                                            <CheckCircle2 className="h-3 w-3" />
                                                            Pilih
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => startEdit(item)}
                                                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition"
                                                        title="Edit Satuan"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        disabled={
                                                            isSystem ||
                                                            inUse ||
                                                            deletingId === item.id_satuan
                                                        }
                                                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition disabled:cursor-not-allowed disabled:opacity-40"
                                                        title={
                                                            isSystem
                                                                ? 'Satuan bawaan sistem tidak dapat dihapus'
                                                                : inUse
                                                                  ? `Masih digunakan oleh ${item.jenis_layanan_count} jenis layanan`
                                                                  : 'Hapus Satuan'
                                                        }
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-amber-50/80 border border-amber-200 p-3 text-xs text-amber-900">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <p className="leading-relaxed">
                        <strong className="font-semibold">Catatan:</strong> Satuan dasar sistem seperti <code>kg</code> (timbangan kiloan) dan <code>pcs</code> (satuan unit standar) dilindungi untuk menjaga integritas transaksi masa lampau. Satuan baru yang Anda tambahkan dapat langsung dipilih saat membuat atau mengedit jenis layanan laundry.
                    </p>
                </div>
            </div>
        </Modal>
    );
}
