import React, { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { RatingCategory, RATING_CATEGORIES } from '../types';
import { Award, CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react';

interface PieChartReportProps {
  id: string;
  categoryCounts: Record<string, number>;
  classesByCategory: Record<string, string[]>;
  totalRated: number;
  selectedCategoryFilter: string | null;
  onSelectCategoryFilter: (category: string | null) => void;
}

export const PieChartReport: React.FC<PieChartReportProps> = ({
  id,
  categoryCounts,
  classesByCategory,
  totalRated,
  selectedCategoryFilter,
  onSelectCategoryFilter,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Prepare data for recharts
  const chartData = RATING_CATEGORIES.map((cat) => {
    return {
      name: cat.label,
      value: categoryCounts[cat.label] || 0,
      color: cat.color,
    };
  }).filter((item) => item.value > 0);

  const isEmpty = chartData.length === 0;

  // Custom tooltips
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = totalRated > 0 ? Math.round((data.value / totalRated) * 100) : 0;
      return (
        <div className="rounded-lg border border-slate-700 bg-slate-900 p-3 shadow-xl">
          <p className="text-sm font-semibold text-slate-100">{data.name}</p>
          <p className="mt-1 text-xs text-slate-400">
            Jumlah: <span className="font-bold text-slate-200">{data.value} Kelas</span> ({percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  const getIconForCategory = (label: string) => {
    switch (label) {
      case 'Sangat Baik': return <Award className="h-4 w-4 text-emerald-400" />;
      case 'Baik': return <CheckCircle className="h-4 w-4 text-blue-400" />;
      case 'Cukup': return <AlertTriangle className="h-4 w-4 text-amber-400" />;
      case 'Kurang': return <XCircle className="h-4 w-4 text-rose-400" />;
      default: return null;
    }
  };

  return (
    <div id={id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-100">Analisis Kondisi Kelas</h3>
          <p className="text-xs text-slate-400 mt-1">
            Persentase kategori kelas berdasarkan nilai rata-rata indikator
          </p>
        </div>
        {selectedCategoryFilter && (
          <button
            id={`${id}-reset-filter`}
            onClick={() => onSelectCategoryFilter(null)}
            className="mt-2 sm:mt-0 text-xs px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition"
          >
            Tampilkan Semua
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        {/* Left Side: Pie Chart */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative min-h-[240px]">
          {isEmpty ? (
            <div className="text-center p-6">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-500 mb-3">
                <Info className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-slate-400">Belum Ada Data Penilaian</p>
              <p className="text-xs text-slate-500 mt-1">Silakan masukkan penilaian terlebih dahulu</p>
            </div>
          ) : (
            <>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                      onMouseEnter={(_, index) => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {chartData.map((entry, index) => {
                        const isFiltered = selectedCategoryFilter === entry.name;
                        const isDimmed = selectedCategoryFilter !== null && !isFiltered;
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.color}
                            opacity={isDimmed ? 0.3 : activeIndex === index || isFiltered ? 1 : 0.85}
                            onClick={() => {
                              onSelectCategoryFilter(
                                selectedCategoryFilter === entry.name ? null : entry.name
                              );
                            }}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Central Text inside Pie Chart */}
              <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-extrabold text-slate-100">{totalRated}</span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Kelas Dinilai
                </span>
              </div>
            </>
          )}
        </div>

        {/* Right Side: Interactive Legend & Class Details */}
        <div className="md:col-span-7 space-y-3">
          <p className="text-xs font-semibold text-slate-400 tracking-wider uppercase mb-2">
            Pilih Kategori untuk Memfilter Kelas:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {RATING_CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.label] || 0;
              const percentage = totalRated > 0 ? Math.round((count / totalRated) * 100) : 0;
              const isSelected = selectedCategoryFilter === cat.label;
              const isAnySelected = selectedCategoryFilter !== null;
              
              const classesList = classesByCategory[cat.label] || [];

              return (
                <div
                  key={cat.label}
                  id={`cat-card-${cat.label.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => {
                    if (count > 0) {
                      onSelectCategoryFilter(isSelected ? null : cat.label);
                    }
                  }}
                  className={`group relative rounded-xl border p-3 transition-all duration-300 ${
                    count === 0 ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isSelected
                      ? 'bg-slate-800 border-slate-500 ring-1 ring-slate-500 shadow-md'
                      : isAnySelected
                      ? 'bg-slate-900/20 border-slate-800/50 opacity-60 hover:opacity-80'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-sm font-semibold text-slate-200 group-hover:text-white transition">
                        {cat.label}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">
                      {cat.min}-{cat.max}%
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-lg font-bold text-slate-100">{count} Kelas</span>
                    <span className={`text-xs font-medium ${cat.textClass}`}>{percentage}%</span>
                  </div>

                  {/* Tiny nested class list preview */}
                  {classesList.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-800/60 text-[11px] text-slate-400">
                      <div className="font-medium text-slate-500 mb-1">Daftar kelas:</div>
                      <div className="flex flex-wrap gap-1 max-h-[44px] overflow-y-auto custom-scrollbar">
                        {classesList.map((name) => (
                          <span
                            key={name}
                            className="inline-block px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700/50 text-slate-300 scale-95 origin-left"
                          >
                            {name.split(' ').slice(0, 2).join(' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
