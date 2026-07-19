import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  getDoc,
} from 'firebase/firestore';
import { ClassroomRating, ClassroomLayoutData } from './types';

// Configuration loaded from firebase-applet-config.json
const firebaseConfig = {
  projectId: "encouraging-dreamer-zgtt6",
  appId: "1:431008795499:web:e20c53712809ecfbb21a2e",
  apiKey: "AIzaSyCmgGB1x6EFvi1M8K2HBhLvMPkqB5RxCoY",
  authDomain: "encouraging-dreamer-zgtt6.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-evaluasikebersih-a9e91372-6432-4a41-b4c1-029f0007f537",
  storageBucket: "encouraging-dreamer-zgtt6.firebasestorage.app",
  messagingSenderId: "431008795499"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Collection References
const RATINGS_COLLECTION = 'ratings';
const WALI_KELAS_COLLECTION = 'wali_kelas';
const CLASS_BG_COLLECTION = 'class_bg_colors';
const SETTINGS_COLLECTION = 'app_settings';
const CLASSROOM_LAYOUTS_COLLECTION = 'classroom_layouts';

// Fetch all ratings from Firestore
export async function getCloudRatings(): Promise<ClassroomRating[]> {
  try {
    const querySnapshot = await getDocs(collection(db, RATINGS_COLLECTION));
    const ratings: ClassroomRating[] = [];
    querySnapshot.forEach((docSnap) => {
      ratings.push(docSnap.data() as ClassroomRating);
    });
    return ratings;
  } catch (error) {
    console.error('Error fetching ratings from Firestore:', error);
    throw error;
  }
}

// Save or update a single rating in Firestore
export async function saveCloudRating(rating: ClassroomRating): Promise<void> {
  try {
    const docRef = doc(db, RATINGS_COLLECTION, rating.id);
    await setDoc(docRef, rating);
  } catch (error) {
    console.error(`Error saving rating ${rating.id} to Firestore:`, error);
    throw error;
  }
}

// Delete a single rating in Firestore
export async function deleteCloudRating(ratingId: string): Promise<void> {
  try {
    const docRef = doc(db, RATINGS_COLLECTION, ratingId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error(`Error deleting rating ${ratingId} from Firestore:`, error);
    throw error;
  }
}

// Fetch all Wali Kelas mappings (names, nips, and room names)
export async function getCloudWaliKelas(): Promise<{ names: Record<string, string>; nips: Record<string, string>; roomNames: Record<string, string> }> {
  try {
    const querySnapshot = await getDocs(collection(db, WALI_KELAS_COLLECTION));
    const names: Record<string, string> = {};
    const nips: Record<string, string> = {};
    const roomNames: Record<string, string> = {};
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      names[docSnap.id] = data.name || '';
      nips[docSnap.id] = data.nip || '';
      roomNames[docSnap.id] = data.roomName || '';
    });
    return { names, nips, roomNames };
  } catch (error) {
    console.error('Error fetching Wali Kelas from Firestore:', error);
    throw error;
  }
}

// Save Wali Kelas mapping (name, nip, and optional room name)
export async function saveCloudWaliKelas(classId: string, name: string, nip: string, roomName?: string): Promise<void> {
  try {
    const docRef = doc(db, WALI_KELAS_COLLECTION, classId);
    const updateData: Record<string, string> = { name, nip };
    if (roomName !== undefined) {
      updateData.roomName = roomName;
    }
    await setDoc(docRef, updateData, { merge: true });
  } catch (error) {
    console.error(`Error saving Wali Kelas for ${classId} to Firestore:`, error);
    throw error;
  }
}

// Save Room Name mapping
export async function saveCloudRoomName(classId: string, roomName: string): Promise<void> {
  try {
    const docRef = doc(db, WALI_KELAS_COLLECTION, classId);
    await setDoc(docRef, { roomName }, { merge: true });
  } catch (error) {
    console.error(`Error saving Room Name for ${classId} to Firestore:`, error);
    throw error;
  }
}

// Fetch all class bg colors
export async function getCloudClassBgColors(): Promise<Record<string, string>> {
  try {
    const querySnapshot = await getDocs(collection(db, CLASS_BG_COLLECTION));
    const mapping: Record<string, string> = {};
    querySnapshot.forEach((docSnap) => {
      mapping[docSnap.id] = docSnap.data().bgId || '';
    });
    return mapping;
  } catch (error) {
    console.error('Error fetching card backgrounds from Firestore:', error);
    throw error;
  }
}

// Save class bg color
export async function saveCloudClassBgColors(classId: string, bgId: string): Promise<void> {
  try {
    const docRef = doc(db, CLASS_BG_COLLECTION, classId);
    await setDoc(docRef, { bgId });
  } catch (error) {
    console.error(`Error saving background for ${classId} to Firestore:`, error);
    throw error;
  }
}

export interface AppSettings {
  wakasekName: string;
  wakasekNip: string;
  kepsekName?: string;
  kepsekNip?: string;
}

// Fetch general settings (Wakasek Sarpras and Kepsek name and NIP)
export async function getCloudSettings(): Promise<AppSettings> {
  try {
    const querySnapshot = await getDocs(collection(db, SETTINGS_COLLECTION));
    let settings: AppSettings = {
      wakasekName: 'Sarpras SMKN 6 Bengkulu',
      wakasekNip: '197410242006041002', // default NIP or placeholder
      kepsekName: 'Kepala SMKN 6 Bengkulu',
      kepsekNip: '197001011995031002',
    };
    querySnapshot.forEach((docSnap) => {
      if (docSnap.id === 'global') {
        const data = docSnap.data();
        settings = {
          wakasekName: data.wakasekName || 'Sarpras SMKN 6 Bengkulu',
          wakasekNip: data.wakasekNip || '',
          kepsekName: data.kepsekName || 'Kepala SMKN 6 Bengkulu',
          kepsekNip: data.kepsekNip || '',
        };
      }
    });
    return settings;
  } catch (error) {
    console.error('Error fetching settings from Firestore:', error);
    throw error;
  }
}

// Save general settings
export async function saveCloudSettings(
  wakasekName: string,
  wakasekNip: string,
  kepsekName: string,
  kepsekNip: string
): Promise<void> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, 'global');
    await setDoc(docRef, { wakasekName, wakasekNip, kepsekName, kepsekNip });
  } catch (error) {
    console.error('Error saving settings to Firestore:', error);
    throw error;
  }
}

// Save all settings and wali kelas mappings in a single atomic batch
export async function saveAllSettingsBatch(
  wakasekName: string,
  wakasekNip: string,
  kepsekName: string,
  kepsekNip: string,
  waliKelas: Record<string, string>,
  waliKelasNip: Record<string, string>,
  roomNames: Record<string, string>
): Promise<void> {
  try {
    const batch = writeBatch(db);

    // 1. Save general settings
    const settingsDocRef = doc(db, SETTINGS_COLLECTION, 'global');
    batch.set(settingsDocRef, { wakasekName, wakasekNip, kepsekName, kepsekNip }, { merge: true });

    // 2. Save each Wali Kelas & Room Name mapping
    Object.keys(waliKelas).forEach((classId) => {
      const wkDocRef = doc(db, WALI_KELAS_COLLECTION, classId);
      batch.set(wkDocRef, {
        name: waliKelas[classId] || '',
        nip: waliKelasNip[classId] || '',
        roomName: roomNames[classId] || ''
      }, { merge: true });
    });

    // 3. Commit the batch
    await batch.commit();
  } catch (error) {
    console.error('Error saving all settings via batch to Firestore:', error);
    throw error;
  }
}

// Save classroom layout configuration
export async function saveCloudClassroomLayout(layout: ClassroomLayoutData): Promise<void> {
  try {
    // Sync to LocalStorage first
    localStorage.setItem(`classroom_layout_${layout.classId}`, JSON.stringify(layout));
  } catch (lsError) {
    console.warn("Could not save layout to localStorage:", lsError);
  }

  try {
    const docRef = doc(db, CLASSROOM_LAYOUTS_COLLECTION, layout.classId);
    await setDoc(docRef, layout);
  } catch (error) {
    console.warn(`Error saving classroom layout for ${layout.classId} to Firestore (client offline/fallback to local copy).`, error);
  }
}

// Get classroom layout configuration
export async function getCloudClassroomLayout(classId: string): Promise<ClassroomLayoutData | null> {
  // First, check if there is a local copy in LocalStorage
  let localLayout: ClassroomLayoutData | null = null;
  try {
    const cached = localStorage.getItem(`classroom_layout_${classId}`);
    if (cached) {
      localLayout = JSON.parse(cached) as ClassroomLayoutData;
    }
  } catch (e) {
    console.warn("Could not parse cached classroom layout:", e);
  }

  try {
    const docRef = doc(db, CLASSROOM_LAYOUTS_COLLECTION, classId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const cloudData = docSnap.data() as ClassroomLayoutData;
      // Sync cloud data back to LocalStorage
      try {
        localStorage.setItem(`classroom_layout_${classId}`, JSON.stringify(cloudData));
      } catch (e) {}
      return cloudData;
    }
    return localLayout;
  } catch (error) {
    // If offline or failed, return the local cache instead of throwing/logging severe errors
    console.warn(`Could not fetch classroom layout for ${classId} from Firestore (client offline/falling back to local cache).`);
    return localLayout;
  }
}

// Sync initial local storage data into cloud database if cloud is completely empty.
// This preserves existing state/data for the user on migration.
export async function syncInitialDataToCloud(
  localRatings: ClassroomRating[],
  localWaliKelas: Record<string, string>,
  localBgColors: Record<string, string>,
  localWaliKelasNip?: Record<string, string>
): Promise<{ ratingsSynced: number; waliKelasSynced: number; bgColorsSynced: number }> {
  try {
    const cloudRatings = await getCloudRatings();
    const cloudWali = await getCloudWaliKelas();
    const cloudBgs = await getCloudClassBgColors();

    let ratingsSynced = 0;
    let waliKelasSynced = 0;
    let bgColorsSynced = 0;

    // 1. Sync ratings if Firestore collection is empty
    if (cloudRatings.length === 0 && localRatings.length > 0) {
      console.log(`Syncing ${localRatings.length} ratings to Firestore...`);
      // Since there could be 400+ items, we chunk batch writes (max 500 operations per batch)
      const chunkSize = 400;
      for (let i = 0; i < localRatings.length; i += chunkSize) {
        const chunk = localRatings.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        chunk.forEach((rating) => {
          const docRef = doc(db, RATINGS_COLLECTION, rating.id);
          batch.set(docRef, rating);
        });
        await batch.commit();
        ratingsSynced += chunk.length;
      }
    }

    // 2. Sync Wali Kelas if Firestore collection is empty
    if (Object.keys(cloudWali.names).length === 0 && Object.keys(localWaliKelas).length > 0) {
      console.log('Syncing Wali Kelas mappings to Firestore...');
      const batch = writeBatch(db);
      Object.entries(localWaliKelas).forEach(([classId, name]) => {
        const docRef = doc(db, WALI_KELAS_COLLECTION, classId);
        const nip = localWaliKelasNip ? (localWaliKelasNip[classId] || '') : '';
        batch.set(docRef, { name, nip });
        waliKelasSynced++;
      });
      await batch.commit();
    }

    // 3. Sync BG Colors if Firestore collection is empty
    if (Object.keys(cloudBgs).length === 0 && Object.keys(localBgColors).length > 0) {
      console.log('Syncing Background Colors to Firestore...');
      const batch = writeBatch(db);
      Object.entries(localBgColors).forEach(([classId, bgId]) => {
        const docRef = doc(db, CLASS_BG_COLLECTION, classId);
        batch.set(docRef, { bgId });
        bgColorsSynced++;
      });
      await batch.commit();
    }

    return { ratingsSynced, waliKelasSynced, bgColorsSynced };
  } catch (error) {
    console.error('Error during initial cloud synchronization:', error);
    return { ratingsSynced: 0, waliKelasSynced: 0, bgColorsSynced: 0 };
  }
}
