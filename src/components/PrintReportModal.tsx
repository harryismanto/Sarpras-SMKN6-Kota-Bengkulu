import React, { useState, useEffect, useRef } from 'react';
import { Classroom, ClassroomRating, getCategory, CLASS_BG_OPTIONS } from '../types';
import { X, Printer, Copy, FileSpreadsheet, AlertCircle, Info, CheckCircle2 } from 'lucide-react';
import { CustomDatePicker } from './CustomDatePicker';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  classes: Classroom[];
  ratings: ClassroomRating[];
  waliKelas: Record<string, string>;
  waliKelasNip: Record<string, string>;
  wakasekName: string;
  wakasekNip: string;
  kepsekName: string;
  kepsekNip: string;
  classBgColors: Record<string, string>;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
  classes,
  ratings,
  waliKelas,
  waliKelasNip,
  wakasekName,
  wakasekNip,
  kepsekName,
  kepsekNip,
  classBgColors,
}) => {
  if (!isOpen) return null;

  // Active selectors
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [printTimeframe, setPrintTimeframe] = useState<'hari_ini' | 'hari_pilih' | 'hari' | 'minggu' | 'bulan' | '6bulan' | 'tahun' | 'semua'>('bulan');
  const [copied, setCopied] = useState(false);
  const [customDate, setCustomDate] = useState<string>(() => {
    if (ratings.length > 0) {
      const sortedRatings = [...ratings].sort((a, b) => b.date.localeCompare(a.date));
      return sortedRatings[0].date;
    }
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

  const selectedClass = classes.find((c) => c.id === selectedClassId) || classes[0];

  // Filter ratings for selected class, sorted by date ascending
  const classRatings = ratings
    .filter((r) => r.classId === selectedClassId)
    .sort((a, b) => a.date.localeCompare(b.date));

  const chronologicalLogs = [...classRatings].reverse();

  // Anchor date (latest evaluation date or 2026-07-03)
  const getAnchorDate = () => {
    if (classRatings.length > 0) {
      return new Date(classRatings[classRatings.length - 1].date);
    }
    return new Date('2026-07-03');
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch (e) {
      return dateStr;
    }
  };

  // Filter logs based on printTimeframe
  const filteredLogs = chronologicalLogs.filter((log) => {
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
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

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

  const hasFilteredLogs = filteredLogs.length > 0;
  const avgScore = hasFilteredLogs
    ? Math.round(filteredLogs.reduce((acc, curr) => acc + curr.averageScore, 0) / filteredLogs.length)
    : null;
  const avgLantai = hasFilteredLogs
    ? Math.round(filteredLogs.reduce((acc, curr) => acc + curr.kebersihanLantai, 0) / filteredLogs.length)
    : null;
  const avgMejaKursi = hasFilteredLogs
    ? Math.round(filteredLogs.reduce((acc, curr) => acc + curr.kerapianMejaKursi, 0) / filteredLogs.length)
    : null;
  const avgLuar = hasFilteredLogs
    ? Math.round(filteredLogs.reduce((acc, curr) => acc + curr.kebersihanLuar, 0) / filteredLogs.length)
    : null;
  const avgKeamanan = hasFilteredLogs
    ? Math.round(filteredLogs.reduce((acc, curr) => acc + curr.keamananPintuJendela, 0) / filteredLogs.length)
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

  // Copy report to clipboard as structured text
  const handleCopyTextReport = () => {
    if (!selectedClass) return;
    const catLabel = avgScore !== null ? getCategory(avgScore).label : 'Belum dinilai';
    
    let text = `==================================================
LAPORAN EVALUASI SARANA & PRASARANA KELAS
SMK NEGERI 6 KOTA BENGKULU
==================================================
Nama Kelas   : ${selectedClass.name}
Tingkat      : Kelas ${selectedClass.grade}
Kompetensi   : ${selectedClass.major}
Wali Kelas   : ${waliKelas[selectedClass.id] || 'Belum diisi'}${waliKelasNip[selectedClass.id] ? ` (NIP: ${waliKelasNip[selectedClass.id]})` : ''}
Periode      : ${getTimeframeLabel()}
Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}

--------------------------------------------------
RINGKASAN SKOR EVALUASI:
Rata-rata Keseluruhan : ${avgScore !== null ? `${avgScore}% (${catLabel})` : '-'}
- Kebersihan Lantai    : ${avgLantai !== null ? `${avgLantai}%` : '-'}
- Kerapian Meja & Kursi: ${avgMejaKursi !== null ? `${avgMejaKursi}%` : '-'}
- Kebersihan Luar Kelas: ${avgLuar !== null ? `${avgLuar}%` : '-'}
- Keamanan Pintu/Jend  : ${avgKeamanan !== null ? `${avgKeamanan}%` : '-'}

--------------------------------------------------
RIWAYAT DETAIL:
`;

    if (filteredLogs.length === 0) {
      text += `Tidak ada data penilaian untuk periode ini.\n`;
    } else {
      filteredLogs.forEach((log, index) => {
        text += `${index + 1}. Tanggal: ${log.date} | Rerata: ${log.averageScore}% | Lantai: ${log.kebersihanLantai}% | Meja: ${log.kerapianMejaKursi}% | Luar: ${log.kebersihanLuar}% | Pintu: ${log.keamananPintuJendela}%\n`;
        if (log.notes) {
          text += `   Catatan: "${log.notes}"\n`;
        }
      });
    }

    text += `\n--------------------------------------------------
Mengetahui,
Wali Kelas: ${waliKelas[selectedClass.id] || '( ________________________ )'}${waliKelasNip[selectedClass.id] ? ` (NIP: ${waliKelasNip[selectedClass.id]})` : ''}
Wakasek Sarpras: ${wakasekName || 'Sarpras SMKN 6 Bengkulu'}${wakasekNip ? ` (NIP: ${wakasekNip})` : ''}
==================================================`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  // Export filtered logs to CSV
  const handleExportCSV = () => {
    if (!selectedClass) return;
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "No,Tanggal,Lantai (%),Meja & Kursi (%),Luar Kelas (%),Pintu & Jendela (%),Rata-rata (%),Kategori,Catatan\n";
    
    filteredLogs.forEach((log, index) => {
      const cat = getCategory(log.averageScore).label;
      const notesClean = log.notes ? log.notes.replace(/"/g, '""') : '';
      csvContent += `${index + 1},"${log.date}",${log.kebersihanLantai},${log.kerapianMejaKursi},${log.kebersihanLuar},${log.keamananPintuJendela},${log.averageScore},"${cat}","${notesClean}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_Sarpras_${selectedClass.name.replace(/\s+/g, '_')}_${printTimeframe}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trigger browser print dialog
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm print:bg-white print:p-0 print:absolute print:inset-0 print:z-50 print:block print:overflow-visible">
      
      {/* Background click to close */}
      <div className="absolute inset-0 print:hidden" onClick={onClose} />

      {/* Main Interactive Modal Window */}
      <div className="relative w-full max-w-5xl max-h-[95vh] flex flex-col rounded-2xl border border-slate-800 bg-[#0f172a] shadow-2xl overflow-hidden z-10 print:hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 p-5 shrink-0 bg-slate-900/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-600/10 text-indigo-400 border border-indigo-500/20">
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-100 tracking-tight">Menu Cetak Laporan Kelas</h3>
              <p className="text-xs text-slate-400">Pilih kelas, periode evaluasi, dan cetak laporan resmi sekolah</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sidebar Controls & live paper preview area */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 custom-scrollbar">
          
          {/* LEFT: Controls (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Class Selector card */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 space-y-3.5">
              <span className="text-[11px] font-black text-indigo-400 uppercase tracking-widest block">1. Pilih Kelas</span>
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">Nama Kelas:</label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full bg-slate-950 text-slate-100 text-xs font-semibold p-2.5 rounded-lg border border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.major})
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-[11px] text-slate-500 leading-relaxed bg-slate-900/40 px-2.5 py-2 rounded-lg border border-slate-900">
                <span className="font-bold text-slate-400 block">Wali Kelas saat ini:</span>
                <span className="text-slate-300 mt-0.5 block font-semibold">
                  {waliKelas[selectedClass?.id] || 'Belum diisi'}
                </span>
                {waliKelasNip[selectedClass?.id] && (
                  <span className="text-[10px] text-slate-400 mt-0.5 block font-normal">
                    NIP. {waliKelasNip[selectedClass?.id]}
                  </span>
                )}
              </div>
            </div>

            {/* Timeframe Selector card */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 space-y-3.5">
              <span className="text-[11px] font-black text-indigo-400 uppercase tracking-widest block">2. Rentang Waktu Laporan</span>
              <div className="space-y-2">
                {[
                  { id: 'hari_ini', label: 'Hari Ini (Tanggal Terkini)' },
                  { id: 'hari_pilih', label: 'Hari Berdasarkan Tanggal' },
                  { id: 'hari', label: 'Hari Evaluasi Terakhir' },
                  { id: 'minggu', label: 'Mingguan (7 Hari Terakhir)' },
                  { id: 'bulan', label: 'Bulanan (30 Hari Terakhir)' },
                  { id: '6bulan', label: '6 Bulan (1 Semester)' },
                  { id: 'tahun', label: 'Tahunan (1 Tahun Terakhir)' },
                  { id: 'semua', label: 'Semua Riwayat (Tanpa Batasan)' },
                ].map((opt) => (
                  <div key={opt.id} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setPrintTimeframe(opt.id as any)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition flex items-center justify-between border cursor-pointer ${
                        printTimeframe === opt.id
                          ? 'bg-indigo-600/10 text-indigo-400 border-indigo-500/40'
                          : 'bg-transparent text-slate-400 border-slate-900 hover:text-slate-300 hover:border-slate-800'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <div className={`h-1.5 w-1.5 rounded-full ${printTimeframe === opt.id ? 'bg-indigo-400' : 'bg-transparent'}`} />
                    </button>

                    {/* Show elegant date picker if custom date is selected */}
                    {opt.id === 'hari_pilih' && printTimeframe === 'hari_pilih' && (
                      <div className="px-1.5 pb-1 mt-1 space-y-1 animate-fadeIn">
                        <label className="text-[10px] font-bold text-slate-400 block">Pilih Tanggal:</label>
                        <CustomDatePicker
                          value={customDate}
                          onChange={setCustomDate}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Quick action triggers */}
            <div className="space-y-2">
              <button
                onClick={handlePrint}
                className="w-full rounded-xl py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs transition cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/15 border border-indigo-700"
              >
                <Printer className="h-4 w-4" />
                <span>Mulai Cetak Dokumen</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleCopyTextReport}
                  className="rounded-lg py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-slate-100 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                  title="Salin Teks Formal"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin Teks</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleExportCSV}
                  className="rounded-lg py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-slate-100 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                  title="Ekspor CSV untuk Excel"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Unduh CSV</span>
                </button>
              </div>
            </div>

            {/* Browser frame advice */}
            <div className="rounded-xl border border-blue-950/50 bg-blue-950/15 p-3.5 flex gap-2.5">
              <Info className="h-4.5 w-4.5 text-blue-400 shrink-0 mt-0.5" />
              <div className="text-[10px] text-blue-300 leading-relaxed space-y-1">
                <p className="font-extrabold text-blue-200">INFORMASI LINGKUNGAN IFRAME:</p>
                <p>
                  Jika tombol cetak di atas tidak memunculkan dialog cetak, itu karena kebijakan keamanan browser pada iFrame.
                </p>
                <p className="font-bold text-slate-200">
                  Silakan klik tombol "Buka di Tab Baru" di pojok kanan atas aplikasi, lalu buka kembali menu cetak ini untuk mencetak langsung.
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT: Live Paper Preview (8 cols) */}
          <div className="lg:col-span-8 flex flex-col">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2">Live Print Preview Laporan</span>
            <div className="flex-1 bg-white border border-slate-300 rounded-xl shadow-xl p-6 md:p-8 text-slate-900 overflow-y-auto max-h-[60vh] lg:max-h-[70vh] custom-scrollbar font-sans text-xs select-none">
              
              {/* Kop Surat (Official Letterhead) */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
                <div className="w-12 h-12 bg-slate-100 border border-slate-300 rounded flex items-center justify-center font-bold text-slate-600 text-[8px] uppercase text-center p-0.5 shrink-0">
                  SMKN 6 BKL
                </div>
                <div className="flex-1 text-center px-4">
                  <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-800">Pemerintah Provinsi Bengkulu</h2>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-800">Dinas Pendidikan dan Kebudayaan</h3>
                  <h1 className="text-xs font-black uppercase tracking-wider text-slate-950">SMK NEGERI 6 KOTA BENGKULU</h1>
                  <p className="text-[8px] text-slate-600 italic">Jl. Jend. Sudirman No. 6, Kota Bengkulu, Kode Pos 38115</p>
                </div>
                <div className="w-12 h-12 invisible shrink-0" />
              </div>

              {/* Title */}
              <div className="text-center mb-4">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 underline">
                  Laporan Evaluasi Sarana dan Prasarana Kelas
                </h2>
                <p className="text-[10px] text-slate-600 mt-0.5">
                  ID Kelas: {selectedClass?.id} | Tanggal Cetak: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>

              {/* Details table mapping */}
              <div className="grid grid-cols-2 gap-3 border border-slate-250 rounded-lg p-3 mb-4 text-[11px] bg-slate-50/50">
                <div className="space-y-1">
                  <div className="flex">
                    <span className="w-20 font-bold text-slate-500">Nama Kelas</span>
                    <span className="text-slate-900">: {selectedClass?.name}</span>
                  </div>
                  <div className="flex">
                    <span className="w-20 font-bold text-slate-500">Kompetensi</span>
                    <span className="text-slate-900">: {selectedClass?.major}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex">
                    <span className="w-20 font-bold text-slate-500">Wali Kelas</span>
                    <span className="text-slate-900">
                      : {waliKelas[selectedClass?.id] || 'Belum diisi'}
                      {waliKelasNip[selectedClass?.id] ? ` (NIP. ${waliKelasNip[selectedClass?.id]})` : ''}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-20 font-bold text-slate-500">Tingkat</span>
                    <span className="text-slate-900">: Kelas {selectedClass?.grade}</span>
                  </div>
                </div>
              </div>

              {/* Overview Metrics */}
              <div className="mb-4">
                <h3 className="text-[10px] font-bold uppercase text-slate-700 tracking-wider mb-2">
                  Ringkasan Skor Evaluasi ({getTimeframeLabel()})
                </h3>
                {avgScore !== null ? (
                  <div className="border border-slate-200 rounded-lg p-3 grid grid-cols-5 gap-2 text-center bg-slate-50/30">
                    <div className="border-r border-slate-200 pr-1">
                      <span className="text-[8px] font-extrabold text-slate-500 uppercase block">RATA-RATA</span>
                      <span className="text-base font-black text-slate-950 mt-0.5 block">{avgScore}%</span>
                      <span className="text-[8px] font-bold text-slate-600 uppercase block truncate">{getCategory(avgScore).label}</span>
                    </div>
                    <div>
                      <span className="text-[8px] font-bold text-slate-500 uppercase block">Lantai</span>
                      <span className="text-xs font-bold text-slate-950 mt-1 block">{avgLantai}%</span>
                    </div>
                    <div>
                      <span className="text-[8px] font-bold text-slate-500 uppercase block">Meja/Kursi</span>
                      <span className="text-xs font-bold text-slate-950 mt-1 block">{avgMejaKursi}%</span>
                    </div>
                    <div>
                      <span className="text-[8px] font-bold text-slate-500 uppercase block">Luar Kelas</span>
                      <span className="text-xs font-bold text-slate-950 mt-1 block">{avgLuar}%</span>
                    </div>
                    <div>
                      <span className="text-[8px] font-bold text-slate-500 uppercase block">Pintu/Jend</span>
                      <span className="text-xs font-bold text-slate-950 mt-1 block">{avgKeamanan}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="border border-slate-250 rounded-lg p-3 text-center text-slate-500 italic">
                    Belum ada data evaluasi yang terdaftar untuk periode ini.
                  </div>
                )}
              </div>

              {/* History table */}
              <div className="mb-5">
                <h3 className="text-[10px] font-bold uppercase text-slate-700 tracking-wider mb-2">
                  Riwayat Penilaian Terperinci ({filteredLogs.length} Entri)
                </h3>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-[10px]">
                    <thead>
                      <tr className="border-b border-slate-300 bg-slate-50 font-bold text-slate-600">
                        <th className="py-1.5 px-1.5 text-center w-8">No</th>
                        <th className="py-1.5 px-1.5 w-24">Tanggal</th>
                        <th className="py-1.5 px-1.5 text-center">Lantai</th>
                        <th className="py-1.5 px-1.5 text-center">Meja/Kursi</th>
                        <th className="py-1.5 px-1.5 text-center">Luar</th>
                        <th className="py-1.5 px-1.5 text-center">Pintu/Jend</th>
                        <th className="py-1.5 px-1.5 text-center font-bold">Rata2</th>
                        <th className="py-1.5 px-1.5">Kategori</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-3 text-center text-slate-500 italic">
                            Tidak ada riwayat data penilaian.
                          </td>
                        </tr>
                      ) : (
                        filteredLogs.map((log, index) => (
                          <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                            <td className="py-1 px-1.5 text-center font-bold text-slate-400">{index + 1}</td>
                            <td className="py-1 px-1.5 font-medium text-slate-900">{log.date}</td>
                            <td className="py-1 px-1.5 text-center text-slate-800">{log.kebersihanLantai}%</td>
                            <td className="py-1 px-1.5 text-center text-slate-800">{log.kerapianMejaKursi}%</td>
                            <td className="py-1 px-1.5 text-center text-slate-800">{log.kebersihanLuar}%</td>
                            <td className="py-1 px-1.5 text-center text-slate-800">{log.keamananPintuJendela}%</td>
                            <td className="py-1 px-1.5 text-center font-bold text-slate-950">{log.averageScore}%</td>
                            <td className="py-1 px-1.5 font-bold text-[9px] uppercase text-slate-700">
                              {getCategory(log.averageScore).label}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-6 text-[10px] mt-6 pt-4 border-t border-slate-150">
                <div className="text-center space-y-10">
                  <div>
                    <p className="text-slate-500">Mengetahui,</p>
                    <p className="font-bold text-slate-800">Wali Kelas {selectedClass?.name}</p>
                  </div>
                  <div>
                    <div className="border-b border-slate-400 w-36 mx-auto" />
                    <p className="font-bold text-slate-900 mt-1">{waliKelas[selectedClass?.id] || '( ________________________ )'}</p>
                    <p className="text-[8px] text-slate-500">
                      {waliKelasNip[selectedClass?.id] ? `NIP. ${waliKelasNip[selectedClass?.id]}` : 'NIP. ........................................'}
                    </p>
                  </div>
                </div>

                <div className="text-center space-y-10">
                  <div>
                    <p className="text-slate-500">Bengkulu, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="font-bold text-slate-800">Wakil Kepala Sekolah Bidang Sarpras</p>
                  </div>
                  <div>
                    <div className="border-b border-slate-400 w-36 mx-auto" />
                    <p className="font-bold text-slate-900 mt-1">{wakasekName || 'Sarpras SMKN 6 Bengkulu'}</p>
                    <p className="text-[8px] text-slate-500">
                      {wakasekNip ? `NIP. ${wakasekNip}` : 'NIP. ........................................'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Centered Kepala Sekolah Signature Block */}
              <div className="text-center space-y-10 text-[10px] mt-4">
                <div>
                  <p className="text-slate-500">Mengetahui,</p>
                  <p className="font-bold text-slate-800">Kepala SMK Negeri 6 Kota Bengkulu</p>
                </div>
                <div>
                  <div className="border-b border-slate-400 w-36 mx-auto" />
                  <p className="font-bold text-slate-900 mt-1">{kepsekName || 'Kepala SMKN 6 Bengkulu'}</p>
                  <p className="text-[8px] text-slate-500">
                    {kepsekNip ? `NIP. ${kepsekNip}` : 'NIP. ........................................'}
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Actual Background Print DOM for print layouts */}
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
            ID Kelas: {selectedClass?.id} | Tanggal Cetak: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Metadata Details Grid */}
        <div className="grid grid-cols-2 gap-4 border border-slate-300 rounded-lg p-4 mb-6 text-xs bg-slate-50/50">
          <div className="space-y-1.5">
            <div className="flex">
              <span className="w-24 font-bold text-slate-600">Nama Kelas</span>
              <span className="text-slate-950">: {selectedClass?.name}</span>
            </div>
            <div className="flex">
              <span className="w-24 font-bold text-slate-600">Kompetensi</span>
              <span className="text-slate-950">: {selectedClass?.major}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex">
              <span className="w-24 font-bold text-slate-600">Wali Kelas</span>
              <span className="text-slate-950">
                : {waliKelas[selectedClass?.id] || 'Belum diisi'}
                {waliKelasNip[selectedClass?.id] ? ` (NIP. ${waliKelasNip[selectedClass?.id]})` : ''}
              </span>
            </div>
            <div className="flex">
              <span className="w-24 font-bold text-slate-600">Tingkat</span>
              <span className="text-slate-950">: Kelas {selectedClass?.grade}</span>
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
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-4 text-center text-slate-500 italic border-b border-slate-200">
                    Tidak ada riwayat data evaluasi pada periode ini.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, index) => {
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
              <p className="font-bold text-slate-900">Wali Kelas {selectedClass?.name}</p>
            </div>
            <div>
              <div className="border-b border-slate-900 w-48 mx-auto" />
              <p className="font-bold text-slate-950 mt-1.5">{waliKelas[selectedClass?.id] || '( ________________________ )'}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {waliKelasNip[selectedClass?.id] ? `NIP. ${waliKelasNip[selectedClass?.id]}` : 'NIP. ........................................'}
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

        {/* Centered Kepala Sekolah Signature Block */}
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

    </div>
  );
};
