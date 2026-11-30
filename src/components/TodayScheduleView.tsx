import React from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  Check,
  Clock,
  PackagePlus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {motion} from 'motion/react';
import {Medication, ScheduledDoseItem} from '../types/medication';
import {
  formatRelativeTimeDelta,
  formatSpanishDateHeader,
  formatTime12h,
  getNextDoseItem,
  getStockStatus,
} from '../utils/schedule';
import {MedicationImage} from './MedicationImage';

interface TodayScheduleViewProps {
  medications: Medication[];
  todayItems: ScheduledDoseItem[];
  notificationsEnabled: boolean;
  onEnableNotifications: () => void;
  onTakeDose: (item: ScheduledDoseItem) => void;
  onUndoDose: (item: ScheduledDoseItem) => void;
  onSimulateAlarm: (med: Medication, time: string) => void;
  onOpenRestock: (med: Medication) => void;
  onOpenAddModal: () => void;
}

export const TodayScheduleView: React.FC<TodayScheduleViewProps> = ({
  medications,
  todayItems,
  notificationsEnabled,
  onEnableNotifications,
  onTakeDose,
  onUndoDose,
  onSimulateAlarm,
  onOpenRestock,
  onOpenAddModal,
}) => {
  const takenCount = todayItems.filter((i) => i.status === 'taken').length;
  const totalCount = todayItems.length;
  const progressPct = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;
  const nextDose = getNextDoseItem(todayItems);

  const lowStockMeds = medications.filter((m) => getStockStatus(m) !== 'ok');

  // SVG progress ring geometry
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (progressPct / 100) * circumference;

  return (
    <div className="space-y-8">
      {/* Top Notification Opt-in Banner (only if browser supports it and not yet enabled) */}
      {typeof window !== 'undefined' && 'Notification' in window && !notificationsEnabled && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-teal-500/25 bg-[#111827] px-5 py-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/12 text-teal-300 shrink-0">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Activa las notificaciones del teléfono</p>
              <p className="text-xs text-slate-400">
                Recibe alertas con la foto y dosis exacta incluso si cambias de pantalla.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onEnableNotifications}
            className="min-h-[44px] rounded-xl bg-teal-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-teal-300 whitespace-nowrap shrink-0"
          >
            Permitir alertas
          </button>
        </div>
      )}

      {/* Hero Split: Next Dose Anchor + Daily Adherence & Refill Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Dominant Focal Anchor: Next Upcoming Dose */}
        <div className="lg:col-span-7 flex flex-col">
          {nextDose ? (
            <motion.section
              initial={{opacity: 0, y: 10}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
              aria-labelledby="next-dose-heading"
              className="flex-1 flex flex-col justify-between rounded-3xl border border-slate-800 bg-[#111827] overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] items-stretch flex-1">
                <div className="relative min-h-[190px] sm:min-h-full bg-slate-900">
                  <MedicationImage
                    src={nextDose.medication.photoUrl}
                    alt={`Foto de ${nextDose.medication.name}`}
                    className="h-full w-full"
                    overlayGradient
                  />
                  <div className="absolute bottom-3 left-3 right-3 sm:hidden">
                    <span className="font-mono-tabular text-xs font-semibold text-teal-300">
                      {nextDose.scheduledTime} · {formatRelativeTimeDelta(nextDose.scheduledTime)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col justify-between p-5 sm:p-6 gap-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300">
                      <span className="font-semibold">Próxima toma</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {nextDose.scheduledTime} ({formatTime12h(nextDose.scheduledTime)})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTimeDelta(nextDose.scheduledTime)}</span>
                    </div>

                    <h2
                      id="next-dose-heading"
                      className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
                    >
                      {nextDose.medication.name}
                    </h2>

                    <p className="mt-1.5 text-base font-semibold text-teal-200">
                      {nextDose.medication.dosageLabel}
                    </p>

                    {nextDose.medication.prescriptionNote && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-400">
                        {nextDose.medication.prescriptionNote}
                      </p>
                    )}

                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                      <span>Disponible:</span>
                      <span
                        className={`font-mono-tabular font-semibold ${
                          getStockStatus(nextDose.medication) === 'ok'
                            ? 'text-slate-200'
                            : 'text-amber-300'
                        }`}
                      >
                        {nextDose.medication.stockCount} {nextDose.medication.unit}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onTakeDose(nextDose)}
                      className="flex-1 min-w-[160px] min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 transition active:scale-[0.98] hover:bg-teal-300"
                    >
                      <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                      <span>Marcar como tomada</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSimulateAlarm(nextDose.medication, nextDose.scheduledTime)}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-800/70 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
                    >
                      <BellRing className="h-4 w-4 text-teal-300" aria-hidden="true" />
                      <span>Probar alarma</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.section>
          ) : (
            <section className="flex-1 flex flex-col justify-center rounded-3xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
              <p className="text-xs font-medium text-teal-300 capitalize">
                {formatSpanishDateHeader()}
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
                {totalCount > 0
                  ? 'Todas tus dosis de hoy están completadas'
                  : 'Agrega tu primer medicamento'}
              </h2>
              <p className="mt-2 text-sm text-slate-400 max-w-md">
                {totalCount > 0
                  ? 'Has cumplido con tu horario programado para hoy. Tus alarmas seguirán activas para la siguiente jornada.'
                  : 'Sube una foto de tu medicina, define los horarios de tu receta y controla cuántas unidades te quedan.'}
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-teal-300 transition"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Agregar medicamento</span>
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Adherence Ring + Low Stock Alerts */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Daily Progress Card */}
          <div className="rounded-3xl border border-slate-800 bg-[#111827] p-5 sm:p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400 capitalize">{formatSpanishDateHeader()}</p>
              <h3 className="mt-1 font-display text-lg font-bold text-white">Progreso del día</h3>
              <p className="mt-2 font-mono-tabular text-2xl font-bold text-white">
                {takenCount} <span className="text-sm font-normal text-slate-400">de {totalCount} tomas</span>
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {totalCount === 0
                  ? 'Sin tomas programadas para hoy'
                  : takenCount === totalCount
                  ? 'Cumplimiento diario completo'
                  : `Faltan ${totalCount - takenCount} por registrar`}
              </p>
            </div>

            <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="7"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#2DD4BF"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <span className="font-mono-tabular absolute text-sm font-bold text-white">
                {progressPct}%
              </span>
            </div>
          </div>

          {/* Low Stock Alerts Card */}
          <div className="flex-1 rounded-3xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle
                  className={`h-4 w-4 ${lowStockMeds.length > 0 ? 'text-amber-400' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span>Avisos de inventario</span>
              </h3>
              <span className="font-mono-tabular text-xs text-slate-400">
                {lowStockMeds.length} {lowStockMeds.length === 1 ? 'aviso' : 'avisos'}
              </span>
            </div>

            {lowStockMeds.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">
                Todos tus medicamentos tienen suficiente reserva disponible.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-800/80">
                {lowStockMeds.map((med) => {
                  const status = getStockStatus(med);
                  return (
                    <li key={med.id} className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{med.name}</p>
                        <p
                          className={`text-xs font-medium ${
                            status === 'empty' ? 'text-rose-300' : 'text-amber-300'
                          }`}
                        >
                          {status === 'empty'
                            ? 'Sin unidades disponibles · Comprar hoy'
                            : `Quedan ${med.stockCount} ${med.unit} · Por agotarse`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenRestock(med)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition whitespace-nowrap shrink-0"
                      >
                        <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reponer</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Chronological Today's Dose Timeline */}
      <section aria-labelledby="timeline-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="timeline-heading" className="font-display text-xl font-bold text-white">
              Horario de hoy
            </h2>
            <p className="text-xs text-slate-400">
              Cada recordatorio muestra la foto de tu receta, la dosis y la hora exacta
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700/80 bg-[#111827] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-teal-500/40 hover:text-white transition whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-teal-400" aria-hidden="true" />
            <span>Nueva receta</span>
          </button>
        </div>

        {todayItems.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-[#111827] p-8 text-center">
            <p className="text-sm text-slate-400">
              No tienes tomas programadas para hoy. Agrega un medicamento o revisa los días configurados.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-800 bg-[#111827] divide-y divide-slate-800/80 overflow-hidden">
            {todayItems.map((item) => {
              const isTaken = item.status === 'taken';
              const isSkipped = item.status === 'skipped';
              const isOverdue = item.status === 'overdue';
              const stockState = getStockStatus(item.medication);

              return (
                <div
                  key={item.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-6 sm:py-4 transition hover:bg-slate-800/25"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Time column */}
                    <div className="w-16 shrink-0">
                      <p className="font-mono-tabular text-base font-bold text-white">
                        {item.scheduledTime}
                      </p>
                      <p className="text-[11px] text-slate-400">{formatTime12h(item.scheduledTime)}</p>
                    </div>

                    {/* Medication Photo Thumbnail */}
                    <div className="h-14 w-16 rounded-2xl border border-slate-700/70 overflow-hidden shrink-0">
                      <MedicationImage
                        src={item.medication.photoUrl}
                        alt={item.medication.name}
                        className="h-full w-full"
                      />
                    </div>

                    {/* Medication Details (Zero-Pill clean unboxed metadata) */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3
                          className={`font-display text-base font-bold truncate ${
                            isTaken ? 'text-slate-400 line-through' : 'text-white'
                          }`}
                        >
                          {item.medication.name}
                        </h3>
                        {!item.medication.alarmEnabled && (
                          <BellOff className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-label="Alarma pausada" />
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                        <span className="text-slate-200 font-medium">{item.medication.dosageLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            stockState === 'ok'
                              ? 'text-slate-400'
                              : stockState === 'low'
                              ? 'text-amber-300 font-medium'
                              : 'text-rose-300 font-medium'
                          }
                        >
                          Quedan {item.medication.stockCount} {item.medication.unit}
                        </span>
                        {isOverdue && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              Atrasada
                            </span>
                          </>
                        )}
                        {isTaken && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-teal-300 font-semibold">Tomada</span>
                          </>
                        )}
                        {isSkipped && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-500 font-medium">Omitida</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center justify-end gap-2 shrink-0 pl-20 sm:pl-0">
                    {isTaken || isSkipped ? (
                      <button
                        type="button"
                        onClick={() => onUndoDose(item)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Deshacer</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSimulateAlarm(item.medication, item.scheduledTime)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/50 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition"
                          aria-label={`Probar alarma de ${item.medication.name}`}
                        >
                          <BellRing className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                          <span className="hidden sm:inline">Probar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onTakeDose(item)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 transition active:scale-[0.98]"
                        >
                          <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                          <span>Tomar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
