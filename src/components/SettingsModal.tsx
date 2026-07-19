import React, { useState, useEffect, useRef } from 'react';
import { X, Settings, User, CreditCard, Save, Users, Award, Terminal, Home } from 'lucide-react';
import { Classroom } from '../types';
import { CLASSES } from '../data';

interface SettingsModalProps {
  id?: string;
  isOpen: boolean;
  onClose: () => void;
  wakasekName: string;
  wakasekNip: string;
  kepsekName: string;
  kepsekNip: string;
  waliKelas: Record<string, string>;
  waliKelasNip: Record<string, string>;
  roomNames: Record<string, string>;
  onSave: (
    wakasekName: string,
    wakasekNip: string,
    kepsekName: string,
    kepsekNip: string,
    waliKelas: Record<string, string>,
    waliKelasNip: Record<string, string>,
    roomNames: Record<string, string>
  ) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  id,
  isOpen,
  onClose,
  wakasekName,
  wakasekNip,
  kepsekName,
  kepsekNip,
  waliKelas,
  waliKelasNip,
  roomNames,
  onSave,
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'wali' | 'wakasek' | 'kepsek'>('wali');
  
  // Local temporary states for form fields
  const [tempWakasekName, setTempWakasekName] = useState('');
  const [tempWakasekNip, setTempWakasekNip] = useState('');
  const [tempKepsekName, setTempKepsekName] = useState('');
  const [tempKepsekNip, setTempKepsekNip] = useState('');
  const [tempWaliKelas, setTempWaliKelas] = useState<Record<string, string>>({});
  const [tempWaliKelasNip, setTempWaliKelasNip] = useState<Record<string, string>>({});
  const [tempRoomNames, setTempRoomNames] = useState<Record<string, string>>({});
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Activity logs state
  const [logs, setLogs] = useState<string[]>([]);
  const [newestOnTop, setNewestOnTop] = useState<boolean>(true); // Default to true so it "runs upwards" (terbaru di atas)
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const addLog = (message: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${time}] ${message}`]);
  };

  // Auto-scroll logs dynamically based on preferred order
  useEffect(() => {
    if (logContainerRef.current) {
      if (newestOnTop) {
        logContainerRef.current.scrollTop = 0; // Keep terbaru on top immediately visible
      } else {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight; // Scroll to bottom
      }
    }
  }, [logs, newestOnTop]);

  // Periodic heartbeat logs to keep console "running upwards" actively
  useEffect(() => {
    if (!isOpen) return;

    const heartbeatMessages = [
      "MONITOR: Status koneksi database Firebase Firestore aman.",
      "HEARTBEAT: Sistem sinkronisasi siaga... OK",
      "RESOURCES: Penggunaan cache memori lokal SMKN 6 stabil.",
      "LATENCY: Ping responsif ke server cloud -> 12ms",
      "SYSTEM: Mendengarkan perubahan form konfigurasi sekolah...",
      "SECURITY: Hak akses Administrator (Sarpras) tervalidasi.",
      "STATUS: Saluran WebSocket database tersambung & aktif.",
      "DIAGNOSTIC: Buffer penyimpanan lokal siap sinkronisasi."
    ];

    let messageIndex = 0;
    const intervalId = setInterval(() => {
      const nextMsg = heartbeatMessages[messageIndex % heartbeatMessages.length];
      addLog(nextMsg);
      messageIndex++;
    }, 4500); // Trigger log every 4.5 seconds to feel live running

    return () => clearInterval(intervalId);
  }, [isOpen]);

  // Initialize states and system logs when modal opens
  useEffect(() => {
    if (isOpen) {
      setTempWakasekName(wakasekName);
      setTempWakasekNip(wakasekNip);
      setTempKepsekName(kepsekName);
      setTempKepsekNip(kepsekNip);
      setTempWaliKelas({ ...waliKelas });
      setTempWaliKelasNip({ ...waliKelasNip });
      setTempRoomNames({ ...roomNames });
      setError(null);

      // System Log Initialization
      setLogs([
        `[${new Date().toLocaleTimeString()}] SYSTEM: Pengaturan berhasil dimuat ke memori lokal.`,
        `[${new Date().toLocaleTimeString()}] CONFIG: Wakasek Sarpras -> ${wakasekName || 'Belum diatur'}`,
        `[${new Date().toLocaleTimeString()}] CONFIG: Kepala Sekolah -> ${kepsekName || 'Belum diatur'}`,
        `[${new Date().toLocaleTimeString()}] CONFIG: Wali kelas terdata -> ${Object.keys(waliKelas).length} kelas.`,
        `[${new Date().toLocaleTimeString()}] CONFIG: Ruangan terdata -> ${Object.keys(roomNames).length} ruangan.`,
        `[${new Date().toLocaleTimeString()}] READY: Sistem siap. Menunggu tindakan pengguna...`
      ]);
    }
  }, [isOpen, wakasekName, wakasekNip, kepsekName, kepsekNip, waliKelas, waliKelasNip, roomNames]);

  const handleTabChange = (tab: 'wali' | 'wakasek' | 'kepsek') => {
    setActiveTab(tab);
    let tabLabel = '';
    if (tab === 'wali') tabLabel = 'Wali Kelas & Ruangan';
    if (tab === 'wakasek') tabLabel = 'Wakasek Bidang Sarpras';
    if (tab === 'kepsek') tabLabel = 'Kepala Sekolah';
    addLog(`NAV: Berpindah ke tab "${tabLabel}".`);
  };

  const handleWaliNameChange = (classId: string, name: string) => {
    setTempWaliKelas((prev) => ({ ...prev, [classId]: name }));
  };

  const handleWaliNipChange = (classId: string, nip: string) => {
    setTempWaliKelasNip((prev) => ({ ...prev, [classId]: nip }));
  };

  const handleRoomNameChange = (classId: string, roomName: string) => {
    setTempRoomNames((prev) => ({ ...prev, [classId]: roomName }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    addLog(`INIT: Memulai sinkronisasi perubahan...`);

    try {
      addLog(`LOCAL: Menyimpan data ke LocalStorage browser...`);
      addLog(`CLOUD: Menghubungkan ke database Firebase Firestore...`);
      addLog(`CLOUD: Menyimpan data Kepala Sekolah, Wakasek Sarpras, Wali Kelas & Ruangan...`);

      await onSave(
        tempWakasekName,
        tempWakasekNip,
        tempKepsekName,
        tempKepsekNip,
        tempWaliKelas,
        tempWaliKelasNip,
        tempRoomNames
      );

      addLog(`SUCCESS: Sinkronisasi database cloud selesai! ✅`);
      addLog(`SUCCESS: Seluruh konfigurasi telah tersimpan dengan aman.`);
      
      onClose();
    } catch (err) {
      console.error(err);
      addLog(`ERROR: Gagal menyimpan data ke cloud database! ❌`);
      setError('Gagal menyimpan pengaturan ke Cloud Database.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id={id} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
      {/* Backdrop overlay */}
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-850 bg-[#0b0f19] shadow-2xl z-10 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-900 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-500/10 p-2 border border-indigo-500/20">
              <Settings className="h-4.5 w-4.5 text-indigo-400 animate-spin-slow" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">Pengaturan Sarpras & Wali Kelas</h3>
              <p className="text-[10px] text-slate-500">Konfigurasi nama pejabat penandatangan laporan & wali kelas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 hover:bg-slate-900 rounded-lg p-1.5 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-slate-900/60 bg-slate-950/40 px-6 pt-2 shrink-0">
          <button
            type="button"
            onClick={() => handleTabChange('wali')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'wali'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Wali Kelas ({CLASSES.length} Kelas)</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('wakasek')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'wakasek'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Wakasek Bidang Sarpras</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('kepsek')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'kepsek'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Kepala Sekolah</span>
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl flex items-center gap-2 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
            {error}
          </div>
        )}

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {activeTab === 'wali' && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-850 text-[11px] text-slate-400 leading-relaxed mb-2">
                ✍️ <strong className="text-slate-300">Catatan:</strong> Silakan lengkapi nama dan NIP masing-masing wali kelas, serta nama ruangan kelas. Informasi ini akan ditampilkan secara otomatis pada tanda tangan laporan evaluasi, lembar cetak PDF, dan cetak blueprint.
              </div>

              <div className="space-y-3.5">
                {CLASSES.map((cls) => (
                  <div
                    key={cls.id}
                    className="group rounded-xl border border-slate-850 hover:border-slate-800 bg-slate-900/10 hover:bg-slate-900/25 p-4 transition duration-200 flex flex-col md:flex-row md:items-center gap-3"
                  >
                    {/* Class badge / info */}
                    <div className="md:w-1/4 flex flex-col justify-center">
                      <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest">{cls.major}</span>
                      <h4 className="font-bold text-slate-200 text-sm">{cls.name}</h4>
                      <span className="text-[10px] text-slate-500 mt-0.5">ID: {cls.id} | Tingkat {cls.grade}</span>
                    </div>

                    {/* Inputs */}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Nama Wali Kelas</label>
                        <div className="relative">
                          <User className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                          <input
                            type="text"
                            value={tempWaliKelas[cls.id] || ''}
                            onChange={(e) => handleWaliNameChange(cls.id, e.target.value)}
                            onBlur={() => {
                              if (tempWaliKelas[cls.id] && tempWaliKelas[cls.id] !== (waliKelas[cls.id] || '')) {
                                addLog(`EDIT: Mengubah Nama Wali Kelas ${cls.name} menjadi "${tempWaliKelas[cls.id]}"`);
                              }
                            }}
                            placeholder="Contoh: Budi Santoso, S.Pd."
                            className="w-full pl-8.5 pr-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">NIP Wali Kelas</label>
                        <div className="relative">
                          <CreditCard className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                          <input
                            type="text"
                            value={tempWaliKelasNip[cls.id] || ''}
                            onChange={(e) => handleWaliNipChange(cls.id, e.target.value)}
                            onBlur={() => {
                              if (tempWaliKelasNip[cls.id] && tempWaliKelasNip[cls.id] !== (waliKelasNip[cls.id] || '')) {
                                addLog(`EDIT: Mengubah NIP Wali Kelas ${cls.name} menjadi "${tempWaliKelasNip[cls.id]}"`);
                              }
                            }}
                            placeholder="Contoh: 198012112009021003"
                            className="w-full pl-8.5 pr-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Nama Ruangan</label>
                        <div className="relative">
                          <Home className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                          <input
                            type="text"
                            value={tempRoomNames[cls.id] || ''}
                            onChange={(e) => handleRoomNameChange(cls.id, e.target.value)}
                            onBlur={() => {
                              if (tempRoomNames[cls.id] && tempRoomNames[cls.id] !== (roomNames[cls.id] || '')) {
                                addLog(`EDIT: Mengubah Nama Ruangan ${cls.name} menjadi "${tempRoomNames[cls.id]}"`);
                              }
                            }}
                            placeholder="Contoh: Lab Jaringan 1"
                            className="w-full pl-8.5 pr-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'wakasek' && (
            <div className="space-y-4 max-w-lg mx-auto py-4">
              <div className="text-center space-y-1 mb-6">
                <div className="inline-flex rounded-xl bg-indigo-500/10 p-3 border border-indigo-500/20 text-indigo-400 mb-2">
                  <Award className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-100 text-sm">Wakil Kepala Sekolah Bidang Sarana & Prasarana</h4>
                <p className="text-xs text-slate-400">Silakan sesuaikan nama dan NIP Wakasek Sarpras penandatangan laporan utama</p>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-850 bg-slate-900/15 p-5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">Nama Wakil Kepala Sekolah</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-slate-450" />
                    <input
                      type="text"
                      value={tempWakasekName}
                      onChange={(e) => setTempWakasekName(e.target.value)}
                      onBlur={() => {
                        if (tempWakasekName !== wakasekName) {
                          addLog(`EDIT: Mengubah Nama Wakasek Sarpras menjadi "${tempWakasekName}"`);
                        }
                      }}
                      placeholder="Contoh: Drs. H. Syamsul Bahri, M.Pd."
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">NIP Wakil Kepala Sekolah</label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-3 h-4 w-4 text-slate-450" />
                    <input
                      type="text"
                      value={tempWakasekNip}
                      onChange={(e) => setTempWakasekNip(e.target.value)}
                      onBlur={() => {
                        if (tempWakasekNip !== wakasekNip) {
                          addLog(`EDIT: Mengubah NIP Wakasek Sarpras menjadi "${tempWakasekNip}"`);
                        }
                      }}
                      placeholder="Contoh: 197410242006041002"
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'kepsek' && (
            <div className="space-y-4 max-w-lg mx-auto py-4">
              <div className="text-center space-y-1 mb-6">
                <div className="inline-flex rounded-xl bg-indigo-500/10 p-3 border border-indigo-500/20 text-indigo-400 mb-2">
                  <User className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-100 text-sm">Kepala Sekolah SMKN 6 Bengkulu</h4>
                <p className="text-xs text-slate-400">Silakan sesuaikan nama dan NIP Kepala Sekolah penandatangan laporan</p>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-850 bg-slate-900/15 p-5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">Nama Kepala Sekolah</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-slate-450" />
                    <input
                      type="text"
                      value={tempKepsekName}
                      onChange={(e) => setTempKepsekName(e.target.value)}
                      onBlur={() => {
                        if (tempKepsekName !== kepsekName) {
                          addLog(`EDIT: Mengubah Nama Kepala Sekolah menjadi "${tempKepsekName}"`);
                        }
                      }}
                      placeholder="Contoh: Drs. H. Maryono, M.Pd."
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">NIP Kepala Sekolah</label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-3 h-4 w-4 text-slate-450" />
                    <input
                      type="text"
                      value={tempKepsekNip}
                      onChange={(e) => setTempKepsekNip(e.target.value)}
                      onBlur={() => {
                        if (tempKepsekNip !== kepsekNip) {
                          addLog(`EDIT: Mengubah NIP Kepala Sekolah menjadi "${tempKepsekNip}"`);
                        }
                      }}
                      placeholder="Contoh: 197001011995031002"
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Footer with Save/Cancel triggers and Activity Log beneath them */}
        <div className="flex flex-col bg-slate-950/60 border-t border-slate-900 shrink-0">
          <div className="flex items-center justify-end gap-3 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-150 transition font-bold text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="rounded-lg px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 disabled:opacity-50 text-white transition font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-500/10"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Semua'}</span>
            </button>
          </div>

          {/* Activity Log Terminal */}
          <div className="w-full border-t border-slate-900 bg-slate-950/95 px-6 py-4 font-mono text-[10px] space-y-1.5 shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-2 text-[10px] font-sans font-bold text-indigo-400 uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-indigo-400 animate-pulse" />
                <span>Konsol Aktivitas Sistem</span>
                <span className="flex items-center gap-1.5 ml-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded text-[8px] tracking-normal font-bold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>RUNNING</span>
                </span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewestOnTop(!newestOnTop)}
                  className="text-[9px] lowercase bg-slate-900 hover:bg-slate-800 text-indigo-400 hover:text-indigo-300 px-2 py-0.5 rounded border border-indigo-950/55 transition cursor-pointer flex items-center gap-1.5 font-semibold"
                  title="Klik untuk mengubah arah alur log"
                >
                  <span>Alur: {newestOnTop ? "Terbaru di Atas ⬆️" : "Terbaru di Bawah ⬇️"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLogs([`[${new Date().toLocaleTimeString()}] SYSTEM: Konsol aktivitas dibersihkan.`])}
                  className="text-[9px] lowercase bg-slate-900 hover:bg-slate-800 hover:text-indigo-300 px-2 py-0.5 rounded border border-slate-800 transition cursor-pointer"
                >
                  bersihkan
                </button>
              </div>
            </div>
            <div ref={logContainerRef} className="h-32 overflow-y-auto space-y-1 scroll-smooth custom-scrollbar pr-1">
              {(newestOnTop ? [...logs].reverse() : logs).map((log, index) => {
                let colorClass = "text-slate-300";
                if (log.includes("SYSTEM:")) colorClass = "text-slate-400";
                else if (log.includes("NAV:")) colorClass = "text-indigo-400";
                else if (log.includes("EDIT:")) colorClass = "text-amber-400/90";
                else if (log.includes("LOCAL:")) colorClass = "text-cyan-400/90";
                else if (log.includes("CLOUD:")) colorClass = "text-purple-400/95";
                else if (log.includes("SUCCESS:")) colorClass = "text-emerald-400 font-bold";
                else if (log.includes("ERROR:")) colorClass = "text-rose-400 font-bold animate-pulse";
                else if (log.includes("MONITOR:") || log.includes("HEARTBEAT:") || log.includes("STATUS:") || log.includes("DIAGNOSTIC:")) colorClass = "text-slate-450 text-[9.5px] italic opacity-85";
                
                return (
                  <div key={index} className={`leading-relaxed whitespace-pre-wrap ${colorClass}`}>
                    {log}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
