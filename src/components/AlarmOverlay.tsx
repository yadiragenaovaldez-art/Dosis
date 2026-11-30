import React, {useState} from 'react';
import {AlertTriangle, BellRing, Check, Clock, Volume2, VolumeX, X} from 'lucide-react';
import {motion} from 'motion/react';
import {ActiveAlarm} from '../types/medication';
import {formatTime12h} from '../utils/schedule';
import {MedicationImage} from './MedicationImage';

interface AlarmOverlayProps {
  alarm: ActiveAlarm;
  snoozeMinutes: number;
  isSoundPlaying: boolean;
  onToggleSound: () => void;
  onTakeDose: () => void;
  onSnooze: () => void;
  onSkip: () => void;
}

export const AlarmOverlay: React.FC<AlarmOverlayProps> = ({
  alarm,
  snoozeMinutes,
  isSoundPlaying,
  onToggleSound,
  onTakeDose,
  onSnooze,
  onSkip,
}) => {
  const {medication, scheduledTime, isSimulation} = alarm;
  const [confirming, setConfirming] = useState(false);

  const projectedStock = Math.max(0, medication.stockCount - medication.doseAmount);
  const willBeLow = projectedStock <= medication.lowStockThreshold;

  const handleConfirmTake = () => {
    setConfirming(true);
    onTakeDose();
  };

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/92 backdrop-blur-xl p-4 sm:p-6 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-med-name"
      aria-describedby="alarm-med-dose"
    >
      <motion.div
        initial={{opacity: 0, scale: 0.96, y: 16}}
        animate={{opacity: 1, scale: 1, y: 0}}
        exit={{opacity: 0, scale: 0.96, y: 16}}
        transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
        className="relative w-full max-w-md rounded-3xl border border-teal-500/30 bg-[#111827] shadow-2xl overflow-hidden my-auto"
      >
        {/* Top bar inside alarm */}
        <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-3">
          <div className="flex items-center gap-2.5 text-teal-300">
            <motion.div
              animate={{scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85]}}
              transition={{repeat: Infinity, duration: 1.8, ease: 'easeInOut'}}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 border border-teal-500/30"
            >
              <BellRing className="h-4.5 w-4.5 text-teal-300" aria-hidden="true" />
            </motion.div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-teal-300">
                {isSimulation ? 'Vista previa de recordatorio' : 'Hora de tu medicamento'}
              </p>
              <p className="font-mono-tabular text-sm font-semibold text-slate-100">
                {scheduledTime} · {formatTime12h(scheduledTime)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-800/70 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            aria-label={isSoundPlaying ? 'Silenciar sonido de alarma' : 'Activar sonido de alarma'}
          >
            {isSoundPlaying ? <Volume2 className="h-5 w-5 text-teal-300" /> : <VolumeX className="h-5 w-5" />}
          </button>
        </div>

        {/* Large Medication Photo */}
        <div className="px-5 pt-1">
          <div className="relative overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900 aspect-[4/3]">
            <MedicationImage
              src={medication.photoUrl}
              alt={`Foto de ${medication.name}`}
              className="h-full w-full"
              overlayGradient
            />
            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-slate-300">Dosis indicada</p>
                <p id="alarm-med-dose" className="font-display text-xl font-bold text-white truncate">
                  {medication.dosageLabel}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-slate-300">Disponible</p>
                <p className="font-mono-tabular text-sm font-semibold text-teal-300">
                  {medication.stockCount} {medication.unit}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Medication Name & Prescription */}
        <div className="px-5 pt-4 pb-2">
          <h2 id="alarm-med-name" className="font-display text-2xl font-bold tracking-tight text-white">
            {medication.name}
          </h2>
          {medication.prescriptionNote && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              {medication.prescriptionNote}
            </p>
          )}

          {willBeLow && (
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {projectedStock === 0
                  ? 'Esta es tu última dosis disponible. Recuerda comprar más hoy.'
                  : `Después de esta toma te quedarán ${projectedStock} ${medication.unit}. Conviene reponer pronto.`}
              </span>
            </div>
          )}
        </div>

        {/* Thumb-friendly Primary Actions */}
        <div className="p-5 pt-3 space-y-2.5">
          <button
            type="button"
            disabled={confirming}
            onClick={handleConfirmTake}
            className="flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-teal-400 px-5 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-teal-500/20 transition active:scale-[0.98] hover:bg-teal-300 focus-visible:outline-2 focus-visible:outline-teal-300"
          >
            <Check className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
            <span>Ya me la tomé</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onSnooze}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-800/80 px-4 py-3 text-sm font-semibold text-slate-100 transition active:scale-[0.98] hover:bg-slate-800"
            >
              <Clock className="h-4 w-4 text-teal-300" aria-hidden="true" />
              <span>Posponer {snoozeMinutes} m</span>
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm font-medium text-slate-400 transition active:scale-[0.98] hover:bg-slate-800 hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Omitir toma</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
