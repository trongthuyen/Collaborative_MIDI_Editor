import {
  PLAYBACK_BASE_FREQUENCY_HZ,
  PLAYBACK_NOTE_DURATION_SECONDS,
  PLAYBACK_TRACK_FREQUENCY_STEP_HZ,
} from '../constants/playback';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioContextCtor();
  }
  return sharedAudioContext;
}

export function trackToFrequency(track: number): number {
  return PLAYBACK_BASE_FREQUENCY_HZ + (track - 1) * PLAYBACK_TRACK_FREQUENCY_STEP_HZ;
}

export function playNotePreview(track: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = trackToFrequency(track);

  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.15, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + PLAYBACK_NOTE_DURATION_SECONDS);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + PLAYBACK_NOTE_DURATION_SECONDS);
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}
