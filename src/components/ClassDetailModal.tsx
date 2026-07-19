import React, { useState, useEffect, useRef } from 'react';
import { Classroom, ClassroomRating, getCategory, RATING_CATEGORIES, CLASS_BG_OPTIONS } from '../types';
import { X, Calendar, MessageSquare, TrendingUp, Sparkles, AlertCircle, FileSpreadsheet, Palette, User, Printer, Save } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CustomDatePicker } from './CustomDatePicker';
import { ClassroomLayout } from './ClassroomLayout';

interface ClassDetailModalProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  classroom: Classroom | null;
  ratings: ClassroomRating[]; // All ratings in the database
  onEvaluateDirectly: (classId: string) => void;
  classBgColors: Record<string, string>;
  onUpdateClassBg: (classId: string, bgId: string) => void;
  waliKelas: Record<string, string>;
  waliKelasNip: Record<string, string>;
  roomNames: Record<string, string>;
  wakasekName: string;
  wakasekNip: string;
  kepsekName: string;
  kepsekNip: string;
  isAdmin?: boolean;
}

export const ClassDetailModal: React.FC<ClassDetailModalProps> = ({
  id,
  isOpen,
  onClose,
  classroom,
  ratings,
  onEvaluateDirectly,
  classBgColors,
  onUpdateClassBg,
  waliKelas,
  waliKelasNip,
  roomNames,
  wakasekName,
  wakasekNip,
  kepsekName,
  kepsekNip,
  isAdmin = false,
}) => {
  const [printTimeframe, setPrintTimeframe] = useState<'hari_ini' | 'hari_pilih' | 'hari' | 'minggu' | 'bulan' | '6bulan' | 'tahun' | 'semua'>('semua');
  const [tempBgId, setTempBgId] = useState('slate');
  const [activeTab, setActiveTab] = useState<'stats' | 'layout'>('stats');
  const [customDate, setCustomDate] = useState<string>(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const getTodayString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    if (classroom) {
      setTempBgId(classBgColors[classroom.id] || 'slate');
    }
  }, [classroom?.id, isOpen, classBgColors]);

  // Sync customDate with classroom's latest evaluation date if available when classroom changes
  useEffect(() => {
    if (classroom) {
      const currentClassRatings = ratings
        .filter((r) => r.classId === classroom.id)
        .sort((a, b) => a.date.localeCompare(b.date));
      if (currentClassRatings.length > 0) {
        setCustomDate(currentClassRatings[currentClassRatings.length - 1].date);
      }
    }
  }, [classroom?.id, ratings]);

  if (!isOpen || !classroom) return null;

  const hasChanges = tempBgId !== (classBgColors[classroom.id] || 'slate');

  const handleSaveClassSettings = () => {
    onUpdateClassBg(classroom.id, tempBgId);
  };

  // Filter ratings for this class and sort by date ascending for the chart
  const classRatings = ratings
    .filter((r) => r.classId === classroom.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Sort descending for the chronological audit log list
  const chronologicalLogs = [...classRatings].reverse();

  const latestRating = chronologicalLogs[0] || null;

  // Format date for display
  const formatDate = (dateStr: string) => {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    try {
      const d = new Date(dateStr);
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    } catch {
      return dateStr;
    }
  };

  // Find anchor date: use the most recent rating's date, or default to '2026-07-03'
  const getAnchorDate = () => {
    if (classRatings.length > 0) {
      return new Date(classRatings[classRatings.length - 1].date);
    }
    return new Date('2026-07-03');
  };

  // Filter logs for print report based on printTimeframe
  const filteredLogsForPrint = chronologicalLogs.filter((log) => {
    if (printTimeframe === 'hari_ini') {
      const todayStr = getTodayString();
      return log.date === todayStr;
    }
    if (printTimeframe === 'hari_pilih') {
      return log.date === customDate;
    }
    if (printTimeframe === 'hari') {
      const latestDate = classRatings[classRatings.length - 1]?.date;
      return latestDate ? log.date === latestDate : true;
    }
    
    const anchor = getAnchorDate();
    const logDate = new Date(log.date);
    const diffTime = anchor.getTime() - logDate.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24); // precise float difference

    if (printTimeframe === 'minggu') {
      return diffDays >= -0.5 && diffDays <= 7.5;
    } else if (printTimeframe === 'bulan') {
      return diffDays >= -0.5 && diffDays <= 30.5;
    } else if (printTimeframe === '6bulan') {
      return diffDays >= -0.5 && diffDays <= 180.5;
    } else if (printTimeframe === 'tahun') {
      return diffDays >= -0.5 && diffDays <= 365.5;
    }
    return true; // semua
  });

  const hasFilteredLogs = filteredLogsForPrint.length > 0;
  const avgScore = hasFilteredLogs
    ? Math.round(filteredLogsForPrint.reduce((acc, curr) => acc + curr.averageScore, 0) / filteredLogsForPrint.length)
    : null;
  const avgLantai = hasFilteredLogs
    ? Math.round(filteredLogsForPrint.reduce((acc, curr) => acc + curr.kebersihanLantai, 0) / filteredLogsForPrint.length)
    : null;
  const avgMejaKursi = hasFilteredLogs
    ? Math.round(filteredLogsForPrint.reduce((acc, curr) => acc + curr.kerapianMejaKursi, 0) / filteredLogsForPrint.length)
    : null;
  const avgLuar = hasFilteredLogs
    ? Math.round(filteredLogsForPrint.reduce((acc, curr) => acc + curr.kebersihanLuar, 0) / filteredLogsForPrint.length)
    : null;
  const avgKeamanan = hasFilteredLogs
    ? Math.round(filteredLogsForPrint.reduce((acc, curr) => acc + curr.keamananPintuJendela, 0) / filteredLogsForPrint.length)
    : null;

  const getTimeframeLabel = () => {
    switch (printTimeframe) {
      case 'hari_ini':
        return `Hari Ini (${formatDate(getTodayString())})`;
      case 'hari_pilih':
        return `Harian Tanggal ${formatDate(customDate)}`;
      case 'hari':
        return `Harian (${classRatings[classRatings.length - 1] ? formatDate(classRatings[classRatings.length - 1].date) : 'Hari Ini'})`;
      case 'minggu':
        return 'Mingguan (7 Hari Terakhir)';
      case 'bulan':
        return 'Bulanan (30 Hari Terakhir)';
      case '6bulan':
        return 'Semesteran (6 Bulan Terakhir)';
      case 'tahun':
        return 'Tahunan (1 Tahun Terakhir)';
      default:
        return 'Semua Riwayat Penilaian';
    }
  };

  // Process data for the Recharts AreaChart
  const chartData = classRatings.map((r) => {
    // Simplify date for chart axis label (e.g., DD/MM)
    const dateParts = r.date.split('-');
    const label = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}` : r.date;
    return {
      date: r.date,
      displayDate: label,
      'Rata-rata': r.averageScore,
      'Lantai': r.kebersihanLantai,
      'Meja/Kursi': r.kerapianMejaKursi,
      'Luar Kelas': r.kebersihanLuar,
      'Pintu/Jendela': r.keamananPintuJendela,
    };
  });

  return (
    <div id={id} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm print:bg-white print:p-0 print:absolute print:inset-0 print:z-50 print:block print:overflow-visible">
      {/* Background click to close */}
      <div className="absolute inset-0 print:hidden" onClick={onClose} />

      {/* Modal Content container */}
      <div className={`relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0f172a] shadow-2xl p-6 md:p-8 custom-scrollbar z-10 ${activeTab === 'layout' ? 'print:p-0 print:border-none print:bg-white print:max-h-none print:overflow-visible' : 'print:hidden'}`}>
        
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-5 print:hidden">
          <div>
            <div className="flex flex-wrap gap-2 items-center mb-1.5">
              <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 uppercase tracking-wider">
                {classroom.major}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800/50 border border-slate-800 text-xs font-semibold text-slate-400">
                Tingkat {classroom.grade}
              </span>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-slate-100 tracking-tight">
              {classroom.name}
            </h3>
            {/* Background Customizer Color Dots and Wali Kelas Input */}
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
              {/* Background Customizer Color Dots */}
              {isAdmin && (
                <div className="flex items-center gap-2.5 bg-slate-900/40 px-3 py-2 rounded-lg border border-slate-800/60 w-fit">
                  <span className="text-[11px] text-slate-400 font-bold flex items-center gap-1 uppercase tracking-wider">
                    <Palette className="h-3.5 w-3.5 text-blue-400" />
                    <span>Warna Tema Kartu:</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {CLASS_BG_OPTIONS.map((opt) => {
                      const isSelected = tempBgId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => setTempBgId(opt.id)}
                          title={opt.name}
                          type="button"
                          className={`h-5 w-5 rounded-full ${opt.dotClass} flex items-center justify-center transition-all duration-200 cursor-pointer hover:scale-110 active:scale-95 border ${
                            isSelected ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-slate-950 scale-110 border-white' : 'opacity-75 hover:opacity-100 border-transparent'
                          }`}
                        >
                          {isSelected && (
                            <div className="h-1 w-1 rounded-full bg-white shadow-sm" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Wali Kelas & NIP Badge (Read Only) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 bg-slate-900/40 px-3 py-2 rounded-lg border border-slate-800/60 w-fit">
                <div className="flex items-center gap-1.5 shrink-0">
                  <User className="h-3.5 w-3.5 text-indigo-400" />
                  <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Wali Kelas:</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs font-bold text-slate-200">
                  <span>{waliKelas[classroom.id] || 'Belum diisi'}</span>
                  {waliKelasNip[classroom.id] && (
                    <span className="text-[10px] text-slate-450 font-normal sm:border-l sm:border-slate-800 sm:pl-2">
                      NIP. {waliKelasNip[classroom.id]}
                    </span>
                  )}
                </div>
              </div>

              {/* Simpan Perubahan Button */}
              {isAdmin && hasChanges && (
                <button
                  id={`${id}-save-settings-btn`}
                  type="button"
                  onClick={handleSaveClassSettings}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition duration-200 shadow-lg shadow-emerald-500/10 active:scale-95 cursor-pointer border border-emerald-500/30 shrink-0"
                  title="Simpan Warna Tema"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan</span>
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id={`${id}-close-button`}
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800/80 mt-4 overflow-x-auto gap-2 scrollbar-none shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`pb-3 px-4 text-sm font-black transition-all border-b-2 flex items-center gap-2 tracking-tight cursor-pointer ${
              activeTab === 'stats'
                ? 'border-blue-500 text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-800'
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            <span>Statistik & Riwayat Evaluasi</span>
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab('layout')}
            className={`pb-3 px-4 text-sm font-black transition-all border-b-2 flex items-center gap-2 tracking-tight cursor-pointer ${
              activeTab === 'layout'
                ? 'border-blue-500 text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-800'
            }`}
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>Layout Susunan Meja (Modern) ✨</span>
          </button>
        </div>

        {/* Main Content Area */}
        {activeTab === 'stats' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
          
          {/* Left Panel: Analytics & Graph (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Overview / Key Score */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Evaluasi Terakhir
                </span>
                {latestRating ? (
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-100">{latestRating.averageScore}%</span>
                    <span className={`text-xs font-extrabold text-emerald-400 ${getCategory(latestRating.averageScore).textClass}`}>
                      {getCategory(latestRating.averageScore).label}
                    </span>
                  </div>
                ) : (
                  <span className="mt-2 text-sm font-semibold text-slate-400">Belum Dinilai</span>
                )}
                <span className="text-[10px] text-slate-400 mt-1">
                  {latestRating ? `Terakhir pada ${formatDate(latestRating.date)}` : 'Butuh penilaian harian'}
                </span>
              </div>

              {/* Total Logs */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Frekuensi Penilaian
                </span>
                <span className="text-3xl font-black text-slate-100 mt-2">{classRatings.length}</span>
                <span className="text-[10px] text-slate-400 mt-1">Total evaluasi tersimpan</span>
              </div>

              {/* Major Rank Suggestion */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Rekomendasi Tindakan
                </span>
                {latestRating && latestRating.averageScore < 71 ? (
                  <span className="text-xs font-medium text-rose-400 mt-2 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" /> Bersihkan Lantai / Meja
                  </span>
                ) : (
                  <span className="text-xs font-medium text-emerald-400 mt-2 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" /> Pertahankan Kerapian!
                  </span>
                )}
                <span className="text-[10px] text-slate-400 mt-1">Berdasarkan skor terakhir</span>
              </div>
            </div>

            {/* Performance Over Time Chart */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-slate-400" />
                  <h4 className="text-sm font-bold text-slate-200">Tren Skor Evaluasi</h4>
                </div>
                <span className="text-xs text-slate-500">Urutan waktu (lama ke baru)</span>
              </div>

              {chartData.length < 2 ? (
                <div className="h-[200px] flex items-center justify-center border border-dashed border-slate-800 rounded-lg text-slate-500 text-xs text-center p-4">
                  Butuh minimal 2 data penilaian untuk menampilkan grafik tren.<br />
                  Gunakan tombol input di bawah untuk menambah data.
                </div>
              ) : (
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="displayDate" stroke="#475569" fontSize={10} tickLine={false} />
                      <YAxis domain={[0, 100]} stroke="#475569" fontSize={10} tickLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                        labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="Rata-rata"
                        stroke="#3b82f6"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#scoreGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Latest Evaluation Indicators Detail */}
            {latestRating && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-5 space-y-4">
                <h4 className="text-sm font-bold text-slate-200">Rincian Indikator Terbaru</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Floor */}
                  <div className="space-y-1 rounded-lg bg-slate-950 p-3 border border-slate-850">
                    <span className="text-xs text-slate-400 block font-medium">Kebersihan Lantai</span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-lg font-bold text-slate-200">{latestRating.kebersihanLantai}%</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getCategory(latestRating.kebersihanLantai).bgColor} ${getCategory(latestRating.kebersihanLantai).textClass}`}>
                        {getCategory(latestRating.kebersihanLantai).label}
                      </span>
                    </div>
                  </div>

                  {/* Desks */}
                  <div className="space-y-1 rounded-lg bg-slate-950 p-3 border border-slate-850">
                    <span className="text-xs text-slate-400 block font-medium">Kerapian Meja & Kursi</span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-lg font-bold text-slate-200">{latestRating.kerapianMejaKursi}%</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getCategory(latestRating.kerapianMejaKursi).bgColor} ${getCategory(latestRating.kerapianMejaKursi).textClass}`}>
                        {getCategory(latestRating.kerapianMejaKursi).label}
                      </span>
                    </div>
                  </div>

                  {/* Outside */}
                  <div className="space-y-1 rounded-lg bg-slate-950 p-3 border border-slate-850">
                    <span className="text-xs text-slate-400 block font-medium">Kebersihan Luar Kelas</span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-lg font-bold text-slate-200">{latestRating.kebersihanLuar}%</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getCategory(latestRating.kebersihanLuar).bgColor} ${getCategory(latestRating.kebersihanLuar).textClass}`}>
                        {getCategory(latestRating.kebersihanLuar).label}
                      </span>
                    </div>
                  </div>

                  {/* Security */}
                  <div className="space-y-1 rounded-lg bg-slate-950 p-3 border border-slate-850">
                    <span className="text-xs text-slate-400 block font-medium">Keamanan Pintu & Jendela</span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-lg font-bold text-slate-200">{latestRating.keamananPintuJendela}%</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getCategory(latestRating.keamananPintuJendela).bgColor} ${getCategory(latestRating.keamananPintuJendela).textClass}`}>
                        {getCategory(latestRating.keamananPintuJendela).label}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Logs Audit Trail (4 cols) */}
          <div className="lg:col-span-4 space-y-4 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-1.5 text-slate-300 font-bold text-sm">
                <FileSpreadsheet className="h-4 w-4 text-slate-400" />
                <span>Riwayat Penilaian</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950 text-slate-400 font-bold border border-slate-800">
                Log Audit
              </span>
            </div>

            <div className="flex-1 max-h-[500px] overflow-y-auto pr-1.5 space-y-3 custom-scrollbar">
              {chronologicalLogs.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  Belum ada log penilaian harian untuk kelas ini.
                </div>
              ) : (
                chronologicalLogs.map((log) => {
                  const logCategory = getCategory(log.averageScore);
                  return (
                    <div key={log.id} className="rounded-xl border border-slate-850 bg-slate-950/60 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                          <Calendar className="h-3.5 w-3.5 text-slate-500" />
                          <span>{log.date}</span>
                        </div>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${logCategory.bgColor} ${logCategory.textClass}`}>
                          {logCategory.label} ({log.averageScore}%)
                        </span>
                      </div>

                      {/* Score break lines */}
                      <div className="grid grid-cols-4 gap-1 text-[9px] text-slate-400 bg-slate-900 p-1.5 rounded-lg text-center">
                        <div>
                          <div className="text-slate-500">Lantai</div>
                          <div className="font-semibold text-slate-200 mt-0.5">{log.kebersihanLantai}%</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Meja</div>
                          <div className="font-semibold text-slate-200 mt-0.5">{log.kerapianMejaKursi}%</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Luar</div>
                          <div className="font-semibold text-slate-200 mt-0.5">{log.kebersihanLuar}%</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Pintu</div>
                          <div className="font-semibold text-slate-200 mt-0.5">{log.keamananPintuJendela}%</div>
                        </div>
                      </div>

                      {/* Log Notes if present */}
                      {log.notes && (
                        <div className="flex gap-1.5 bg-amber-500/5 border border-amber-500/10 rounded-lg p-2 text-[10px] text-amber-200">
                          <MessageSquare className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />
                          <span>{log.notes}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Direct Evaluation Button */}
            {isAdmin && (
              <button
                id={`${id}-evaluate-direct-btn`}
                onClick={() => {
                  onEvaluateDirectly(classroom.id);
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-100 hover:bg-slate-750 active:scale-95 transition-all cursor-pointer mt-auto shrink-0"
              >
                <Sparkles className="h-4.5 w-4.5 text-amber-400" />
                <span>Input Penilaian Tanggal Ini</span>
              </button>
            )}
          </div>

        </div>
        ) : (
          <div className="mt-6">
            <ClassroomLayout 
              classroom={classroom} 
              waliKelasName={waliKelas[classroom.id] || ''} 
              waliKelasNip={waliKelasNip[classroom.id] || ''}
              wakasekName={wakasekName}
              wakasekNip={wakasekNip}
              roomName={roomNames[classroom.id] || ''}
            />
          </div>
        )}
      </div>

      {/* Printable Report Section */}
      {activeTab === 'stats' && (
        <div className="hidden print:block bg-white text-slate-900 p-8 font-sans w-full max-w-4xl mx-auto leading-relaxed">
          {/* Kop Surat (Official Letterhead) */}
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-6">
            <div className="w-16 h-16 bg-slate-100 border border-slate-300 rounded flex items-center justify-center font-bold text-slate-600 text-[10px] uppercase text-center p-1">
              SMKN 6 BKL
            </div>
            <div className="flex-1 text-center px-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">Pemerintah Provinsi Bengkulu</h2>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">Dinas Pendidikan dan Kebudayaan</h3>
              <h1 className="text-base font-black uppercase tracking-wider text-slate-950">SMK NEGERI 6 KOTA BENGKULU</h1>
              <p className="text-[10px] text-slate-600 italic">Jl. Jend. Sudirman No. 6, Kota Bengkulu, Kode Pos 38115</p>
            </div>
            <div className="w-16 h-16 invisible" />
          </div>

          {/* Document Title */}
          <div className="text-center mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-950 underline">
              Laporan Evaluasi Sarana dan Prasarana Kelas
            </h2>
            <p className="text-[11px] text-slate-600 mt-1">
              ID Kelas: {classroom.id} | Tanggal Cetak: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>

          {/* Metadata Details Grid */}
          <div className="grid grid-cols-2 gap-4 border border-slate-300 rounded-lg p-4 mb-6 text-xs bg-slate-50/50">
            <div className="space-y-1.5">
              <div className="flex">
                <span className="w-24 font-bold text-slate-600">Nama Kelas</span>
                <span className="text-slate-950">: {classroom.name}</span>
              </div>
              <div className="flex">
                <span className="w-24 font-bold text-slate-600">Kompetensi</span>
                <span className="text-slate-950">: {classroom.major}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex">
                <span className="w-24 font-bold text-slate-600">Wali Kelas</span>
                <span className="text-slate-950">: {waliKelas[classroom.id] || 'Belum diisi'}</span>
              </div>
              <div className="flex">
                <span className="w-24 font-bold text-slate-600">Tingkat</span>
                <span className="text-slate-950">: Kelas {classroom.grade}</span>
              </div>
            </div>
          </div>

          {/* Executive Summary of Ratings */}
          <div className="mb-6">
            <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider mb-2.5">
              Ringkasan Hasil Evaluasi ({getTimeframeLabel()})
            </h3>
            {avgScore !== null ? (
              <div className="border border-slate-300 rounded-lg p-4 grid grid-cols-5 gap-3 text-center bg-slate-50/50">
                <div className="border-r border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Rata-rata</span>
                  <span className="text-xl font-extrabold text-slate-950 mt-1 block">{avgScore}%</span>
                  <span className="text-[9px] font-bold text-slate-600 uppercase">{getCategory(avgScore).label}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Lantai</span>
                  <span className="text-base font-bold text-slate-950 mt-1.5 block">{avgLantai}%</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Meja/Kursi</span>
                  <span className="text-base font-bold text-slate-950 mt-1.5 block">{avgMejaKursi}%</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Luar Kelas</span>
                  <span className="text-base font-bold text-slate-950 mt-1.5 block">{avgLuar}%</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Pintu/Jendela</span>
                  <span className="text-base font-bold text-slate-950 mt-1.5 block">{avgKeamanan}%</span>
                </div>
              </div>
            ) : (
              <div className="border border-slate-300 rounded-lg p-4 text-center text-xs text-slate-500 italic">
                Belum ada data evaluasi yang terdaftar untuk periode ini.
              </div>
            )}
          </div>

          {/* Chronological Table of Logs */}
          <div className="mb-8">
            <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider mb-2.5">
              Riwayat Penilaian Terperinci ({getTimeframeLabel()})
            </h3>
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-y-2 border-slate-900 bg-slate-100 font-bold text-slate-700">
                  <th className="py-2 px-1 text-center w-10">No</th>
                  <th className="py-2 px-2 w-28">Tanggal</th>
                  <th className="py-2 px-2 text-center">Lantai</th>
                  <th className="py-2 px-2 text-center">Meja & Kursi</th>
                  <th className="py-2 px-2 text-center">Luar Kelas</th>
                  <th className="py-2 px-2 text-center">Pintu & Jendela</th>
                  <th className="py-2 px-2 text-center w-20">Rata-rata</th>
                  <th className="py-2 px-2">Kategori</th>
                  <th className="py-2 px-2">Catatan Khusus</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogsForPrint.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-4 text-center text-slate-500 italic border-b border-slate-200">
                      Tidak ada riwayat data evaluasi pada periode ini.
                    </td>
                  </tr>
                ) : (
                  filteredLogsForPrint.map((log, index) => {
                    const cat = getCategory(log.averageScore);
                    return (
                      <tr key={log.id} className="border-b border-slate-200 hover:bg-slate-50/50">
                        <td className="py-2 px-1 text-center font-semibold text-slate-500">{index + 1}</td>
                        <td className="py-2 px-2 font-medium text-slate-950">{formatDate(log.date)}</td>
                        <td className="py-2 px-2 text-center text-slate-900">{log.kebersihanLantai}%</td>
                        <td className="py-2 px-2 text-center text-slate-900">{log.kerapianMejaKursi}%</td>
                        <td className="py-2 px-2 text-center text-slate-900">{log.kebersihanLuar}%</td>
                        <td className="py-2 px-2 text-center text-slate-900">{log.keamananPintuJendela}%</td>
                        <td className="py-2 px-2 text-center font-bold text-slate-950">{log.averageScore}%</td>
                        <td className="py-2 px-2">
                          <span className="font-bold text-[10px] uppercase text-slate-850">
                            {cat.label}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-slate-600 max-w-[150px] truncate" title={log.notes}>
                          {log.notes || '-'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-12 text-xs mt-12 pt-8">
            <div className="text-center space-y-16">
              <div>
                <p className="text-slate-600 font-medium">Mengetahui,</p>
                <p className="font-bold text-slate-900">Wali Kelas {classroom.name}</p>
              </div>
              <div>
                <div className="border-b border-slate-900 w-48 mx-auto" />
                <p className="font-bold text-slate-950 mt-1.5">{waliKelas[classroom.id] || '( ________________________ )'}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {waliKelasNip[classroom.id] ? `NIP. ${waliKelasNip[classroom.id]}` : 'NIP. ........................................'}
                </p>
              </div>
            </div>

            <div className="text-center space-y-16">
              <div>
                <p className="text-slate-600 font-medium">Bengkulu, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p className="font-bold text-slate-900">Wakil Kepala Sekolah Bidang Sarpras</p>
              </div>
              <div>
                <div className="border-b border-slate-900 w-48 mx-auto" />
                <p className="font-bold text-slate-950 mt-1.5">{wakasekName || 'Sarpras SMKN 6 Bengkulu'}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {wakasekNip ? `NIP. ${wakasekNip}` : 'NIP. ........................................'}
                </p>
              </div>
            </div>
          </div>

          {/* Centered Kepala Sekolah Signature block */}
          <div className="text-center space-y-16 text-xs mt-10">
            <div>
              <p className="text-slate-600 font-medium">Mengetahui,</p>
              <p className="font-bold text-slate-900">Kepala SMK Negeri 6 Kota Bengkulu</p>
            </div>
            <div>
              <div className="border-b border-slate-900 w-48 mx-auto" />
              <p className="font-bold text-slate-950 mt-1.5">{kepsekName || 'Kepala SMKN 6 Bengkulu'}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {kepsekNip ? `NIP. ${kepsekNip}` : 'NIP. ........................................'}
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
