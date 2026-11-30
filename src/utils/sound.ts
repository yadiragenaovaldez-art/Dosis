import {AlarmTone, Medication} from '../types/medication';

let activeInterval: number | null = null;
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playToneSequence(tone: AlarmTone) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const triggerNote = (freq: number, startOffset: number, duration: number, type: OscillatorType, gainPeak: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (tone === 'pulso') {
    triggerNote(523.25, 0, 0.25, 'sine', 0.18);
    triggerNote(659.25, 0.22, 0.3, 'sine', 0.18);
    triggerNote(783.99, 0.45, 0.45, 'sine', 0.16);
  } else if (tone === 'campana') {
    triggerNote(880, 0, 0.5, 'triangle', 0.2);
    triggerNote(1174.66, 0.28, 0.65, 'triangle', 0.16);
  } else if (tone === 'cristal') {
    triggerNote(987.77, 0, 0.22, 'sine', 0.14);
    triggerNote(1318.51, 0.18, 0.22, 'sine', 0.14);
    triggerNote(1567.98, 0.36, 0.4, 'sine', 0.14);
  } else {
    // urgente
    triggerNote(740, 0, 0.16, 'square', 0.1);
    triggerNote(987.77, 0.2, 0.16, 'square', 0.1);
    triggerNote(740, 0.4, 0.16, 'square', 0.1);
    triggerNote(987.77, 0.6, 0.22, 'square', 0.1);
  }
}

export function previewAlarmTone(tone: AlarmTone) {
  playToneSequence(tone);
}

export function playConfirmationChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [587.33, 880];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.1);
    gain.gain.setValueAtTime(0.001, now + idx * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.1 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.1);
    osc.stop(now + idx * 0.1 + 0.3);
  });
}

export function startAlarmLoop(tone: AlarmTone, soundEnabled: boolean, vibrationEnabled: boolean) {
  stopAlarmLoop();
  if (soundEnabled) {
    playToneSequence(tone);
  }
  if (vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([260, 140, 260]);
    } catch {
      // Ignore vibration restrictions
    }
  }
  activeInterval = window.setInterval(() => {
    if (soundEnabled) {
      playToneSequence(tone);
    }
    if (vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([220, 120, 220]);
      } catch {
        // Ignore
      }
    }
  }, 3200);
}

export function stopAlarmLoop() {
  if (activeInterval !== null) {
    window.clearInterval(activeInterval);
    activeInterval = null;
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore
    }
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendMedicationNotification(med: Medication, time: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const title = `Hora de tomar ${med.name}`;
    const body = `Dosis: ${med.dosageLabel} · Programada a las ${time}. Quedan ${med.stockCount} ${med.unit}.`;
    const notification = new Notification(title, {
      body,
      icon: med.photoUrl || '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `dosis-${med.id}-${time}`,
      requireInteraction: true,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // Fallback gracefully if browser blocks notification constructor
  }
}
