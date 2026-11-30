import React, {useRef, useState} from 'react';
import {Camera, ImagePlus, Plus, Trash2, Volume2, X} from 'lucide-react';
import {motion} from 'motion/react';
import {AlarmTone, DoseUnit, Medication} from '../types/medication';
import {ALARM_TONE_LABELS, DAY_LABELS} from '../utils/schedule';
import {previewAlarmTone} from '../utils/sound';
import {compressMedicationPhoto} from '../utils/storage';
import {MedicationImage} from './MedicationImage';

interface MedicationFormModalProps {
  initialMedication?: Medication | null;
  onSave: (med: Omit<Medication, 'id' | 'createdAt'>, existingId?: string) => void;
  onClose: () => void;
}

const UNITS: DoseUnit[] = ['pastillas', 'cápsulas', 'ml', 'gotas', 'sobres', 'inhalaciones'];

export const MedicationFormModal: React.FC<MedicationFormModalProps> = ({
  initialMedication,
  onSave,
  onClose,
}) => {
  const isEditing = Boolean(initialMedication);

  const [name, setName] = useState(initialMedication?.name ?? '');
  const [prescriptionNote, setPrescriptionNote] = useState(initialMedication?.prescriptionNote ?? '');
  const [dosageLabel, setDosageLabel] = useState(initialMedication?.dosageLabel ?? '1 tableta');
  const [doseAmount, setDoseAmount] = useState<number>(initialMedication?.doseAmount ?? 1);
  const [unit, setUnit] = useState<DoseUnit>(initialMedication?.unit ?? 'pastillas');
  const [photoUrl, setPhotoUrl] = useState<string>(initialMedication?.photoUrl ?? '');
  const [alarmTimes, setAlarmTimes] = useState<string[]>(
    initialMedication?.alarmTimes.length ? initialMedication.alarmTimes : ['08:00']
  );
  const [newTimeInput, setNewTimeInput] = useState('14:00');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    initialMedication?.daysOfWeek.length ? initialMedication.daysOfWeek : [0, 1, 2, 3, 4, 5, 6]
  );
  const [alarmTone, setAlarmTone] = useState<AlarmTone>(initialMedication?.alarmTone ?? 'pulso');
  const [alarmEnabled, setAlarmEnabled] = useState<boolean>(initialMedication?.alarmEnabled ?? true);
  const [stockCount, setStockCount] = useState<number>(initialMedication?.stockCount ?? 30);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(
    initialMedication?.lowStockThreshold ?? 6
  );

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const compressed = await compressMedicationPhoto(file);
      setPhotoUrl(compressed);
    } catch {
      setErrorMsg('No se pudo procesar la foto seleccionada. Intenta con otra imagen.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const addAlarmTime = (timeToAdd: string) => {
    if (!timeToAdd) return;
    if (alarmTimes.includes(timeToAdd)) return;
    const sorted = [...alarmTimes, timeToAdd].sort();
    setAlarmTimes(sorted);
  };

  const removeAlarmTime = (timeToRemove: string) => {
    if (alarmTimes.length <= 1) return;
    setAlarmTimes(alarmTimes.filter((t) => t !== timeToRemove));
  };

  const applyIntervalPreset = (times: string[]) => {
    setAlarmTimes([...times].sort());
  };

  const toggleDay = (dayIndex: number) => {
    if (daysOfWeek.includes(dayIndex)) {
      if (daysOfWeek.length <= 1) return;
      setDaysOfWeek(daysOfWeek.filter((d) => d !== dayIndex));
    } else {
      setDaysOfWeek([...daysOfWeek, dayIndex].sort((a, b) => a - b));
    }
  };

  const dailyUsage = alarmTimes.length * (daysOfWeek.length / 7) * Math.max(0.25, doseAmount);
  const estimatedDays = dailyUsage > 0 ? Math.floor(stockCount / dailyUsage) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Escribe el nombre del medicamento para identificar la alarma.');
      return;
    }
    if (!dosageLabel.trim()) {
      setErrorMsg('Indica la dosis que corresponde tomar en cada alarma.');
      return;
    }
    if (alarmTimes.length === 0) {
      setErrorMsg('Configura al menos una hora de alarma.');
      return;
    }

    onSave(
      {
        name: name.trim(),
        prescriptionNote: prescriptionNote.trim(),
        dosageLabel: dosageLabel.trim(),
        doseAmount: Math.max(0.25, Number(doseAmount) || 1),
        unit,
        photoUrl,
        alarmTimes,
        daysOfWeek,
        alarmTone,
        alarmEnabled,
        stockCount: Math.max(0, Number(stockCount) || 0),
        lowStockThreshold: Math.max(1, Number(lowStockThreshold) || 5),
      },
      initialMedication?.id
    );
  };

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.18}}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="med-form-title"
    >
      <motion.div
        initial={{opacity: 0, y: 24}}
        animate={{opacity: 1, y: 0}}
        exit={{opacity: 0, y: 24}}
        transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-3xl border border-slate-700/70 bg-[#0F1624] shadow-2xl overflow-hidden"
      >
        {/* Drag handle mobile */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-slate-700" aria-hidden="true" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 px-5 py-4">
          <h2 id="med-form-title" className="font-display text-xl font-bold text-white">
            {isEditing ? 'Editar medicamento y alarma' : 'Nuevo medicamento y alarma'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar formulario"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="med-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-sm text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          {/* Section 1: Medication Photo */}
          <div>
            <label className="block text-sm font-semibold text-slate-200 mb-2">
              Foto del medicamento o caja
            </label>
            <p className="text-xs text-slate-400 mb-3">
              Sube una foto real para que al sonar la alarma reconozcas al instante qué frasco o pastilla tomar.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-4 items-center">
              <div className="relative h-32 w-full sm:w-40 overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900">
                <MedicationImage
                  src={photoUrl}
                  alt={name || 'Vista previa del medicamento'}
                  className="h-full w-full"
                />
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-slate-200 hover:bg-rose-600 hover:text-white transition"
                    aria-label="Quitar foto"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/12 px-4 py-2.5 text-sm font-semibold text-teal-300 transition hover:bg-teal-500/20"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{uploadingPhoto ? 'Procesando...' : 'Tomar foto'}</span>
                </button>
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
                >
                  <ImagePlus className="h-4 w-4 text-slate-300" aria-hidden="true" />
                  <span>Subir de galería</span>
                </button>
              </div>
            </div>
          </div>

          {/* Section 2: Name, Prescription, Dosage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="med-name" className="block text-sm font-semibold text-slate-200 mb-1.5">
                Nombre del medicamento
              </label>
              <input
                id="med-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Losartán 50 mg"
                className="w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-teal-400 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="med-note" className="block text-sm font-semibold text-slate-200 mb-1.5">
                Receta médica o indicaciones
              </label>
              <input
                id="med-note"
                type="text"
                value={prescriptionNote}
                onChange={(e) => setPrescriptionNote(e.target.value)}
                placeholder="Ej. Receta Dr. Morales · Tomar después del desayuno"
                className="w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-teal-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="med-dosage" className="block text-sm font-semibold text-slate-200 mb-1.5">
                Dosis visible en alarma
              </label>
              <input
                id="med-dosage"
                type="text"
                required
                value={dosageLabel}
                onChange={(e) => setDosageLabel(e.target.value)}
                placeholder="Ej. 1 tableta (50 mg)"
                className="w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-teal-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="med-amount" className="block text-sm font-semibold text-slate-200 mb-1.5">
                  Consume / toma
                </label>
                <input
                  id="med-amount"
                  type="number"
                  min="0.25"
                  step="0.25"
                  value={doseAmount}
                  onChange={(e) => setDoseAmount(Number(e.target.value))}
                  className="font-mono-tabular w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3 py-2.5 text-sm text-white focus:border-teal-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="med-unit" className="block text-sm font-semibold text-slate-200 mb-1.5">
                  Unidad
                </label>
                <select
                  id="med-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as DoseUnit)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3 py-2.5 text-sm text-white focus:border-teal-400 focus:outline-none"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Personalized Alarms */}
          <div className="border-t border-slate-800/80 pt-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Alarmas personalizadas de esta receta
                </h3>
                <p className="text-xs text-slate-400">Agrega una o varias horas al día</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={alarmEnabled}
                onClick={() => setAlarmEnabled(!alarmEnabled)}
                className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  alarmEnabled
                    ? 'border-teal-500/40 bg-teal-500/15 text-teal-300'
                    : 'border-slate-700 bg-slate-800 text-slate-400'
                }`}
              >
                {alarmEnabled ? 'Alarma activada' : 'Alarma pausada'}
              </button>
            </div>

            {/* Quick schedule presets */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyIntervalPreset(['08:00'])}
                className="min-h-[36px] rounded-lg border border-slate-700/70 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-teal-500/40 hover:text-white transition"
              >
                1 vez al día (08:00)
              </button>
              <button
                type="button"
                onClick={() => applyIntervalPreset(['08:00', '20:00'])}
                className="min-h-[36px] rounded-lg border border-slate-700/70 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-teal-500/40 hover:text-white transition"
              >
                Cada 12 horas
              </button>
              <button
                type="button"
                onClick={() => applyIntervalPreset(['07:00', '15:00', '23:00'])}
                className="min-h-[36px] rounded-lg border border-slate-700/70 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-teal-500/40 hover:text-white transition"
              >
                Cada 8 horas
              </button>
            </div>

            {/* Time adder + active times */}
            <div className="flex items-center gap-2.5">
              <input
                type="time"
                aria-label="Nueva hora de alarma"
                value={newTimeInput}
                onChange={(e) => setNewTimeInput(e.target.value)}
                className="font-mono-tabular min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3.5 py-2 text-sm text-white focus:border-teal-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addAlarmTime(newTimeInput)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/15 px-4 py-2 text-sm font-semibold text-teal-300 hover:bg-teal-500/25 transition"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Agregar hora</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {alarmTimes.map((time) => (
                <div
                  key={time}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/70 pl-3.5 pr-1.5 py-1"
                >
                  <span className="font-mono-tabular text-sm font-semibold text-white">{time}</span>
                  {alarmTimes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAlarmTime(time)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-700 hover:text-rose-300"
                      aria-label={`Quitar alarma de las ${time}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Days of week */}
            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2">Días de la semana</span>
              <div className="grid grid-cols-7 gap-1.5">
                {DAY_LABELS.map((label, idx) => {
                  const selected = daysOfWeek.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`min-h-[44px] rounded-xl border text-xs font-semibold transition ${
                        selected
                          ? 'border-teal-400/60 bg-teal-500/20 text-teal-200'
                          : 'border-slate-800 bg-[#090D16] text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Alarm tone selector */}
            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2">Tono de alarma</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.keys(ALARM_TONE_LABELS) as AlarmTone[]).map((toneKey) => {
                  const active = alarmTone === toneKey;
                  const meta = ALARM_TONE_LABELS[toneKey];
                  return (
                    <div
                      key={toneKey}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                        active
                          ? 'border-teal-500/50 bg-teal-500/10'
                          : 'border-slate-800 bg-[#090D16]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setAlarmTone(toneKey)}
                        className="flex-1 text-left min-h-[36px] px-1"
                      >
                        <p className={`text-sm font-semibold ${active ? 'text-teal-200' : 'text-slate-200'}`}>
                          {meta.name}
                        </p>
                        <p className="text-xs text-slate-400">{meta.description}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => previewAlarmTone(toneKey)}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/80 text-slate-300 hover:text-teal-300 transition shrink-0"
                        aria-label={`Escuchar tono ${meta.name}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 4: Inventory / Stock Control */}
          <div className="border-t border-slate-800/80 pt-5 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Inventario disponible y aviso de compra
              </h3>
              <p className="text-xs text-slate-400">
                Descontamos automáticamente cada toma confirmada y te avisamos antes de que se termine.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="med-stock" className="block text-sm font-semibold text-slate-200 mb-1.5">
                  Cantidad disponible hoy ({unit})
                </label>
                <input
                  id="med-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={stockCount}
                  onChange={(e) => setStockCount(Number(e.target.value))}
                  className="font-mono-tabular w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-teal-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="med-threshold" className="block text-sm font-semibold text-slate-200 mb-1.5">
                  Avisarme cuando queden ({unit})
                </label>
                <input
                  id="med-threshold"
                  type="number"
                  min="1"
                  step="1"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                  className="font-mono-tabular w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-teal-400 focus:outline-none"
                />
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Con tu horario actual ({alarmTimes.length} {alarmTimes.length === 1 ? 'toma' : 'tomas'} al día), este inventario alcanza aproximadamente para{' '}
              <strong className="font-mono-tabular text-teal-300">{estimatedDays} días</strong>.
            </p>
          </div>
        </form>

        {/* Footer Sticky Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 bg-[#0B101B] px-5 py-4 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="med-form"
            className="min-h-[44px] rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/15 hover:bg-teal-300 transition"
          >
            {isEditing ? 'Guardar cambios' : 'Guardar medicamento'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
