import { Classroom, ClassroomRating } from './types';

export const CLASSES: Classroom[] = [
  { id: 'c1', name: 'X Teknik Otomotif', major: 'Otomotif', grade: 'X' },
  { id: 'c2', name: 'XI Teknik Kendaraan Ringan', major: 'Otomotif', grade: 'XI' },
  { id: 'c3', name: 'XII Teknik Kendaraan Ringan', major: 'Otomotif', grade: 'XII' },
  { id: 'c4', name: 'XI Teknik Sepeda Motor', major: 'Otomotif', grade: 'XI' },
  { id: 'c5', name: 'XII Teknik Sepeda Motor', major: 'Otomotif', grade: 'XII' },
  { id: 'c6', name: 'X Teknik Jaringan dan Telekomunikasi 1', major: 'Jaringan & Komputer', grade: 'X' },
  { id: 'c7', name: 'X Teknik Jaringan dan Telekomunikasi 2', major: 'Jaringan & Komputer', grade: 'X' },
  { id: 'c8', name: 'XI Teknik Komputer dan Jaringan 1', major: 'Jaringan & Komputer', grade: 'XI' },
  { id: 'c9', name: 'XI Teknik Komputer dan Jaringan 2', major: 'Jaringan & Komputer', grade: 'XI' },
  { id: 'c10', name: 'XII Teknik Komputer dan Jaringan', major: 'Jaringan & Komputer', grade: 'XII' },
  { id: 'c11', name: 'X Agriteknologi Pengolahan Hasil Pertanian 1', major: 'Agriteknologi', grade: 'X' },
  { id: 'c12', name: 'X Agriteknologi Pengolahan Hasil Pertanian 2', major: 'Agriteknologi', grade: 'X' },
  { id: 'c13', name: 'XI Agriteknologi Pengolahan Hasil Pertanian 1', major: 'Agriteknologi', grade: 'XI' },
  { id: 'c14', name: 'XI Agriteknologi Pengolahan Hasil Pertanian 2', major: 'Agriteknologi', grade: 'XI' },
  { id: 'c15', name: 'XII Agriteknologi Pengolahan Hasil Pertanian', major: 'Agriteknologi', grade: 'XII' },
];

/**
 * Generates mock data for classroom evaluations over the past 12 months.
 * This guarantees charts look amazing and demonstrate daily, weekly, monthly, 6-month, and 1-year filters.
 */
export function generateMockRatings(): ClassroomRating[] {
  const ratings: ClassroomRating[] = [];
  const today = new Date();
  
  // Base ratings for each class (to keep some classes consistently cleaner than others for realism)
  const classPerformances: Record<string, { base: number; variability: number }> = {
    c1: { base: 78, variability: 15 },  // Baik - fluctuating
    c2: { base: 85, variability: 10 },  // Sangat Baik / Baik
    c3: { base: 92, variability: 6 },   // Consistent Sangat Baik
    c4: { base: 68, variability: 20 },  // Cukup / Kurang
    c5: { base: 74, variability: 12 },  // Baik / Cukup
    c6: { base: 88, variability: 8 },   // Consistent Sangat Baik
    c7: { base: 82, variability: 12 },  // Baik
    c8: { base: 62, variability: 18 },  // Cukup
    c9: { base: 89, variability: 7 },   // Sangat Baik
    c10: { base: 95, variability: 4 },  // Flawless
    c11: { base: 72, variability: 14 }, // Baik / Cukup
    c12: { base: 54, variability: 22 }, // Kurang / Cukup
    c13: { base: 79, variability: 11 }, // Baik
    c14: { base: 86, variability: 9 },  // Sangat Baik / Baik
    c15: { base: 90, variability: 5 },  // Sangat Baik
  };

  // We will generate evaluations for specific key dates in the past:
  // 1. Daily for the last 14 days
  // 2. Weekly (one day per week) for the last 12 weeks
  // 3. Monthly (one day per month) for the last 12 months
  // This allows beautiful aggregations for all timeframes without generating 15 * 365 = 5475 records,
  // which is too large. Instead we generate around ~30 distinct dates * 15 classes = ~450 records.
  
  const datesToGenerateSet = new Set<string>();

  // Helper to format date as YYYY-MM-DD in local time
  const formatDateString = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Add today and last 14 days
  for (let i = 0; i < 15; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    datesToGenerateSet.add(formatDateString(d));
  }

  // Add one date per week for the last 12 weeks
  for (let i = 2; i <= 12; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - (i * 7));
    datesToGenerateSet.add(formatDateString(d));
  }

  // Add one date per month for the last 12 months
  for (let i = 1; i <= 12; i++) {
    const d = new Date(today);
    d.setMonth(today.getMonth() - i);
    datesToGenerateSet.add(formatDateString(d));
  }

  const sortedDates = Array.from(datesToGenerateSet).sort();

  let idCounter = 1;

  sortedDates.forEach((dateStr) => {
    const currentDate = new Date(dateStr);
    
    CLASSES.forEach((cls) => {
      const perf = classPerformances[cls.id] || { base: 75, variability: 10 };
      
      // Introduce minor seasonal variability (e.g., lower scores in December/June school breaks, higher during inspection months)
      const monthFactor = Math.sin(currentDate.getMonth()) * 4;
      // Day of week factor (Fridays might be slightly untidier, Mondays clean)
      const dayFactor = currentDate.getDay() === 1 ? 3 : (currentDate.getDay() === 5 ? -3 : 0);

      const generatePercentage = (factor: number) => {
        const rand = (Math.random() - 0.5) * perf.variability;
        let val = Math.round(perf.base + rand + monthFactor + dayFactor + factor);
        return Math.max(20, Math.min(100, val));
      };

      // Generate 4 distinct indicators with slight variations
      const kebersihanLantai = generatePercentage(2);
      const kerapianMejaKursi = generatePercentage(-3);
      const kebersihanLuar = generatePercentage(0);
      const keamananPintuJendela = generatePercentage(5); // usually higher security scores
      
      const averageScore = Math.round(
        (kebersihanLantai + kerapianMejaKursi + kebersihanLuar + keamananPintuJendela) / 4
      );

      ratings.push({
        id: `r-${idCounter++}`,
        classId: cls.id,
        date: dateStr,
        kebersihanLantai,
        kerapianMejaKursi,
        kebersihanLuar,
        keamananPintuJendela,
        averageScore,
        notes: averageScore < 60 ? 'Perlu perhatian khusus dan pembersihan ulang.' : undefined
      });
    });
  });

  return ratings;
}
