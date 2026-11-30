import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CalendarClock,
  CheckCircle2,
  History,
  Package,
  Pill,
  Plus,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {AlarmOverlay} from './components/AlarmOverlay';
import {HistoryView} from './components/HistoryView';
import {InventoryView} from './components/InventoryView';
import {MedicationFormModal} from './components/MedicationFormModal';
import {MedicineCabinetView} from './components/MedicineCabinetView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {RestockModal} from './components/RestockModal';
import {TodayScheduleView} from './components/TodayScheduleView';
import {
  ActiveAlarm,
  AppTab,
  DoseLog,
  Medication,
  ScheduledDoseItem,
} from './types/medication';
import {
  getCurrentHHMM,
  getDateKey,
  getScheduledDosesForDate,
  getStockStatus,
} from './utils/schedule';
import {
  playConfirmationChime,
  requestNotificationPermission,
  sendMedicationNotification,
  startAlarmLoop,
  stopAlarmLoop,
} from './utils/sound';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  loadInitialState,
  saveDoseLogs,
  saveMedications,
  saveSettings,
} from './utils/storage';

interface SnoozedEntry {
  medicationId: string;
  scheduledTime: string;
  dateKey: string;
  triggerAtMs: number;
}

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [logs, setLogs] = useState<DoseLog[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<AppTab>('hoy');

  // Modals & Active Alarm
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  const [restockMed, setRestockMed] = useState<Medication | null>(null);
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarm | null>(null);
  const [isAlarmSoundPlaying, setIsAlarmSoundPlaying] = useState(false);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Track already fired alarms for current minute + snoozed alarms
  const firedMinuteKeysRef = useRef<Set<string>>(new Set());
  const snoozedQueueRef = useRef<SnoozedEntry[]>([]);
  const [nowTick, setNowTick] = useState(() => new Date());

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3800);
  }, []);

  // Load persisted IndexedDB state
  useEffect(() => {
    let mounted = true;
    loadInitialState().then((state) => {
      if (!mounted) return;
      setMedications(state.medications);
      setLogs(state.logs);
      const browserGranted =
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted';
      setSettings({
        ...state.settings,
        notificationsEnabled: browserGranted || state.settings.notificationsEnabled,
      });
      setIsLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist medications & logs on change
  useEffect(() => {
    if (!isLoaded) return;
    saveMedications(medications);
  }, [medications, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    saveDoseLogs(logs);
  }, [logs, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    saveSettings(settings);
  }, [settings, isLoaded]);

  // Trigger an alarm (real or simulated)
  const triggerAlarm = useCallback(
    (med: Medication, scheduledTime: string, dateKey: string, isSimulation = false) => {
      const key = `${med.id}_${dateKey}_${scheduledTime}`;
      setActiveAlarm({key, medication: med, scheduledTime, dateKey, isSimulation});
      setIsAlarmSoundPlaying(settings.soundEnabled);
      startAlarmLoop(med.alarmTone, settings.soundEnabled, settings.vibrationEnabled);
      if (!isSimulation) {
        sendMedicationNotification(med, scheduledTime);
      }
    },
    [settings.soundEnabled, settings.vibrationEnabled]
  );

  // Stop sound cleanly on unmount
  useEffect(() => {
    return () => stopAlarmLoop();
  }, []);

  // Clock tick & real-time alarm scheduler (every 5 seconds)
  useEffect(() => {
    if (!isLoaded) return;

    const checkAlarms = () => {
      const current = new Date();
      setNowTick(current);

      if (activeAlarm) return;

      const nowMs = current.getTime();
      const currentDateKey = getDateKey(current);
      const currentHHMM = getCurrentHHMM(current);
      const currentDay = current.getDay();

      // 1. Check snoozed alarms first
      const dueSnoozeIdx = snoozedQueueRef.current.findIndex((s) => nowMs >= s.triggerAtMs);
      if (dueSnoozeIdx !== -1) {
        const [snoozed] = snoozedQueueRef.current.splice(dueSnoozeIdx, 1);
        const med = medications.find((m) => m.id === snoozed.medicationId);
        if (med) {
          triggerAlarm(med, snoozed.scheduledTime, snoozed.dateKey, false);
          return;
        }
      }

      // 2. Check scheduled alarms matching current HH:mm
      for (const med of medications) {
        if (!med.alarmEnabled) continue;
        if (!med.daysOfWeek.includes(currentDay)) continue;
        if (!med.alarmTimes.includes(currentHHMM)) continue;

        const key = `${med.id}_${currentDateKey}_${currentHHMM}`;
        if (firedMinuteKeysRef.current.has(key)) continue;

        const alreadyLogged = logs.some(
          (l) =>
            l.medicationId === med.id &&
            l.dateKey === currentDateKey &&
            l.scheduledTime === currentHHMM &&
            (l.status === 'taken' || l.status === 'skipped')
        );

        if (!alreadyLogged) {
          firedMinuteKeysRef.current.add(key);
          triggerAlarm(med, currentHHMM, currentDateKey, false);
          break;
        }
      }
    };

    checkAlarms();
    const timer = window.setInterval(checkAlarms, 5000);
    return () => window.clearInterval(timer);
  }, [isLoaded, medications, logs, activeAlarm, triggerAlarm]);

  const todayItems = useMemo(
    () => getScheduledDosesForDate(medications, logs, nowTick),
    [medications, logs, nowTick]
  );

  const lowStockCount = useMemo(
    () => medications.filter((m) => getStockStatus(m) !== 'ok').length,
    [medications]
  );

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    const granted = result === 'granted';
    setSettings((prev) => ({...prev, notificationsEnabled: granted}));
    if (granted) {
      showToast('Alertas del dispositivo activadas correctamente');
    } else {
      showToast('No se concedió permiso de notificaciones en este navegador');
    }
  };

  // Mark dose as taken & decrement stock
  const handleTakeDose = (
    med: Medication,
    scheduledTime: string,
    dateKey: string
  ) => {
    const newStock = Math.max(0, med.stockCount - med.doseAmount);
    setMedications((prev) =>
      prev.map((m) => (m.id === med.id ? {...m, stockCount: newStock} : m))
    );

    const logEntry: DoseLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      medicationId: med.id,
      medicationName: med.name,
      dosageLabel: med.dosageLabel,
      photoUrl: med.photoUrl,
      dateKey,
      scheduledTime,
      status: 'taken',
      actedAt: new Date().toISOString(),
    };

    setLogs((prev) => [
      ...prev.filter(
        (l) =>
          !(
            l.medicationId === med.id &&
            l.dateKey === dateKey &&
            l.scheduledTime === scheduledTime
          )
      ),
      logEntry,
    ]);

    playConfirmationChime();

    if (newStock <= 0) {
      showToast(`${med.name} registrada · Sin unidades disponibles, recuerda comprar`);
    } else if (newStock <= med.lowStockThreshold) {
      showToast(`${med.name} registrada · Quedan solo ${newStock} ${med.unit}`);
    } else {
      showToast(`Toma confirmada · Quedan ${newStock} ${med.unit}`);
    }
  };

  const handleUndoDose = (item: ScheduledDoseItem) => {
    const med = item.medication;
    if (item.status === 'taken') {
      setMedications((prev) =>
        prev.map((m) =>
          m.id === med.id ? {...m, stockCount: m.stockCount + m.doseAmount} : m
        )
      );
    }
    setLogs((prev) =>
      prev.filter(
        (l) =>
          !(
            l.medicationId === med.id &&
            l.dateKey === item.dateKey &&
            l.scheduledTime === item.scheduledTime
          )
      )
    );
    showToast(`Registro revertido para ${med.name}`);
  };

  // Active Alarm Overlay Handlers
  const handleToggleAlarmSound = () => {
    if (!activeAlarm) return;
    if (isAlarmSoundPlaying) {
      stopAlarmLoop();
      setIsAlarmSoundPlaying(false);
    } else {
      startAlarmLoop(activeAlarm.medication.alarmTone, true, settings.vibrationEnabled);
      setIsAlarmSoundPlaying(true);
    }
  };

  const handleAlarmConfirmTake = () => {
    if (!activeAlarm) return;
    stopAlarmLoop();
    setIsAlarmSoundPlaying(false);
    handleTakeDose(
      activeAlarm.medication,
      activeAlarm.scheduledTime,
      activeAlarm.dateKey
    );
    setActiveAlarm(null);
  };

  const handleAlarmSnooze = () => {
    if (!activeAlarm) return;
    stopAlarmLoop();
    setIsAlarmSoundPlaying(false);

    const snoozeMs = settings.snoozeMinutes * 60 * 1000;
    snoozedQueueRef.current.push({
      medicationId: activeAlarm.medication.id,
      scheduledTime: activeAlarm.scheduledTime,
      dateKey: activeAlarm.dateKey,
      triggerAtMs: Date.now() + snoozeMs,
    });

    const snoozeLog: DoseLog = {
      id: `log-${Date.now()}-snooze`,
      medicationId: activeAlarm.medication.id,
      medicationName: activeAlarm.medication.name,
      dosageLabel: activeAlarm.medication.dosageLabel,
      photoUrl: activeAlarm.medication.photoUrl,
      dateKey: activeAlarm.dateKey,
      scheduledTime: activeAlarm.scheduledTime,
      status: 'snoozed',
      actedAt: new Date().toISOString(),
    };
    setLogs((prev) => [...prev, snoozeLog]);

    showToast(`Alarma pospuesta ${settings.snoozeMinutes} minutos`);
    setActiveAlarm(null);
  };

  const handleAlarmSkip = () => {
    if (!activeAlarm) return;
    stopAlarmLoop();
    setIsAlarmSoundPlaying(false);

    if (!activeAlarm.isSimulation) {
      const skipLog: DoseLog = {
        id: `log-${Date.now()}-skip`,
        medicationId: activeAlarm.medication.id,
        medicationName: activeAlarm.medication.name,
        dosageLabel: activeAlarm.medication.dosageLabel,
        photoUrl: activeAlarm.medication.photoUrl,
        dateKey: activeAlarm.dateKey,
        scheduledTime: activeAlarm.scheduledTime,
        status: 'skipped',
        actedAt: new Date().toISOString(),
      };
      setLogs((prev) => [...prev, skipLog]);
    }
    setActiveAlarm(null);
  };

  // Save new or edited medication
  const handleSaveMedication = (
    payload: Omit<Medication, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setMedications((prev) =>
        prev.map((m) => (m.id === existingId ? {...m, ...payload} : m))
      );
      showToast(`Cambios guardados en ${payload.name}`);
    } else {
      const created: Medication = {
        ...payload,
        id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setMedications((prev) => [created, ...prev]);
      showToast(`${created.name} agregado al botiquín`);
    }
    setFormModalOpen(false);
    setEditingMed(null);
  };

  const handleDeleteMedication = (id: string) => {
    const target = medications.find((m) => m.id === id);
    setMedications((prev) => prev.filter((m) => m.id !== id));
    if (target) {
      showToast(`${target.name} eliminado del botiquín`);
    }
  };

  const handleToggleAlarm = (id: string) => {
    setMedications((prev) =>
      prev.map((m) => (m.id === id ? {...m, alarmEnabled: !m.alarmEnabled} : m))
    );
  };

  const handleConfirmRestock = (medId: string, addedAmount: number) => {
    let updatedName = '';
    let newTotal = 0;
    setMedications((prev) =>
      prev.map((m) => {
        if (m.id !== medId) return m;
        updatedName = m.name;
        newTotal = m.stockCount + addedAmount;
        return {...m, stockCount: newTotal};
      })
    );
    setRestockMed(null);
    if (updatedName) {
      showToast(`Inventario actualizado · ${updatedName}: ${newTotal} disponibles`);
    }
  };

  const navItems: {id: AppTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
    {id: 'hoy', label: 'Hoy', icon: CalendarClock},
    {id: 'botiquin', label: 'Botiquín', icon: Pill},
    {id: 'inventario', label: 'Inventario', icon: Package},
    {id: 'historial', label: 'Historial', icon: History},
  ];

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      {/* Subtle Ambient Background Gradient (non-intrusive) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-teal-500/[0.06] via-transparent to-transparent"
      />

      {/* Top Navigation Bar (Strict 3-zone Top Bar Contract, 56px height) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-800/80 bg-[#090D16]/85 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('hoy')}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-400 rounded-lg"
          >
            Dosis
          </button>

          {/* Zone 2: Desktop Navigation Links (Clean typography with underline indicator) */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative min-h-[44px] inline-flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'inventario' && lowStockCount > 0 && (
                    <span className="font-mono-tabular text-xs font-semibold text-amber-300">
                      ({lowStockCount})
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                      className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-teal-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Install App (if eligible) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => {
                setEditingMed(null);
                setFormModalOpen(true);
              }}
              className="inline-flex min-h-[40px] sm:min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-400 px-3.5 sm:px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-teal-300 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Agregar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12">
        {!isLoaded ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Cargando tu botiquín y alarmas...
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -4}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            >
              {activeTab === 'hoy' && (
                <TodayScheduleView
                  medications={medications}
                  todayItems={todayItems}
                  notificationsEnabled={settings.notificationsEnabled}
                  onEnableNotifications={handleEnableNotifications}
                  onTakeDose={(item) =>
                    handleTakeDose(item.medication, item.scheduledTime, item.dateKey)
                  }
                  onUndoDose={handleUndoDose}
                  onSimulateAlarm={(med, time) =>
                    triggerAlarm(med, time, getDateKey(), true)
                  }
                  onOpenRestock={(med) => setRestockMed(med)}
                  onOpenAddModal={() => {
                    setEditingMed(null);
                    setFormModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'botiquin' && (
                <MedicineCabinetView
                  medications={medications}
                  onAddMedication={() => {
                    setEditingMed(null);
                    setFormModalOpen(true);
                  }}
                  onEditMedication={(med) => {
                    setEditingMed(med);
                    setFormModalOpen(true);
                  }}
                  onDeleteMedication={handleDeleteMedication}
                  onToggleAlarm={handleToggleAlarm}
                  onSimulateAlarm={(med, time) =>
                    triggerAlarm(med, time, getDateKey(), true)
                  }
                  onOpenRestock={(med) => setRestockMed(med)}
                />
              )}

              {activeTab === 'inventario' && (
                <InventoryView
                  medications={medications}
                  onOpenRestock={(med) => setRestockMed(med)}
                />
              )}

              {activeTab === 'historial' && (
                <HistoryView
                  logs={logs}
                  onClearHistory={() => {
                    setLogs([]);
                    showToast('Historial limpiado');
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone Ergonomics, <= 15% height cap) */}
      <nav
        aria-label="Navegación inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800/90 bg-[#0B101B]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center h-full min-h-[44px] gap-1 transition-colors ${
                  active ? 'text-teal-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.id === 'inventario' && lowStockCount > 0 && (
                    <span className="font-mono-tabular absolute -top-1.5 -right-3 text-[10px] font-bold text-amber-300">
                      {lowStockCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: 12}}
            transition={{duration: 0.18}}
            role="status"
            className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-40 flex items-center gap-2.5 rounded-2xl border border-teal-500/35 bg-[#111827]/95 px-4 py-3 text-xs sm:text-sm font-medium text-slate-100 shadow-2xl backdrop-blur-md"
          >
            <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <OfflineIndicator />

      {/* Full-Screen Medication Photo Alarm Overlay */}
      <AnimatePresence>
        {activeAlarm && (
          <AlarmOverlay
            alarm={activeAlarm}
            snoozeMinutes={settings.snoozeMinutes}
            isSoundPlaying={isAlarmSoundPlaying}
            onToggleSound={handleToggleAlarmSound}
            onTakeDose={handleAlarmConfirmTake}
            onSnooze={handleAlarmSnooze}
            onSkip={handleAlarmSkip}
          />
        )}
      </AnimatePresence>

      {/* Add / Edit Medication Modal */}
      <AnimatePresence>
        {formModalOpen && (
          <MedicationFormModal
            initialMedication={editingMed}
            onSave={handleSaveMedication}
            onClose={() => {
              setFormModalOpen(false);
              setEditingMed(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Quick Restock Modal */}
      <AnimatePresence>
        {restockMed && (
          <RestockModal
            medication={restockMed}
            onConfirmRestock={handleConfirmRestock}
            onClose={() => setRestockMed(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
