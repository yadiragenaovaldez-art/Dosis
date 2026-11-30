import React, {useState} from 'react';
import {Bell, BellOff, BellRing, Edit3, PackagePlus, Plus, Trash2} from 'lucide-react';
import {Medication} from '../types/medication';
import {ALARM_TONE_LABELS, DAY_LABELS, getStockStatus} from '../utils/schedule';
import {MedicationImage} from './MedicationImage';

interface MedicineCabinetViewProps {
  medications: Medication[];
  onAddMedication: () => void;
  onEditMedication: (med: Medication) => void;
  onDeleteMedication: (id: string) => void;
  onToggleAlarm: (id: string) => void;
  onSimulateAlarm: (med: Medication, time: string) => void;
  onOpenRestock: (med: Medication) => void;
}

export const MedicineCabinetView: React.FC<MedicineCabinetViewProps> = ({
  medications,
  onAddMedication,
  onEditMedication,
  onDeleteMedication,
  onToggleAlarm,
  onSimulateAlarm,
  onOpenRestock,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Botiquín de recetas</h2>
          <p className="text-sm text-slate-400">
            Administra la foto, dosis, horarios y tono de alarma para cada medicamento.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddMedication}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-300 transition whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Agregar medicamento</span>
        </button>
      </div>

      {medications.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-[#111827] p-10 text-center">
          <h3 className="font-display text-lg font-bold text-white">Tu botiquín está vacío</h3>
          <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
            Toma una foto de tu receta o caja de medicamento y configura sus alarmas diarias.
          </p>
          <button
            type="button"
            onClick={onAddMedication}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-300 transition"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Agregar primer medicamento</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {medications.map((med) => {
            const stockState = getStockStatus(med);
            const isConfirmingDelete = confirmDeleteId === med.id;

            return (
              <article
                key={med.id}
                className="flex flex-col rounded-3xl border border-slate-800 bg-[#111827] overflow-hidden"
              >
                {/* Medication Photo */}
                <div className="relative aspect-[4/3] bg-slate-900">
                  <MedicationImage
                    src={med.photoUrl}
                    alt={`Foto de ${med.name}`}
                    className="h-full w-full"
                    overlayGradient
                  />
                  <div className="absolute top-3 right-3">
                    <button
                      type="button"
                      onClick={() => onToggleAlarm(med.id)}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition ${
                        med.alarmEnabled
                          ? 'border-teal-400/40 bg-[#090D16]/75 text-teal-300'
                          : 'border-slate-700 bg-[#090D16]/80 text-slate-400'
                      }`}
                    >
                      {med.alarmEnabled ? (
                        <>
                          <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Activa</span>
                        </>
                      ) : (
                        <>
                          <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pausada</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <p className="font-display text-lg font-bold text-white truncate">{med.name}</p>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex-1 flex flex-col justify-between p-5 gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                      <span className="font-semibold text-teal-300">{med.dosageLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ALARM_TONE_LABELS[med.alarmTone].name}</span>
                    </div>

                    {med.prescriptionNote && (
                      <p className="text-xs leading-relaxed text-slate-400 line-clamp-2">
                        {med.prescriptionNote}
                      </p>
                    )}

                    {/* Alarm times & active days */}
                    <div className="border-t border-slate-800/80 pt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Horarios</span>
                        <span className="font-mono-tabular font-semibold text-white">
                          {med.alarmTimes.join(' · ')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Días</span>
                        <span className="text-slate-300">
                          {med.daysOfWeek.length === 7
                            ? 'Todos los días'
                            : med.daysOfWeek.map((d) => DAY_LABELS[d]).join(' ')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Disponible</span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            stockState === 'empty'
                              ? 'text-rose-300'
                              : stockState === 'low'
                              ? 'text-amber-300'
                              : 'text-slate-200'
                          }`}
                        >
                          {med.stockCount} {med.unit}
                          {stockState === 'low' && ' (Por agotarse)'}
                          {stockState === 'empty' && ' (Agotado)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  {isConfirmingDelete ? (
                    <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
                      <span className="text-xs text-rose-300 font-medium">¿Eliminar receta?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] rounded-xl border border-slate-700 px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMedication(med.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] rounded-xl bg-rose-500 px-3 text-xs font-bold text-white hover:bg-rose-400"
                        >
                          Sí, eliminar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                      <button
                        type="button"
                        onClick={() => onSimulateAlarm(med, med.alarmTimes[0] || '08:00')}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-500/35 bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-300 hover:bg-teal-500/20 transition"
                      >
                        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Probar alarma</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRestock(med)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:text-amber-300 hover:bg-slate-800 transition"
                        aria-label={`Reponer inventario de ${med.name}`}
                      >
                        <PackagePlus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditMedication(med)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800 transition"
                        aria-label={`Editar ${med.name}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(med.id)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/60 text-slate-400 hover:text-rose-300 hover:bg-slate-800 transition"
                        aria-label={`Eliminar ${med.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
