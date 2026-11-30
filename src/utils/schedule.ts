import {AlarmTone, DoseLog, Medication, ScheduledDoseItem} from '../types/medication';

export const DAY_LABELS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
export const DAY_FULL_LABELS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export const ALARM_TONE_LABELS: Record<AlarmTone, {name: string; description: string}> = {
  pulso: {name: 'Pulso Armónico', description: 'Tono ascendente cálido y gradual'},
  campana: {name: 'Campana Clínica', description: 'Timbre claro de doble resonancia'},
  cristal: {name: 'Cristal Nocturno', description: 'Notas suaves de alta nitidez'},
  urgente: {name: 'Señal Prioritaria', description: 'Alerta rítmica de máxima atención'},
};

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentHHMM(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = hRaw || 0;
  const m = String(mRaw || 0).padStart(2, '0');
  const period = h >= 12 ? 'p. m.' : 'a. m.';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m} ${period}`;
}

export function getScheduledDosesForDate(
  medications: Medication[],
  logs: DoseLog[],
  date: Date = new Date()
): ScheduledDoseItem[] {
  const dateKey = getDateKey(date);
  const todayKey = getDateKey(new Date());
  const dayOfWeek = date.getDay();
  const nowMinutes = timeToMinutes(getCurrentHHMM(new Date()));

  const logMap = new Map<string, DoseLog>();
  for (const log of logs) {
    if (log.dateKey === dateKey) {
      logMap.set(`${log.medicationId}_${log.dateKey}_${log.scheduledTime}`, log);
    }
  }

  const items: ScheduledDoseItem[] = [];

  for (const med of medications) {
    if (!med.daysOfWeek.includes(dayOfWeek)) continue;
    for (const time of med.alarmTimes) {
      const key = `${med.id}_${dateKey}_${time}`;
      const log = logMap.get(key);
      let status: ScheduledDoseItem['status'] = 'pending';
      if (log?.status === 'taken') {
        status = 'taken';
      } else if (log?.status === 'skipped') {
        status = 'skipped';
      } else if (dateKey === todayKey && timeToMinutes(time) < nowMinutes - 15) {
        status = 'overdue';
      }
      items.push({
        key,
        medication: med,
        dateKey,
        scheduledTime: time,
        status,
        log,
      });
    }
  }

  items.sort((a, b) => timeToMinutes(a.scheduledTime) - timeToMinutes(b.scheduledTime));
  return items;
}

export function getNextDoseItem(items: ScheduledDoseItem[], now: Date = new Date()): ScheduledDoseItem | null {
  const nowMinutes = timeToMinutes(getCurrentHHMM(now));
  const pendingOrOverdue = items.filter((i) => i.status === 'pending' || i.status === 'overdue');
  if (pendingOrOverdue.length === 0) return null;

  // Prefer overdue or upcoming within window, else earliest pending
  const upcoming = pendingOrOverdue.find((i) => timeToMinutes(i.scheduledTime) >= nowMinutes - 30);
  return upcoming ?? pendingOrOverdue[0];
}

export function calculateDaysRemaining(med: Medication): number {
  const dailyTakes = med.alarmTimes.length * (med.daysOfWeek.length / 7);
  const dailyUnits = dailyTakes * Math.max(0.25, med.doseAmount);
  if (dailyUnits <= 0) return 999;
  return Math.floor(med.stockCount / dailyUnits);
}

export function getStockStatus(med: Medication): 'empty' | 'low' | 'ok' {
  if (med.stockCount <= 0) return 'empty';
  if (med.stockCount <= med.lowStockThreshold) return 'low';
  return 'ok';
}

export function formatSpanishDateHeader(date: Date = new Date()): string {
  return date.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatRelativeTimeDelta(targetHHMM: string, now: Date = new Date()): string {
  const diff = timeToMinutes(targetHHMM) - timeToMinutes(getCurrentHHMM(now));
  if (diff === 0) return 'Ahora mismo';
  if (diff < 0) {
    const abs = Math.abs(diff);
    if (abs < 60) return `Hace ${abs} min`;
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return m > 0 ? `Hace ${h} h ${m} min` : `Hace ${h} h`;
  }
  if (diff < 60) return `En ${diff} min`;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m > 0 ? `En ${h} h ${m} min` : `En ${h} h`;
}
