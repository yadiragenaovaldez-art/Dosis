import {DoseLog, Medication} from '../types/medication';

const DB_NAME = 'dosis_med_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const MEDS_KEY = 'medications_v1';
const LOGS_KEY = 'dose_logs_v1';
const SETTINGS_KEY = 'app_settings_v1';

export interface AppSettings {
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  snoozeMinutes: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  notificationsEnabled: false,
  soundEnabled: true,
  vibrationEnabled: true,
  snoozeMinutes: 10,
};

export const SEED_MEDICATIONS: Medication[] = [
  {
    id: 'med-losartan-50',
    name: 'Losartán 50 mg',
    prescriptionNote: 'Receta Dr. Morales · Control de presión arterial, tomar con agua',
    dosageLabel: '1 tableta (50 mg)',
    doseAmount: 1,
    unit: 'pastillas',
    photoUrl: '/src/assets/images/med_losartan_pack_1796078337413.jpg',
    alarmTimes: ['08:00', '20:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    alarmTone: 'pulso',
    alarmEnabled: true,
    stockCount: 18,
    lowStockThreshold: 6,
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'med-metformina-850',
    name: 'Metformina 850 mg',
    prescriptionNote: 'Receta Endocrinología · Tomar junto con el desayuno y la cena',
    dosageLabel: '1 comprimido (850 mg)',
    doseAmount: 1,
    unit: 'pastillas',
    photoUrl: '/src/assets/images/med_metformin_pack_1796078337795.jpg',
    alarmTimes: ['09:00', '21:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    alarmTone: 'campana',
    alarmEnabled: true,
    stockCount: 4,
    lowStockThreshold: 6,
    createdAt: '2026-11-03T09:00:00.000Z',
  },
  {
    id: 'med-omeprazol-20',
    name: 'Omeprazol 20 mg',
    prescriptionNote: 'Receta Gastroenterología · 30 minutos antes del desayuno en ayunas',
    dosageLabel: '1 cápsula (20 mg)',
    doseAmount: 1,
    unit: 'cápsulas',
    photoUrl: '/src/assets/images/med_omeprazole_pack_1796078338419.jpg',
    alarmTimes: ['07:30'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    alarmTone: 'cristal',
    alarmEnabled: true,
    stockCount: 14,
    lowStockThreshold: 5,
    createdAt: '2026-11-05T07:30:00.000Z',
  },
  {
    id: 'med-atorvastatina-20',
    name: 'Atorvastatina 20 mg',
    prescriptionNote: 'Receta Cardiología · Tomar por la noche antes de dormir',
    dosageLabel: '1 tableta (20 mg)',
    doseAmount: 1,
    unit: 'pastillas',
    photoUrl: '/src/assets/images/med_atorvastatin_pack_1796078338265.jpg',
    alarmTimes: ['22:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    alarmTone: 'pulso',
    alarmEnabled: true,
    stockCount: 3,
    lowStockThreshold: 5,
    createdAt: '2026-11-08T22:00:00.000Z',
  },
];

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDatabase();
  if (!db) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : undefined;
    } catch {
      return undefined;
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors on fallback
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadInitialState(): Promise<{
  medications: Medication[];
  logs: DoseLog[];
  settings: AppSettings;
}> {
  const [storedMeds, storedLogs, storedSettings] = await Promise.all([
    idbGet<Medication[]>(MEDS_KEY),
    idbGet<DoseLog[]>(LOGS_KEY),
    idbGet<AppSettings>(SETTINGS_KEY),
  ]);

  if (!storedMeds) {
    await idbSet(MEDS_KEY, SEED_MEDICATIONS);
  }

  return {
    medications: storedMeds ?? SEED_MEDICATIONS,
    logs: storedLogs ?? [],
    settings: storedSettings ?? DEFAULT_SETTINGS,
  };
}

export async function saveMedications(medications: Medication[]): Promise<void> {
  await idbSet(MEDS_KEY, medications);
}

export async function saveDoseLogs(logs: DoseLog[]): Promise<void> {
  await idbSet(LOGS_KEY, logs);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await idbSet(SETTINGS_KEY, settings);
}

/**
 * Compresses an uploaded smartphone camera/gallery image into a crisp,
 * lightweight data URL (max 960px side) for fast rendering and reliable offline IndexedDB storage.
 */
export function compressMedicationPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido.'));
      img.onload = () => {
        const maxDim = 960;
        let {width, height} = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const output = canvas.toDataURL('image/jpeg', 0.84);
        resolve(output);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
