import { Head, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Eye,
    EyeOff,
    Lock,
    Mail,
    Phone,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import CleanWashLogo from '@/Components/CleanWashLogo';
import { RoleBadge } from '@/Components/StatusBadge';
import type { StaffAktivasiProps } from '@/types';
import { useState, type FormEvent } from 'react';

export default function StaffAktivasi({ token, invitation }: StaffAktivasiProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post(`/aktivasi/${token}`);
    };

    return (
        <div className="flex min-h-screen flex-col justify-center bg-slate-50 py-12 sm:px-6 lg:px-8">
            <Head title={`Aktivasi Akun - ${invitation.nama}`} />

            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <div className="flex justify-center">
                    <CleanWashLogo className="h-12 w-auto" />
                </div>
                <h1 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
                    Aktivasi Akun Staf CleanWash
                </h1>
                <p className="mt-1 text-center text-xs text-slate-500">
                    Buat kata sandi akun Anda untuk mulai menggunakan sistem operasional.
                </p>
            </div>

            <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-md">
                    {/* Candidate Info Badge */}
                    <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">
                                    Undangan Resmi
                                </span>
                                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                                    {invitation.nama}
                                </h2>
                            </div>
                            <RoleBadge role={invitation.role} />
                        </div>

                        <div className="mt-3 space-y-1 text-xs text-slate-600">
                            <div className="flex items-center gap-2">
                                <Mail className="h-3.5 w-3.5 text-slate-400" />
                                <span>{invitation.email}</span>
                            </div>
                            <div className="flex items-center gap-2 font-mono">
                                <Phone className="h-3.5 w-3.5 text-slate-400" />
                                <span>+{invitation.no_whatsapp}</span>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label
                                htmlFor="password"
                                className="block text-xs font-medium text-slate-700"
                            >
                                Buat Kata Sandi Baru
                            </label>
                            <div className="relative mt-1">
                                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    required
                                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-10 pl-10 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Minimal 8 karakter"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="mt-1 text-xs text-rose-500">{errors.password}</p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="password_confirmation"
                                className="block text-xs font-medium text-slate-700"
                            >
                                Ulangi Konfirmasi Kata Sandi
                            </label>
                            <div className="relative mt-1">
                                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    id="password_confirmation"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    required
                                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-10 pl-10 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Ketik ulang kata sandi yang sama"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                            {errors.password_confirmation && (
                                <p className="mt-1 text-xs text-rose-500">{errors.password_confirmation}</p>
                            )}
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={processing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50"
                            >
                                <ShieldCheck className="h-4 w-4" />
                                <span>{processing ? 'Mengaktifkan Akun...' : 'Aktifkan Akun & Masuk'}</span>
                            </button>
                        </div>
                    </form>

                    <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
                        Sistem Operasional Laundry Terintegrasi CleanWash &copy; 2026
                    </div>
                </div>
            </div>
        </div>
    );
}
