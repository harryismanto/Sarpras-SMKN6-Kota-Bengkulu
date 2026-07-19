import React, { useState } from 'react';
import { Classroom, ClassroomRating, getCategory, CLASS_BG_OPTIONS } from '../types';
import { Search, SlidersHorizontal, BookOpen, Layers, CheckCircle2, ChevronRight, HelpCircle, User } from 'lucide-react';

interface ClassGridProps {
  id: string;
  classes: Classroom[];
  ratingsMap: Record<string, ClassroomRating | null>;
  onSelectClass: (cls: Classroom) => void;
  selectedCategoryFilter: string | null;
  classBgColors: Record<string, string>;
  waliKelas: Record<string, string>;
}

export const ClassGrid: React.FC<ClassGridProps> = ({
  id,
  classes,
  ratingsMap,
  onSelectClass,
  selectedCategoryFilter,
  classBgColors,
  waliKelas,
}) => {
  const [search, setSearch] = useState('');
  const [selectedMajor, setSelectedMajor] = useState<string>('Semua');
  const [selectedGrade, setSelectedGrade] = useState<string>('Semua');

  const majors = ['Semua', 'Otomotif', 'Jaringan & Komputer', 'Agriteknologi'];
  const grades = ['Semua', 'X', 'XI', 'XII'];

  // Filter classrooms
  const filteredClasses = classes.filter((cls) => {
    const rating = ratingsMap[cls.id];
    const score = rating?.averageScore;
    const category = score !== undefined ? getCategory(score).label : null;

    const teacherName = waliKelas[cls.id] || '';
    const matchesSearch = cls.name.toLowerCase().includes(search.toLowerCase()) ||
                          teacherName.toLowerCase().includes(search.toLowerCase());
    const matchesMajor = selectedMajor === 'Semua' || cls.major === selectedMajor;
    const matchesGrade = selectedGrade === 'Semua' || cls.grade === selectedGrade;
    const matchesCategoryFilter = !selectedCategoryFilter || category === selectedCategoryFilter;

    return matchesSearch && matchesMajor && matchesGrade && matchesCategoryFilter;
  });

  return (
    <div id={id} className="space-y-6">
      {/* Filtering and Search Controls */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 backdrop-blur-sm space-y-4">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              id={`${id}-search-input`}
              type="text"
              placeholder="Cari kelas (contoh: TKJ, Otomotif, X...)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 focus:border-slate-500 text-sm transition"
            />
          </div>

          {/* Filters summary / label */}
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filter Kelas:</span>
            {selectedCategoryFilter && (
              <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 normal-case">
                Kategori: {selectedCategoryFilter}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center border-t border-slate-800/60 pt-4">
          {/* Major/Jurusan Filters */}
          <div className="space-y-1.5 flex-1 min-w-[200px]">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Program Keahlian (Jurusan)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {majors.map((major) => (
                <button
                  key={major}
                  id={`filter-major-${major.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                  onClick={() => setSelectedMajor(major)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    selectedMajor === major
                      ? 'bg-slate-200 text-slate-900 border-slate-200 shadow-md shadow-slate-950/20'
                      : 'bg-slate-950 text-slate-400 border-slate-800/80 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {major}
                </button>
              ))}
            </div>
          </div>

          {/* Grade/Tingkatan Filters */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Tingkat Kelas
            </label>
            <div className="flex flex-wrap gap-1.5">
              {grades.map((grade) => (
                <button
                  key={grade}
                  id={`filter-grade-${grade.toLowerCase()}`}
                  onClick={() => setSelectedGrade(grade)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    selectedGrade === grade
                      ? 'bg-slate-200 text-slate-900 border-slate-200'
                      : 'bg-slate-950 text-slate-400 border-slate-800/80 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {grade === 'Semua' ? 'Semua Tingkat' : `Kelas ${grade}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grid List */}
      {filteredClasses.length === 0 ? (
        <div className="text-center py-12 rounded-xl border border-slate-800 bg-slate-900/20 backdrop-blur-sm">
          <HelpCircle className="mx-auto h-12 w-12 text-slate-600 mb-3" />
          <h4 className="text-base font-semibold text-slate-300">Kelas Tidak Ditemukan</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Tidak ada kelas yang cocok dengan filter pencarian atau kategori terpilih. Silakan ubah filter Anda.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {['Otomotif', 'Jaringan & Komputer', 'Agriteknologi']
            .filter((m) => filteredClasses.some((cls) => cls.major === m))
            .map((majorName) => {
              const majorClasses = filteredClasses.filter((cls) => cls.major === majorName);
              return (
                <div key={majorName} className="space-y-3">
                  <div className="flex items-center gap-2 border-l-2 border-blue-500 pl-3 py-1 bg-slate-900/15 rounded-r-lg">
                    <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest">
                      {majorName === 'Otomotif' ? 'Teknik Otomotif' : majorName}
                    </h4>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-500 font-bold border border-slate-800">
                      {majorClasses.length} Kelas
                    </span>
                  </div>

                  <div className="flex flex-nowrap overflow-x-auto gap-4 pb-4 scrollbar-thin scrollbar-thumb-slate-800/80 scrollbar-track-transparent md:grid md:grid-cols-5 md:overflow-x-visible md:pb-0">
                    {majorClasses.map((cls) => {
                      const rating = ratingsMap[cls.id];
                      const hasRating = rating !== null && rating !== undefined;
                      const category = hasRating ? getCategory(rating.averageScore) : null;
                      const bgId = classBgColors[cls.id] || 'slate';
                      const bgOption = CLASS_BG_OPTIONS.find((opt) => opt.id === bgId) || CLASS_BG_OPTIONS[0];

                      return (
                        <div
                          key={cls.id}
                          id={`class-card-${cls.id}`}
                          onClick={() => onSelectClass(cls)}
                          className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-5 transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-950/40 shrink-0 w-[290px] md:w-auto md:shrink ${bgOption.cardClass}`}
                        >
                          {/* Visual Accent Line */}
                          <div
                            className="absolute top-0 left-0 right-0 h-1 transition-all duration-300"
                            style={{
                              backgroundColor: category ? category.color : '#475569',
                              opacity: hasRating ? 0.8 : 0.2,
                            }}
                          />

                          {/* Card Header */}
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="inline-block px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                                  {cls.major}
                                </span>
                                <h4 className="text-base font-bold text-slate-200 group-hover:text-white transition">
                                  {cls.name}
                                </h4>
                                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 group-hover:text-slate-300 transition">
                                  <User className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                                  <span className="truncate max-w-[160px]" title={waliKelas[cls.id] || 'Belum ada wali kelas'}>
                                    {waliKelas[cls.id] || 'Belum diisi'}
                                  </span>
                                </div>
                              </div>
                              {hasRating ? (
                                <div className="flex flex-col items-end shrink-0">
                                  <span className="text-xl font-black text-slate-100 tracking-tight">
                                    {rating.averageScore}%
                                  </span>
                                  <span className={`text-[10px] font-bold uppercase tracking-wider ${category?.textClass}`}>
                                    {category?.label}
                                  </span>
                                </div>
                              ) : (
                                <span className="inline-block px-2 py-1 rounded bg-slate-800 border border-slate-750 text-[10px] font-bold text-slate-400 shrink-0 uppercase tracking-wider">
                                  Belum Dinilai
                                </span>
                              )}
                            </div>

                            {/* Indicator Details */}
                            <div className="mt-5 space-y-2.5">
                              {/* Lantai */}
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px] font-medium text-slate-400">
                                  <span>Kebersihan Lantai</span>
                                  <span className="font-semibold text-slate-200">
                                    {hasRating ? `${rating.kebersihanLantai}%` : '-'}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: hasRating ? `${rating.kebersihanLantai}%` : '0%',
                                      backgroundColor: hasRating ? getCategory(rating.kebersihanLantai).color : '#334155',
                                    }}
                                  />
                                </div>
                              </div>

                              {/* Meja Kursi */}
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px] font-medium text-slate-400">
                                  <span>Kerapian Meja & Kursi</span>
                                  <span className="font-semibold text-slate-200">
                                    {hasRating ? `${rating.kerapianMejaKursi}%` : '-'}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: hasRating ? `${rating.kerapianMejaKursi}%` : '0%',
                                      backgroundColor: hasRating ? getCategory(rating.kerapianMejaKursi).color : '#334155',
                                    }}
                                  />
                                </div>
                              </div>

                              {/* Luar Kelas */}
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px] font-medium text-slate-400">
                                  <span>Kebersihan Luar Kelas</span>
                                  <span className="font-semibold text-slate-200">
                                    {hasRating ? `${rating.kebersihanLuar}%` : '-'}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: hasRating ? `${rating.kebersihanLuar}%` : '0%',
                                      backgroundColor: hasRating ? getCategory(rating.kebersihanLuar).color : '#334155',
                                    }}
                                  />
                                </div>
                              </div>

                              {/* Keamanan Pintu Jendela */}
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px] font-medium text-slate-400">
                                  <span>Keamanan Pintu & Jendela</span>
                                  <span className="font-semibold text-slate-200">
                                    {hasRating ? `${rating.keamananPintuJendela}%` : '-'}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: hasRating ? `${rating.keamananPintuJendela}%` : '0%',
                                      backgroundColor: hasRating ? getCategory(rating.keamananPintuJendela).color : '#334155',
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Footer Link */}
                          <div className="mt-4 pt-3 border-t border-slate-800/50 flex items-center justify-between text-[11px] text-slate-500 group-hover:text-slate-300 transition">
                            <span>{rating?.notes ? 'Ada Catatan Khusus' : 'Ketuk untuk detail & riwayat'}</span>
                            <ChevronRight className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};
