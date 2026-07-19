import React, { useState, useEffect } from 'react';
import { Classroom, ClassroomRating, getCategory, Timeframe } from './types';
import { CLASSES, generateMockRatings } from './data';
import { MetricCard } from './components/MetricCard';
import { PieChartReport } from './components/PieChartReport';
import { ClassGrid } from './components/ClassGrid';
import { EvaluationForm } from './components/EvaluationForm';
import { ClassDetailModal } from './components/ClassDetailModal';
import { PrintReportModal } from './components/PrintReportModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { SettingsModal } from './components/SettingsModal';
import { CustomDatePicker } from './components/CustomDatePicker';
import {
  getCloudRatings,
  getCloudWaliKelas,
  getCloudClassBgColors,
  getCloudSettings,
  saveCloudRating,
  saveCloudWaliKelas,
  saveCloudClassBgColors,
  saveCloudSettings,
  saveAllSettingsBatch,
  syncInitialDataToCloud,
  deleteCloudRating,
} from './firebase';
import {
  Sparkles,
  Calendar,
  AlertTriangle,
  ClipboardCheck,
  Percent,
  Download,
  Upload,
  RotateCcw,
  BookOpen,
  XCircle,
  TrendingUp,
  Maximize2,
  Minimize2,
  Printer,
  Lock,
  LogOut,
  Share2,
  Settings,
} from 'lucide-react';

const LOCAL_STORAGE_KEY = 'sarpras_classroom_ratings';
const LOCAL_STORAGE_BG_KEY = 'sarpras_classroom_bg_colors';
const LOCAL_STORAGE_WALI_KELAS_KEY = 'sarpras_classroom_wali_kelas';
const LOCAL_STORAGE_WALI_KELAS_NIP_KEY = 'sarpras_classroom_wali_kelas_nip';
const LOCAL_STORAGE_ROOM_NAMES_KEY = 'sarpras_classroom_room_names';
const LOCAL_STORAGE_WAKASEK_NAME_KEY = 'sarpras_wakasek_name';
const LOCAL_STORAGE_WAKASEK_NIP_KEY = 'sarpras_wakasek_nip';
const LOCAL_STORAGE_KEPSEK_NAME_KEY = 'sarpras_kepsek_name';
const LOCAL_STORAGE_KEPSEK_NIP_KEY = 'sarpras_kepsek_nip';

export default function App() {
  // --- STATE ---
  const [ratings, setRatings] = useState<ClassroomRating[]>([]);
  const [classBgColors, setClassBgColors] = useState<Record<string, string>>({});
  const [waliKelas, setWaliKelas] = useState<Record<string, string>>({});
  const [waliKelasNip, setWaliKelasNip] = useState<Record<string, string>>({});
  const [roomNames, setRoomNames] = useState<Record<string, string>>({});
  const [wakasekName, setWakasekName] = useState<string>('Sarpras SMKN 6 Bengkulu');
  const [wakasekNip, setWakasekNip] = useState<string>('197410242006041002');
  const [kepsekName, setKepsekName] = useState<string>('Kepala SMKN 6 Bengkulu');
  const [kepsekNip, setKepsekNip] = useState<string>('197001011995031002');
  
  // Administrator login and permissions states
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem('admin_logged_in') === 'true';
  });
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  // Use 2026-07-03 as default date as indicated by current local time metadata
  const [selectedDate, setSelectedDate] = useState('2026-07-03');
  const [timeframe, setTimeframe] = useState<Timeframe>('daily');
  const [selectedClassForModal, setSelectedClassForModal] = useState<Classroom | null>(null);
  const [selectedClassForInput, setSelectedClassForInput] = useState<string | undefined>(undefined);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'connecting' | 'synced' | 'error'>('connecting');
  
  // Notification / Toast Feedback State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // --- INITIALIZATION & PERSISTENCE ---
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch((err) => {
          console.error(`Error attempting to enable fullscreen: ${err.message}`);
          showToast('Fitur Full Screen tidak diizinkan di dalam frame atau browser Anda.', 'error');
        });
    } else {
      document.exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch((err) => {
          console.error(`Error attempting to exit fullscreen: ${err.message}`);
        });
    }
  };

  useEffect(() => {
    // 1. Load cached ratings from localStorage
    let initialRatings: ClassroomRating[] = [];
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        initialRatings = JSON.parse(saved);
      } catch (e) {
        initialRatings = generateMockRatings();
      }
    } else {
      initialRatings = generateMockRatings();
    }
    setRatings(initialRatings);

    // 2. Load cached backgrounds
    let initialBgs: Record<string, string> = {};
    const savedBgs = localStorage.getItem(LOCAL_STORAGE_BG_KEY);
    if (savedBgs) {
      try {
        initialBgs = JSON.parse(savedBgs);
      } catch (e) {
        initialBgs = {};
      }
    }
    setClassBgColors(initialBgs);

    // 3. Load cached Wali Kelas
    let initialWaliKelas: Record<string, string> = {
      c1: 'Budi Santoso, S.Pd.',
      c2: 'Drs. Joko Susilo',
      c3: 'Siti Rahma, M.Pd.',
      c4: 'Ahmad Fauzi, S.T.',
      c5: 'Hendra Wijaya, S.Pd.',
      c6: 'Rini Astuti, M.Kom.',
      c7: 'Wawan Setiawan, S.Pd.',
      c8: 'Tri Wahyuni, S.Kom.',
      c9: 'Eko Prasetyo, M.T.',
      c10: 'Dewi Lestari, S.Pd.',
      c11: 'Ir. Sri Utami',
      c12: 'Agus Salim, S.P.',
      c13: 'Retno Wulandari, S.Pd.',
      c14: 'M. Yusuf, M.P.',
      c15: 'Siti Aminah, S.Pd.',
    };
    const savedWaliKelas = localStorage.getItem(LOCAL_STORAGE_WALI_KELAS_KEY);
    if (savedWaliKelas) {
      try {
        initialWaliKelas = JSON.parse(savedWaliKelas);
      } catch (e) {
        // Keep hardcoded defaults
      }
    }
    setWaliKelas(initialWaliKelas);

    // 4. Load cached Wali Kelas NIP
    let initialWaliKelasNip: Record<string, string> = {};
    const savedWaliKelasNip = localStorage.getItem(LOCAL_STORAGE_WALI_KELAS_NIP_KEY);
    if (savedWaliKelasNip) {
      try {
        initialWaliKelasNip = JSON.parse(savedWaliKelasNip);
      } catch (e) {
        // Keep empty
      }
    }
    setWaliKelasNip(initialWaliKelasNip);

    // 4.5. Load cached Room Names
    let initialRoomNames: Record<string, string> = {
      c1: 'Bengkel Otomotif A',
      c2: 'Bengkel TKR B',
      c3: 'Bengkel TKR C',
      c4: 'Ruang TSM A',
      c5: 'Ruang TSM B',
      c6: 'Lab Jaringan 1',
      c7: 'Lab Jaringan 2',
      c8: 'Lab Komputer 1',
      c9: 'Lab Komputer 2',
      c10: 'Lab TKJ Utama',
      c11: 'Lab Pengolahan 1',
      c12: 'Lab Pengolahan 2',
      c13: 'Ruang APHP A',
      c14: 'Ruang APHP B',
      c15: 'Ruang Teori Utama',
    };
    const savedRoomNames = localStorage.getItem(LOCAL_STORAGE_ROOM_NAMES_KEY);
    if (savedRoomNames) {
      try {
        initialRoomNames = JSON.parse(savedRoomNames);
      } catch (e) {
        // Keep defaults
      }
    }
    setRoomNames(initialRoomNames);

    // 5. Load cached Wakasek Sarpras
    const savedWakasekName = localStorage.getItem(LOCAL_STORAGE_WAKASEK_NAME_KEY) || 'Sarpras SMKN 6 Bengkulu';
    const savedWakasekNip = localStorage.getItem(LOCAL_STORAGE_WAKASEK_NIP_KEY) || '197410242006041002';
    setWakasekName(savedWakasekName);
    setWakasekNip(savedWakasekNip);

    // 6. Load cached Kepala Sekolah
    const savedKepsekName = localStorage.getItem(LOCAL_STORAGE_KEPSEK_NAME_KEY) || 'Kepala SMKN 6 Bengkulu';
    const savedKepsekNip = localStorage.getItem(LOCAL_STORAGE_KEPSEK_NIP_KEY) || '197001011995031002';
    setKepsekName(savedKepsekName);
    setKepsekNip(savedKepsekNip);

    // Now, load and sync with Cloud Database asynchronously
    async function loadCloudData() {
      try {
        setSyncStatus('connecting');
        
        // Try to perform a cloud sync of local data if the database is newly provisioned/empty
        const syncRes = await syncInitialDataToCloud(initialRatings, initialWaliKelas, initialBgs, initialWaliKelasNip);
        if (syncRes.ratingsSynced > 0) {
          console.log(`Cloud database initialized with local data! Synced: ${syncRes.ratingsSynced} ratings.`);
        }

        // Fetch the fresh ground-truth from Firestore
        const [cloudRatings, cloudWali, cloudBgs, cloudSettings] = await Promise.all([
          getCloudRatings(),
          getCloudWaliKelas(),
          getCloudClassBgColors(),
          getCloudSettings(),
        ]);

        if (cloudRatings.length > 0) {
          setRatings(cloudRatings);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cloudRatings));
        }
        if (cloudWali && Object.keys(cloudWali.names).length > 0) {
          setWaliKelas(cloudWali.names);
          localStorage.setItem(LOCAL_STORAGE_WALI_KELAS_KEY, JSON.stringify(cloudWali.names));
        }
        if (cloudWali && Object.keys(cloudWali.nips).length > 0) {
          setWaliKelasNip(cloudWali.nips);
          localStorage.setItem(LOCAL_STORAGE_WALI_KELAS_NIP_KEY, JSON.stringify(cloudWali.nips));
        }
        if (cloudWali && Object.keys(cloudWali.roomNames).length > 0) {
          setRoomNames(cloudWali.roomNames);
          localStorage.setItem(LOCAL_STORAGE_ROOM_NAMES_KEY, JSON.stringify(cloudWali.roomNames));
        }
        if (cloudBgs && Object.keys(cloudBgs).length > 0) {
          setClassBgColors(cloudBgs);
          localStorage.setItem(LOCAL_STORAGE_BG_KEY, JSON.stringify(cloudBgs));
        }
        if (cloudSettings) {
          setWakasekName(cloudSettings.wakasekName);
          setWakasekNip(cloudSettings.wakasekNip);
          localStorage.setItem(LOCAL_STORAGE_WAKASEK_NAME_KEY, cloudSettings.wakasekName);
          localStorage.setItem(LOCAL_STORAGE_WAKASEK_NIP_KEY, cloudSettings.wakasekNip);
          
          if (cloudSettings.kepsekName) {
            setKepsekName(cloudSettings.kepsekName);
            localStorage.setItem(LOCAL_STORAGE_KEPSEK_NAME_KEY, cloudSettings.kepsekName);
          }
          if (cloudSettings.kepsekNip) {
            setKepsekNip(cloudSettings.kepsekNip);
            localStorage.setItem(LOCAL_STORAGE_KEPSEK_NIP_KEY, cloudSettings.kepsekNip);
          }
        }

        setSyncStatus('synced');
        showToast('Terhubung ke Cloud Database & Data Tersinkronisasi!', 'success');
      } catch (err) {
        console.error('Firebase cloud load failed:', err);
        setSyncStatus('error');
        showToast('Gagal terhubung ke Cloud. Berjalan dalam mode Offline.', 'info');
      } finally {
        setIsSyncing(false);
      }
    }

    loadCloudData();
  }, []);

  const saveRatingsToDB = (updated: ClassroomRating[]) => {
    setRatings(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  };

  const handleUpdateClassBg = async (classId: string, bgId: string) => {
    const updated = { ...classBgColors, [classId]: bgId };
    setClassBgColors(updated);
    localStorage.setItem(LOCAL_STORAGE_BG_KEY, JSON.stringify(updated));
    showToast('Warna tema kartu kelas berhasil diubah!', 'success');

    try {
      await saveCloudClassBgColors(classId, bgId);
    } catch (err) {
      console.error('Failed to save background to Firestore:', err);
    }
  };

  const handleSaveSettings = async (
    newWakasekName: string,
    newWakasekNip: string,
    newKepsekName: string,
    newKepsekNip: string,
    newWaliKelas: Record<string, string>,
    newWaliKelasNip: Record<string, string>,
    newRoomNames: Record<string, string>
  ) => {
    // 1. Update states
    setWakasekName(newWakasekName);
    setWakasekNip(newWakasekNip);
    setKepsekName(newKepsekName);
    setKepsekNip(newKepsekNip);
    setWaliKelas(newWaliKelas);
    setWaliKelasNip(newWaliKelasNip);
    setRoomNames(newRoomNames);

    // 2. Save to local storage
    localStorage.setItem(LOCAL_STORAGE_WAKASEK_NAME_KEY, newWakasekName);
    localStorage.setItem(LOCAL_STORAGE_WAKASEK_NIP_KEY, newWakasekNip);
    localStorage.setItem(LOCAL_STORAGE_KEPSEK_NAME_KEY, newKepsekName);
    localStorage.setItem(LOCAL_STORAGE_KEPSEK_NIP_KEY, newKepsekNip);
    localStorage.setItem(LOCAL_STORAGE_WALI_KELAS_KEY, JSON.stringify(newWaliKelas));
    localStorage.setItem(LOCAL_STORAGE_WALI_KELAS_NIP_KEY, JSON.stringify(newWaliKelasNip));
    localStorage.setItem(LOCAL_STORAGE_ROOM_NAMES_KEY, JSON.stringify(newRoomNames));

    // 3. Save to Firestore
    try {
      await saveAllSettingsBatch(
        newWakasekName,
        newWakasekNip,
        newKepsekName,
        newKepsekNip,
        newWaliKelas,
        newWaliKelasNip,
        newRoomNames
      );
      
      showToast('Pengaturan berhasil diperbarui di cloud!', 'success');
    } catch (err) {
      console.error('Failed to save settings to Firestore:', err);
      showToast('Perubahan disimpan secara lokal.', 'info');
    }
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // --- DATE CALCULATIONS & RANGE FILTERING ---
  const isWithinRange = (dateStr: string, refDateStr: string, daysBack: number) => {
    const d = new Date(dateStr);
    const ref = new Date(refDateStr);
    // Calculate difference in days (local times)
    const diffTime = ref.getTime() - d.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays < daysBack;
  };

  // Filter ratings that fall into our chosen timeframe relative to selectedDate
  const filteredRatingsByTimeframe = ratings.filter((r) => {
    if (timeframe === 'daily') {
      return r.date === selectedDate;
    } else if (timeframe === 'weekly') {
      return isWithinRange(r.date, selectedDate, 7);
    } else if (timeframe === 'monthly') {
      return isWithinRange(r.date, selectedDate, 30);
    } else if (timeframe === '6months') {
      return isWithinRange(r.date, selectedDate, 180);
    } else if (timeframe === 'yearly') {
      return isWithinRange(r.date, selectedDate, 365);
    }
    return false;
  });

  // --- DATA AGGREGATION ---
  // For each of the 15 classes, calculate averages inside this timeframe
  const ratingsMap: Record<string, ClassroomRating | null> = {};
  
  CLASSES.forEach((cls) => {
    const classRatings = filteredRatingsByTimeframe.filter((r) => r.classId === cls.id);
    if (classRatings.length === 0) {
      ratingsMap[cls.id] = null;
    } else {
      const sumLantai = classRatings.reduce((sum, r) => sum + r.kebersihanLantai, 0);
      const sumMejaKursi = classRatings.reduce((sum, r) => sum + r.kerapianMejaKursi, 0);
      const sumLuar = classRatings.reduce((sum, r) => sum + r.kebersihanLuar, 0);
      const sumPintuJendela = classRatings.reduce((sum, r) => sum + r.keamananPintuJendela, 0);
      
      const count = classRatings.length;
      
      const avgLantai = Math.round(sumLantai / count);
      const avgMejaKursi = Math.round(sumMejaKursi / count);
      const avgLuar = Math.round(sumLuar / count);
      const avgPintuJendela = Math.round(sumPintuJendela / count);
      const avgScore = Math.round((avgLantai + avgMejaKursi + avgLuar + avgPintuJendela) / 4);

      ratingsMap[cls.id] = {
        id: `agg-${cls.id}`,
        classId: cls.id,
        date: selectedDate, // representative date
        kebersihanLantai: avgLantai,
        kerapianMejaKursi: avgMejaKursi,
        kebersihanLuar: avgLuar,
        keamananPintuJendela: avgPintuJendela,
        averageScore: avgScore,
        notes: count > 1 ? `Rata-rata dari ${count} penilaian` : classRatings[0].notes,
      };
    }
  });

  // Category counts and list mapping for Pie Chart
  const categoryCounts: Record<string, number> = {
    'Sangat Baik': 0,
    'Baik': 0,
    'Cukup': 0,
    'Kurang': 0,
  };

  const classesByCategory: Record<string, string[]> = {
    'Sangat Baik': [],
    'Baik': [],
    'Cukup': [],
    'Kurang': [],
  };

  let totalRated = 0;
  let totalScoreSum = 0;
  let totalLantaiSum = 0;
  let totalMejaKursiSum = 0;
  let totalLuarSum = 0;
  let totalPintuJendelaSum = 0;

  CLASSES.forEach((cls) => {
    const aggRating = ratingsMap[cls.id];
    if (aggRating) {
      totalRated++;
      totalScoreSum += aggRating.averageScore;
      totalLantaiSum += aggRating.kebersihanLantai;
      totalMejaKursiSum += aggRating.kerapianMejaKursi;
      totalLuarSum += aggRating.kebersihanLuar;
      totalPintuJendelaSum += aggRating.keamananPintuJendela;

      const catLabel = getCategory(aggRating.averageScore).label;
      categoryCounts[catLabel]++;
      classesByCategory[catLabel].push(cls.name);
    }
  });

  const overallSchoolAverage = totalRated > 0 ? Math.round(totalScoreSum / totalRated) : 0;
  const overallLantaiAverage = totalRated > 0 ? Math.round(totalLantaiSum / totalRated) : 0;
  const overallMejaKursiAverage = totalRated > 0 ? Math.round(totalMejaKursiSum / totalRated) : 0;
  const overallLuarAverage = totalRated > 0 ? Math.round(totalLuarSum / totalRated) : 0;
  const overallPintuJendelaAverage = totalRated > 0 ? Math.round(totalPintuJendelaSum / totalRated) : 0;

  // --- ACTIONS ---
  const handleSaveRating = async (input: Omit<ClassroomRating, 'id' | 'averageScore'>) => {
    const averageScore = Math.round(
      (input.kebersihanLantai + input.kerapianMejaKursi + input.kebersihanLuar + input.keamananPintuJendela) / 4
    );

    const existingIndex = ratings.findIndex(
      (r) => r.classId === input.classId && r.date === input.date
    );

    const updated = [...ratings];
    let ratingToSave: ClassroomRating;

    if (existingIndex >= 0) {
      ratingToSave = {
        ...updated[existingIndex],
        ...input,
        averageScore,
      };
      updated[existingIndex] = ratingToSave;
      showToast(`Berhasil memperbarui penilaian kelas!`, 'success');
    } else {
      ratingToSave = {
        id: `r-manual-${Date.now()}`,
        ...input,
        averageScore,
      };
      updated.push(ratingToSave);
      showToast(`Berhasil menambahkan penilaian baru!`, 'success');
    }

    // Save locally
    saveRatingsToDB(updated);

    // Save to Firestore
    try {
      await saveCloudRating(ratingToSave);
    } catch (err) {
      console.error('Failed to save rating to Firestore:', err);
      showToast('Gagal menyimpan ke cloud. Perubahan disimpan di perangkat lokal.', 'error');
    }
  };

  const handleDeleteRating = async (classId: string, date: string) => {
    const targetRating = ratings.find((r) => r.classId === classId && r.date === date);
    const updated = ratings.filter((r) => !(r.classId === classId && r.date === date));
    saveRatingsToDB(updated);
    showToast('Penilaian kelas berhasil dihapus.', 'info');

    if (targetRating) {
      try {
        await deleteCloudRating(targetRating.id);
      } catch (err) {
        console.error('Failed to delete rating from Firestore:', err);
        showToast('Gagal menghapus dari cloud. Perubahan dilakukan secara lokal.', 'error');
      }
    }
  };

  const handleLoginSuccess = (email: string) => {
    setIsAdmin(true);
    localStorage.setItem('admin_logged_in', 'true');
    localStorage.setItem('admin_email', email);
    showToast('Berhasil masuk sebagai Administrator!', 'success');
  };

  const handleLogout = () => {
    setIsAdmin(false);
    localStorage.removeItem('admin_logged_in');
    localStorage.removeItem('admin_email');
    showToast('Berhasil keluar dari sesi Administrator.', 'info');
  };

  const handleShareLink = () => {
    const publicUrl = 'https://ais-pre-kbyvofytox4ue2f45djnz2-400902821503.asia-southeast1.run.app';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(publicUrl)
        .then(() => {
          showToast('Tautan Publik berhasil disalin ke papan klip!', 'success');
        })
        .catch(() => {
          fallbackCopyText(publicUrl);
        });
    } else {
      fallbackCopyText(publicUrl);
    }
  };

  const fallbackCopyText = (text: string) => {
    const tempInput = document.createElement('input');
    tempInput.value = text;
    tempInput.style.position = 'fixed'; // Avoid scrolling to bottom
    tempInput.style.opacity = '0';
    document.body.appendChild(tempInput);
    tempInput.focus();
    tempInput.select();
    try {
      document.execCommand('copy');
      showToast('Tautan Publik berhasil disalin!', 'success');
    } catch (err) {
      console.error('Fallback copy failed:', err);
      showToast('Gagal menyalin tautan secara otomatis. Silakan salin manual.', 'error');
    }
    document.body.removeChild(tempInput);
  };

  const handleResetDatabase = async () => {
    if (confirm('Apakah Anda yakin ingin mengatur ulang data? Semua penilaian baru Anda akan terhapus dan diganti dengan data simulasi.')) {
      const mock = generateMockRatings();
      saveRatingsToDB(mock);
      showToast('Database berhasil diatur ulang ke data simulasi harian.', 'info');

      // Sync the mock ratings to cloud
      try {
        setSyncStatus('connecting');
        const syncRes = await syncInitialDataToCloud(mock, waliKelas, classBgColors);
        setSyncStatus('synced');
        showToast('Database Online berhasil diatur ulang ke data simulasi harian!', 'success');
      } catch (err) {
        console.error('Failed to reset cloud database:', err);
        setSyncStatus('error');
      }
    }
  };

  const handleExportData = () => {
    try {
      const dataStr = JSON.stringify(ratings, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `evaluasi_kebersihan_smkn6_${selectedDate}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      showToast('Data berhasil diekspor ke file JSON!', 'success');
    } catch (e) {
      showToast('Gagal mengekspor data.', 'error');
    }
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target?.result as string);
        if (Array.isArray(importedData)) {
          // Basic validation of data structure
          const isValid = importedData.every(
            (r) =>
              r.classId &&
              r.date &&
              typeof r.kebersihanLantai === 'number' &&
              typeof r.kerapianMejaKursi === 'number'
          );
          if (isValid) {
            saveRatingsToDB(importedData);
            showToast(`Berhasil mengimpor ${importedData.length} data penilaian!`, 'success');
          } else {
            showToast('Format data tidak sesuai atau corrupt.', 'error');
          }
        } else {
          showToast('Data JSON harus berupa array.', 'error');
        }
      } catch (err) {
        showToast('Gagal membaca file JSON. Pastikan file valid.', 'error');
      }
    };
    fileReader.readAsText(file);
  };

  const handleEvaluateDirectlyFromModal = (classId: string) => {
    setSelectedClassForInput(classId);
    // Smooth scroll to the evaluation form container on mobile/desktop
    const formEl = document.getElementById('evaluation-form-container');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Helper to format title of selected timeframe
  const getTimeframeLabel = () => {
    switch (timeframe) {
      case 'daily': return `Hari Ini: ${selectedDate}`;
      case 'weekly': return 'Minggu Ini (7 Hari Terakhir)';
      case 'monthly': return 'Bulan Ini (30 Hari Terakhir)';
      case '6months': return '6 Bulan Terakhir';
      case 'yearly': return '1 Tahun Terakhir';
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 font-sans selection:bg-slate-800 selection:text-white pb-16">
      
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4 pointer-events-none animate-bounce">
          <div className={`flex items-center gap-3 px-4.5 py-3.5 rounded-xl border shadow-2xl backdrop-blur-md pointer-events-auto transition duration-300 ${
            toast.type === 'success'
              ? 'bg-slate-900/95 border-emerald-500/35 text-emerald-300 shadow-emerald-500/10'
              : toast.type === 'error'
              ? 'bg-slate-900/95 border-rose-500/35 text-rose-300 shadow-rose-500/10'
              : 'bg-slate-900/95 border-blue-500/35 text-blue-300 shadow-blue-500/10'
          }`}>
            <div className={`rounded-lg p-1.5 flex items-center justify-center ${
              toast.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-400'
                : toast.type === 'error'
                ? 'bg-rose-500/10 text-rose-400'
                : 'bg-blue-500/10 text-blue-400'
            }`}>
              {toast.type === 'success' ? (
                <ClipboardCheck key="toast-success" className="h-4.5 w-4.5" />
              ) : toast.type === 'error' ? (
                <XCircle key="toast-error" className="h-4.5 w-4.5" />
              ) : (
                <AlertTriangle key="toast-info" className="h-4.5 w-4.5" />
              )}
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-slate-100 leading-normal">{toast.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Hero Header Area */}
      <header id="main-header" className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 print:hidden">
        <div className={`${isFullscreen ? 'w-full px-4 sm:px-6 lg:px-8' : 'max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8'} py-4 flex flex-col md:flex-row items-center justify-between gap-4`}>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 p-2.5 shadow-lg shadow-blue-500/20">
              <ClipboardCheck className="h-6 w-6 text-slate-100" />
            </div>
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <span className="text-[9px] font-black tracking-widest text-blue-400 uppercase bg-blue-500/10 px-1.5 py-0.5 rounded">
                  SARPRAS
                </span>
                <span className="text-xs text-slate-400 font-medium">SMK Negeri 6 Kota Bengkulu</span>
                
                {/* Cloud Sync Status Badges */}
                {syncStatus === 'connecting' && (
                  <span className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold flex items-center gap-1 animate-pulse">
                    <span className="h-1.5 w-1.5 bg-amber-400 rounded-full animate-ping" />
                    Menghubungkan ke Cloud...
                  </span>
                )}
                {syncStatus === 'synced' && (
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold flex items-center gap-1 shadow-sm">
                    <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full" />
                    Penyimpanan Online Aktif
                  </span>
                )}
                {syncStatus === 'error' && (
                  <span className="text-[10px] text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                    <span className="h-1.5 w-1.5 bg-rose-400 rounded-full animate-pulse" />
                    Mode Offline / Lokal
                  </span>
                )}
              </div>
              <h1 className="text-lg md:text-xl font-extrabold text-slate-100 tracking-tight">
                SIPANDU: Sistem Pantau & Manajemen Kelas Terstruktur
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3.5 shrink-0">
            {/* Quick Live Clock Info */}
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                WAKTU SEKARANG
              </span>
              <span className="text-xs text-slate-300 font-medium">
                Jumat, 3 Juli 2026
              </span>
            </div>
            <div className="h-8 w-[1px] bg-slate-800 hidden sm:block" />
            
             {/* Action buttons */}
            <div className="flex items-center gap-2">
              <button
                id="btn-print-reports"
                onClick={() => setIsPrintModalOpen(true)}
                className="rounded-lg px-3 py-2 bg-indigo-600 hover:bg-indigo-500 border border-indigo-700 text-white transition cursor-pointer flex items-center gap-1.5 font-bold text-xs shadow-lg shadow-indigo-600/15"
                title="Cetak Laporan Kelas (Harian, Mingguan, Bulanan, Semester, Tahunan)"
              >
                <Printer className="h-4 w-4 text-white" />
                <span>Cetak Laporan</span>
              </button>

              <button
                id="btn-share-public"
                onClick={handleShareLink}
                className="rounded-lg px-3 py-2 bg-emerald-600 hover:bg-emerald-500 border border-emerald-700 text-white transition cursor-pointer flex items-center gap-1.5 font-bold text-xs shadow-lg shadow-emerald-600/15"
                title="Bagikan Tautan Publik Aplikasi (Salin ke Clipboard)"
              >
                <Share2 className="h-4 w-4 text-emerald-100" />
                <span>Bagikan Tautan</span>
              </button>

              <div className="h-5 w-[1px] bg-slate-850 mx-1" />

              <button
                id="btn-fullscreen"
                onClick={toggleFullscreen}
                className="rounded-lg p-2 bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-700 transition cursor-pointer flex items-center gap-1.5"
                title={isFullscreen ? "Keluar dari Layar Penuh" : "Mode Layar Penuh"}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-4 w-4 text-blue-400" />
                    <span className="hidden sm:inline text-xs font-semibold text-blue-400">Layar Normal</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4" />
                    <span className="hidden sm:inline text-xs font-semibold">Layar Penuh</span>
                  </>
                )}
              </button>

              <div className="h-5 w-[1px] bg-slate-850 mx-1" />

              {/* Administrator features / login toggle */}
              {isAdmin ? (
                <>
                  <div className="h-5 w-[1px] bg-slate-850 mx-1" />
                  
                  <button
                    id="btn-export-db"
                    onClick={handleExportData}
                    className="rounded-lg p-2 bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-700 transition cursor-pointer"
                    title="Ekspor Penilaian ke File JSON"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  
                  <label
                    id="label-import-db"
                    className="rounded-lg p-2 bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-700 transition cursor-pointer"
                    title="Impor Penilaian dari File JSON"
                  >
                    <Upload className="h-4 w-4" />
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportData}
                      className="hidden"
                    />
                  </label>

                  <button
                    id="btn-reset-db"
                    onClick={handleResetDatabase}
                    className="rounded-lg p-2 bg-slate-900 border border-slate-850 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition cursor-pointer"
                    title="Reset Database ke Data Simulasi"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>

                  <div className="h-5 w-[1px] bg-slate-850 mx-1" />

                  <button
                    id="btn-app-settings"
                    onClick={() => setIsSettingsOpen(true)}
                    className="rounded-lg p-2 bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-700 transition cursor-pointer flex items-center gap-1 text-xs font-bold"
                    title="Pengaturan Wali Kelas & Wakasek Sarpras"
                  >
                    <Settings className="h-4 w-4" />
                    <span className="hidden lg:inline ml-0.5">Pengaturan</span>
                  </button>

                  <div className="h-5 w-[1px] bg-slate-850 mx-1" />

                  <button
                    id="btn-logout-admin"
                    onClick={handleLogout}
                    className="rounded-lg px-2.5 py-2 bg-rose-600/10 hover:bg-rose-600 border border-rose-500/20 hover:border-rose-500 text-rose-400 hover:text-white transition cursor-pointer flex items-center gap-1 text-xs font-bold"
                    title="Keluar dari Sesi Admin"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Keluar Admin</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="h-5 w-[1px] bg-slate-850 mx-1" />
                  
                  <button
                    id="btn-login-admin"
                    onClick={() => setIsAdminLoginOpen(true)}
                    className="rounded-lg px-2.5 py-2 bg-indigo-600/10 hover:bg-indigo-600 border border-indigo-500/20 hover:border-indigo-500 text-indigo-400 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-bold shadow-lg shadow-indigo-500/5"
                    title="Login Administrator Sarpras"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Login Admin</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className={`${isFullscreen ? 'w-full px-4 sm:px-6 lg:px-8' : 'max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8'} mt-8 space-y-8 print:hidden`}>
        
        {/* KPI Row (School-wide averages for the selected timeframe) */}
        <section id="kpi-metrics-section" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-blue-500" />
              Rangkuman Kondisi Sekolah ({getTimeframeLabel()})
            </h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* KPI 1: Overall Average */}
            <MetricCard
              id="kpi-score-rata"
              title="Skor Rata-Rata Kelas"
              value={totalRated > 0 ? `${overallSchoolAverage}%` : '0%'}
              subtext={`Dari ${totalRated} kelas dinilai`}
              icon={Percent}
              iconColor="text-blue-400"
              bgColor={
                overallSchoolAverage >= 86
                  ? 'bg-emerald-500/5 border-emerald-500/20'
                  : overallSchoolAverage >= 71
                  ? 'bg-blue-500/5 border-blue-500/20'
                  : 'bg-amber-500/5 border-amber-500/20'
              }
              borderColor={
                overallSchoolAverage >= 86
                  ? 'border-emerald-500/20'
                  : overallSchoolAverage >= 71
                  ? 'border-blue-500/20'
                  : 'border-amber-500/20'
              }
            />

            {/* KPI 2: Kebersihan Lantai */}
            <MetricCard
              id="kpi-lantai"
              title="Kebersihan Lantai"
              value={totalRated > 0 ? `${overallLantaiAverage}%` : '-'}
              subtext="Indikator 1"
              icon={ClipboardCheck}
              iconColor="text-teal-400"
              bgColor="bg-slate-900/30"
            />

            {/* KPI 3: Kerapian Meja */}
            <MetricCard
              id="kpi-mejakursi"
              title="Kerapian Meja & Kursi"
              value={totalRated > 0 ? `${overallMejaKursiAverage}%` : '-'}
              subtext="Indikator 2"
              icon={BookOpen}
              iconColor="text-indigo-400"
              bgColor="bg-slate-900/30"
            />

            {/* KPI 4: Luar Kelas */}
            <MetricCard
              id="kpi-luarkelas"
              title="Luar Kelas"
              value={totalRated > 0 ? `${overallLuarAverage}%` : '-'}
              subtext="Indikator 3"
              icon={Sparkles}
              iconColor="text-emerald-400"
              bgColor="bg-slate-900/30"
            />

            {/* KPI 5: Keamanan Jendela */}
            <MetricCard
              id="kpi-pintujendela"
              title="Pintu & Jendela"
              value={totalRated > 0 ? `${overallPintuJendelaAverage}%` : '-'}
              subtext="Indikator 4"
              icon={ClipboardCheck}
              iconColor="text-amber-400"
              bgColor="bg-slate-900/30"
            />
          </div>
        </section>

        {/* Dashboard Filter Controls (Timeframe + Date Selection) */}
        <section id="dashboard-controls" className="relative z-30 rounded-xl border border-slate-800 bg-slate-900/40 p-5 backdrop-blur-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Timeframe selector buttons */}
          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block sm:inline mr-2">
              Periode Laporan:
            </span>
            <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-850">
              <button
                id="tf-btn-daily"
                onClick={() => {
                  setTimeframe('daily');
                  setSelectedCategoryFilter(null);
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  timeframe === 'daily'
                    ? 'bg-slate-800 text-slate-100 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Harian
              </button>
              <button
                id="tf-btn-weekly"
                onClick={() => {
                  setTimeframe('weekly');
                  setSelectedCategoryFilter(null);
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  timeframe === 'weekly'
                    ? 'bg-slate-800 text-slate-100 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Mingguan
              </button>
              <button
                id="tf-btn-monthly"
                onClick={() => {
                  setTimeframe('monthly');
                  setSelectedCategoryFilter(null);
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  timeframe === 'monthly'
                    ? 'bg-slate-800 text-slate-100 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Bulanan
              </button>
              <button
                id="tf-btn-6months"
                onClick={() => {
                  setTimeframe('6months');
                  setSelectedCategoryFilter(null);
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  timeframe === '6months'
                    ? 'bg-slate-800 text-slate-100 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                6 Bulan
              </button>
              <button
                id="tf-btn-yearly"
                onClick={() => {
                  setTimeframe('yearly');
                  setSelectedCategoryFilter(null);
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  timeframe === 'yearly'
                    ? 'bg-slate-800 text-slate-100 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                1 Tahun
              </button>
            </div>
          </div>

          {/* Date Picker (Dynamic reference date) */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block shrink-0">
              Pilih Tanggal:
            </span>
            <CustomDatePicker
              value={selectedDate}
              onChange={(newDate) => {
                setSelectedDate(newDate);
                setSelectedCategoryFilter(null);
              }}
              className="w-40 md:w-44"
            />
          </div>
        </section>

        {/* Dashboard Grid split: Left (Charts + List) & Right (Form + Info) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT AREA: Pie Chart & 15 Class List (12 cols in fullscreen or when not admin, 8 cols in standard admin layout) */}
          <div className={`${(isFullscreen || !isAdmin) ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-8`}>
            
            {/* Top widgets layout: dynamic based on fullscreen state and admin permissions */}
            {(isFullscreen && isAdmin) ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7">
                  <PieChartReport
                    id="dashboard-pie-report"
                    categoryCounts={categoryCounts}
                    classesByCategory={classesByCategory}
                    totalRated={totalRated}
                    selectedCategoryFilter={selectedCategoryFilter}
                    onSelectCategoryFilter={setSelectedCategoryFilter}
                  />
                </div>
                <div className="lg:col-span-5">
                  <EvaluationForm
                    id="class-rating-input-form"
                    classes={CLASSES}
                    selectedDate={selectedDate}
                    existingRatings={ratings}
                    onSaveRating={handleSaveRating}
                    onDeleteRating={handleDeleteRating}
                    selectedClassId={selectedClassForInput}
                  />
                </div>
              </div>
            ) : (
              <PieChartReport
                id="dashboard-pie-report"
                categoryCounts={categoryCounts}
                classesByCategory={classesByCategory}
                totalRated={totalRated}
                selectedCategoryFilter={selectedCategoryFilter}
                onSelectCategoryFilter={setSelectedCategoryFilter}
              />
            )}

            {/* 15 Classroom Grid */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-850 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-100">Daftar Kelas & Detail Skor harian</h3>
                  <p className="text-xs text-slate-500">Klik kartu kelas untuk riwayat lengkap dan audit</p>
                </div>
                <span className="text-xs text-slate-400">
                  Menampilkan <strong className="text-slate-200">{CLASSES.length} Kelas</strong>
                </span>
              </div>
              
              <ClassGrid
                id="classroom-list-grid"
                classes={CLASSES}
                ratingsMap={ratingsMap}
                onSelectClass={setSelectedClassForModal}
                selectedCategoryFilter={selectedCategoryFilter}
                classBgColors={classBgColors}
                waliKelas={waliKelas}
              />
            </div>

          </div>

          {/* RIGHT AREA: Evaluation input Form (only shown to Admin in standard layout) */}
          {(!isFullscreen && isAdmin) && (
            <div id="evaluation-form-container" className="lg:col-span-4 space-y-6">
              
              {/* Class scoring input form */}
              <EvaluationForm
                id="class-rating-input-form"
                classes={CLASSES}
                selectedDate={selectedDate}
                existingRatings={ratings}
                onSaveRating={handleSaveRating}
                onDeleteRating={handleDeleteRating}
                selectedClassId={selectedClassForInput}
              />

            </div>
          )}

        </div>

        {/* Kriteria Penilaian Sarpras SMKN 6 at the bottom of dashboard */}
        <section id="kriteria-penilaian-section" className="border-t border-slate-900/80 pt-8 space-y-4">
          <div>
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
              Kriteria Penilaian Sarpras SMKN 6
            </h4>
            <p className="text-xs text-slate-500 mt-1">Standar evaluasi kebersihan dan kelayakan sarana prasarana harian di lingkungan sekolah</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-emerald-950/40 bg-emerald-950/10 p-5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-sm" />
                <span className="text-xs font-bold text-emerald-400">86% - 100% : Sangat Baik</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Lantai bersih berkilau, meja kursi rapi tanpa corat-coret, pintu/jendela terkunci kokoh.
              </p>
            </div>
            
            <div className="rounded-xl border border-blue-950/40 bg-blue-950/10 p-5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-blue-500 shadow-sm" />
                <span className="text-xs font-bold text-blue-400">71% - 85% : Baik</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Bersih memadai, sedikit debu tak terlihat, kursi tertata dalam baris.
              </p>
            </div>

            <div className="rounded-xl border border-amber-950/40 bg-amber-950/10 p-5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-sm" />
                <span className="text-xs font-bold text-amber-400">56% - 70% : Cukup</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Terdapat sedikit sampah kertas, beberapa meja tidak sejajar.
              </p>
            </div>

            <div className="rounded-xl border border-rose-950/40 bg-rose-950/10 p-5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-sm" />
                <span className="text-xs font-bold text-rose-400">≤ 55% : Kurang</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Sampah berserakan, laci penuh kotoran, jendela tidak aman terkunci.
              </p>
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer id="main-footer" className="mt-16 border-t border-slate-900 bg-slate-950/40 py-8 text-center text-xs text-slate-500 print:hidden">
        <div className="max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-4">
          <p>© 2026 Tim Sarpras & Kebersihan SMK Negeri 6 Kota Bengkulu.</p>
          <p className="mt-1.5 text-[11px] text-slate-600">
            Aplikasi dirancang dengan tema premium Dark Mode untuk kenyamanan pemeriksaan harian di lapangan.
          </p>
        </div>
      </footer>

      {/* CLASS DETAILS AND HISTORY MODAL */}
      <ClassDetailModal
        id="class-details-analytics-modal"
        isOpen={selectedClassForModal !== null}
        onClose={() => setSelectedClassForModal(null)}
        classroom={selectedClassForModal}
        ratings={ratings}
        onEvaluateDirectly={handleEvaluateDirectlyFromModal}
        classBgColors={classBgColors}
        onUpdateClassBg={handleUpdateClassBg}
        waliKelas={waliKelas}
        waliKelasNip={waliKelasNip}
        roomNames={roomNames}
        wakasekName={wakasekName}
        wakasekNip={wakasekNip}
        kepsekName={kepsekName}
        kepsekNip={kepsekNip}
        isAdmin={isAdmin}
      />

      {/* PRINT REPORT SELECTION MODAL */}
      <PrintReportModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        classes={CLASSES}
        ratings={ratings}
        waliKelas={waliKelas}
        waliKelasNip={waliKelasNip}
        wakasekName={wakasekName}
        wakasekNip={wakasekNip}
        kepsekName={kepsekName}
        kepsekNip={kepsekNip}
        classBgColors={classBgColors}
      />

      {/* SETTINGS MODAL */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        classes={CLASSES}
        waliKelas={waliKelas}
        waliKelasNip={waliKelasNip}
        roomNames={roomNames}
        wakasekName={wakasekName}
        wakasekNip={wakasekNip}
        kepsekName={kepsekName}
        kepsekNip={kepsekNip}
        onSave={handleSaveSettings}
      />

      {/* ADMIN LOGIN DIALOG */}
      <AdminLoginModal
        id="admin-security-login-modal"
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

    </div>
  );
}
