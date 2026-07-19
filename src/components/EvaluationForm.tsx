import React, { useState, useEffect } from 'react';
import { Classroom, ClassroomRating, getCategory, RATING_CATEGORIES } from '../types';
import { Calendar, Save, Trash2, Sliders, CheckSquare, Sparkles, RefreshCcw } from 'lucide-react';
import { CustomDatePicker } from './CustomDatePicker';

interface EvaluationFormProps {
  id: string;
  classes: Classroom[];
  selectedDate: string; // YYYY-MM-DD
  existingRatings: ClassroomRating[];
  onSaveRating: (rating: Omit<ClassroomRating, 'id' | 'averageScore'>) => void;
  onDeleteRating?: (classId: string, date: string) => void;
  selectedClassId?: string; // Optional preset class to evaluate
}

export const EvaluationForm: React.FC<EvaluationFormProps> = ({
  id,
  classes,
  selectedDate,
  existingRatings,
  onSaveRating,
  onDeleteRating,
  selectedClassId: initialSelectedClassId,
}) => {
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [date, setDate] = useState(selectedDate);
  const [lantai, setLantai] = useState(80);
  const [mejaKursi, setMejaKursi] = useState(80);
  const [luarKelas, setLuarKelas] = useState(80);
  const [pintuJendela, setPintuJendela] = useState(85);
  const [notes, setNotes] = useState('');

  // Sync date when parent selection changes
  useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  // Sync class ID when initialized or selectedClassId changes
  useEffect(() => {
    if (initialSelectedClassId) {
      setClassId(initialSelectedClassId);
    }
  }, [initialSelectedClassId]);

  // Check if evaluation already exists for the selected class and date
  const existingRating = existingRatings.find(
    (r) => r.classId === classId && r.date === date
  );

  // Load existing rating if it exists, otherwise set defaults
  useEffect(() => {
    if (existingRating) {
      setLantai(existingRating.kebersihanLantai);
      setMejaKursi(existingRating.kerapianMejaKursi);
      setLuarKelas(existingRating.kebersihanLuar);
      setPintuJendela(existingRating.keamananPintuJendela);
      setNotes(existingRating.notes || '');
    } else {
      // Default baseline values
      setLantai(80);
      setMejaKursi(80);
      setLuarKelas(80);
      setPintuJendela(80);
      setNotes('');
    }
  }, [classId, date, existingRating]);

  const handlePreset = (score: number) => {
    setLantai(score);
    setMejaKursi(score);
    setLuarKelas(score);
    setPintuJendela(score);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveRating({
      classId,
      date,
      kebersihanLantai: lantai,
      kerapianMejaKursi: mejaKursi,
      kebersihanLuar: luarKelas,
      keamananPintuJendela: pintuJendela,
      notes: notes.trim() || undefined,
    });
  };

  const calculatedAverage = Math.round((lantai + mejaKursi + luarKelas + pintuJendela) / 4);
  const overallCategory = getCategory(calculatedAverage);

  return (
    <div id={id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-slate-800 p-2 border border-slate-700/50">
            <Sliders className="h-5 w-5 text-slate-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              {existingRating ? 'Edit Penilaian Kelas' : 'Input Penilaian Baru'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {existingRating ? 'Mengubah data penilaian terdaftar' : 'Buat evaluasi kebersihan harian'}
            </p>
          </div>
        </div>
        {existingRating && onDeleteRating && (
          <button
            id={`${id}-delete-btn`}
            type="button"
            onClick={() => {
              if (confirm('Apakah Anda yakin ingin menghapus penilaian ini?')) {
                onDeleteRating(classId, date);
              }
            }}
            className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Selection Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400 block">Pilih Kelas</label>
            <select
              id={`${id}-class-select`}
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-slate-500"
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400 block">Tanggal Penilaian</label>
            <CustomDatePicker
              value={date}
              onChange={setDate}
              className="w-full"
            />
          </div>
        </div>

        {/* Quick Presets */}
        <div className="rounded-lg bg-slate-950/60 p-3 border border-slate-850 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-500" />
            Isi Cepat Preset:
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              id={`${id}-preset-sangat-baik`}
              type="button"
              onClick={() => handlePreset(90)}
              className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold border border-emerald-500/20 transition cursor-pointer"
            >
              Sangat Baik (90%)
            </button>
            <button
              id={`${id}-preset-baik`}
              type="button"
              onClick={() => handlePreset(78)}
              className="px-2.5 py-1 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold border border-blue-500/20 transition cursor-pointer"
            >
              Baik (78%)
            </button>
            <button
              id={`${id}-preset-cukup`}
              type="button"
              onClick={() => handlePreset(65)}
              className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-xs font-semibold border border-amber-500/20 transition cursor-pointer"
            >
              Cukup (65%)
            </button>
            <button
              id={`${id}-preset-reset`}
              type="button"
              onClick={() => handlePreset(50)}
              className="px-2 py-1 rounded bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 text-xs font-semibold border border-slate-750 transition cursor-pointer"
            >
              <RefreshCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Evaluation Sliders */}
        <div className="space-y-4 pt-2">
          {/* Kebersihan Lantai */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">1. Kebersihan Lantai</span>
              <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${getCategory(lantai).bgColor} ${getCategory(lantai).textClass}`}>
                {lantai}% ({getCategory(lantai).label})
              </span>
            </div>
            <input
              id={`${id}-slider-lantai`}
              type="range"
              min="10"
              max="100"
              value={lantai}
              onChange={(e) => setLantai(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-slate-400 focus:outline-none"
            />
          </div>

          {/* Kerapian Meja dan Kursi */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">2. Kerapian Meja & Kursi</span>
              <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${getCategory(mejaKursi).bgColor} ${getCategory(mejaKursi).textClass}`}>
                {mejaKursi}% ({getCategory(mejaKursi).label})
              </span>
            </div>
            <input
              id={`${id}-slider-mejakursi`}
              type="range"
              min="10"
              max="100"
              value={mejaKursi}
              onChange={(e) => setMejaKursi(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-slate-400 focus:outline-none"
            />
          </div>

          {/* Kebersihan Luar Kelas */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">3. Kebersihan Luar Kelas</span>
              <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${getCategory(luarKelas).bgColor} ${getCategory(luarKelas).textClass}`}>
                {luarKelas}% ({getCategory(luarKelas).label})
              </span>
            </div>
            <input
              id={`${id}-slider-luarkelas`}
              type="range"
              min="10"
              max="100"
              value={luarKelas}
              onChange={(e) => setLuarKelas(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-slate-400 focus:outline-none"
            />
          </div>

          {/* Keamanan Pintu & Jendela */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">4. Keamanan Pintu & Jendela</span>
              <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${getCategory(pintuJendela).bgColor} ${getCategory(pintuJendela).textClass}`}>
                {pintuJendela}% ({getCategory(pintuJendela).label})
              </span>
            </div>
            <input
              id={`${id}-slider-pintujendela`}
              type="range"
              min="10"
              max="100"
              value={pintuJendela}
              onChange={(e) => setPintuJendela(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-slate-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 block">Catatan Tambahan (Opsional)</label>
          <textarea
            id={`${id}-notes-area`}
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Tuliskan temuan penting, contoh: Tong sampah kosong, jendela terkunci rapat."
            className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-500 focus:border-slate-500 transition resize-none"
          />
        </div>

        {/* Real-time calculated overall status preview */}
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Prediksi Nilai Akhir
            </span>
            <span className="text-xs text-slate-400">Rata-rata tertimbang</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-black text-slate-100">{calculatedAverage}%</span>
            <span className={`text-xs font-extrabold px-3 py-1 rounded-full border ${overallCategory.bgColor} ${overallCategory.textClass}`}>
              {overallCategory.label}
            </span>
          </div>
        </div>

        {/* Submit */}
        <button
          id={`${id}-submit-btn`}
          type="submit"
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm text-slate-900 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>{existingRating ? 'Simpan Perubahan' : 'Kirim Penilaian'}</span>
        </button>
      </form>
    </div>
  );
};
