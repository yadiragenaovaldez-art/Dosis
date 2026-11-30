export type AlarmTone = 'pulso' | 'campana' | 'cristal' | 'urgente';

export type DoseUnit = 'pastillas' | 'cápsulas' | 'ml' | 'gotas' | 'sobres' | 'inhalaciones';

export interface Medication {
  id: string;
  name: string;
  prescriptionNote: string;
  dosageLabel: string;
  doseAmount: number;
  unit: DoseUnit;
  photoUrl: string;
  alarmTimes: string[]; // HH:mm sorted
  daysOfWeek: number[]; // 0 = Domingo ... 6 = Sábado
  alarmTone: AlarmTone;
  alarmEnabled: boolean;
  stockCount: number;
  lowStockThreshold: number;
  createdAt: string;
}

export type DoseActionStatus = 'taken' | 'skipped' | 'snoozed';

export interface DoseLog {
  id: string;
  medicationId: string;
  medicationName: string;
  dosageLabel: string;
  photoUrl: string;
  dateKey: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  status: DoseActionStatus;
  actedAt: string; // ISO timestamp
}

export interface ScheduledDoseItem {
  key: string; // `${medication.id}_${dateKey}_${time}`
  medication: Medication;
  dateKey: string;
  scheduledTime: string;
  status: 'pending' | 'taken' | 'skipped' | 'overdue';
  log?: DoseLog;
}

export interface ActiveAlarm {
  key: string;
  medication: Medication;
  scheduledTime: string;
  dateKey: string;
  isSimulation?: boolean;
}

export type AppTab = 'hoy' | 'botiquin' | 'inventario' | 'historial';
