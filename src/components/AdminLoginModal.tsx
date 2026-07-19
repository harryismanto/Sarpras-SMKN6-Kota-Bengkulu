import React, { useState } from 'react';
import { X, Mail, Lock, Eye, EyeOff, ShieldAlert, ShieldCheck } from 'lucide-react';

interface AdminLoginModalProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (email: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  id,
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  if (!isOpen) return null;

  const [email, setEmail] = useState('sarprassmkn6kotabengkulu@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const targetEmail = 'sarprassmkn6kotabengkulu@gmail.com';
    const targetPassword = 'sarpras6'; // Intuitive default password for Sarpras SMKN 6

    if (email.trim().toLowerCase() !== targetEmail) {
      setError('Hanya akun email Sarpras SMKN 6 yang diizinkan untuk mengakses fitur Admin.');
      return;
    }

    if (password !== targetPassword) {
      setError('Kata sandi salah. Silakan periksa kembali kata sandi admin.');
      return;
    }

    // Login successful!
    onLoginSuccess(email.trim().toLowerCase());
    onClose();
  };

  return (
    <div id={id} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      {/* Click outside to close */}
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0f172a] shadow-2xl p-6 md:p-8 z-10 overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-850 pb-4 mb-5">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-500/10 p-1.5 border border-indigo-500/20">
              <ShieldCheck className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Login Administrator</h3>
              <p className="text-[10px] text-slate-400 font-medium">Khusus Petugas Sarpras & Pengelola</p>
            </div>
          </div>
          <button
            id={`${id}-close`}
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/25 rounded-xl p-3 text-xs text-rose-300">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Email input */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Alamat Email Admin
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sarprassmkn6kotabengkulu@gmail.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950/80 text-xs font-semibold text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
              />
            </div>
            <p className="text-[10px] text-slate-500 italic">
              Disarankan menggunakan akun email utama Sarpras SMKN 6.
            </p>
          </div>

          {/* Password input */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Kata Sandi Admin
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi..."
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-800 bg-slate-950/80 text-xs font-semibold text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 transition"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[10px] text-slate-400">
                Sandi Default: <strong className="text-slate-200">sarpras6</strong>
              </span>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full mt-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 active:scale-[0.98] transition cursor-pointer"
          >
            Masuk Sebagai Administrator
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-850 text-center">
          <p className="text-[10px] text-slate-500 leading-relaxed">
            Jika Anda adalah guru, murid, atau wali kelas, Anda tidak perlu masuk. Halaman utama menyajikan data langsung dan real-time dari database online.
          </p>
        </div>
      </div>
    </div>
  );
};
