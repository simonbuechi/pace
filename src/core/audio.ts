import type { SoundId, SoundOption } from '../types';

/**
 * All 14 bundled sound cues sorted from soft/subtle to loud/shrill, with Mute last.
 * Audio files live in public/sounds/*.wav (ported from pace-android).
 */
export const APP_SOUNDS: SoundOption[] = [
  { id: 'raindrop', name: 'Raindrop', description: 'Subtle & calm' },
  { id: 'marimba_pop', name: 'Marimba Pop', description: 'Soft & woody' },
  { id: 'soft_harp', name: 'Soft Harp', description: 'Warm & airy' },
  { id: 'gentle_chime', name: 'Gentle Chime', description: 'Light & melodic' },
  { id: 'singing_bowl', name: 'Singing Bowl', description: 'Deep & meditative' },
  { id: 'zen_gong', name: 'Zen Gong', description: 'Rich & resonant' },
  { id: 'temple_bell', name: 'Temple Bell', description: 'Clear & bright' },
  { id: 'digital_pulse', name: 'Digital Pulse', description: 'Rhythmic & modern' },
  { id: 'beep', name: 'Digital Beep', description: 'Crisp & electronic' },
  { id: 'classic_alarm', name: 'Classic Alarm', description: 'Urgent & pulsing' },
  { id: 'twin_bell', name: 'Twin Bell', description: 'Ringing & metallic' },
  { id: 'high_chirp', name: 'High Chirp', description: 'Sharp & bright' },
  { id: 'gym_whistle', name: 'Gym Whistle', description: 'Shrill & piercing' },
  { id: 'buzzer_horn', name: 'Buzzer Horn', description: 'Loud & urgent' },
  { id: 'none', name: 'Mute', description: 'Silent' },
];

const SOUND_FILES: Record<Exclude<SoundId, 'none'>, string> = {
  raindrop: '/sounds/raindrop.wav',
  marimba_pop: '/sounds/marimba_pop.wav',
  soft_harp: '/sounds/soft_harp.wav',
  gentle_chime: '/sounds/gentle_chime.wav',
  singing_bowl: '/sounds/singing_bowl.wav',
  zen_gong: '/sounds/zen_gong.wav',
  temple_bell: '/sounds/temple_bell.wav',
  digital_pulse: '/sounds/digital_pulse.wav',
  beep: '/sounds/beep.wav',
  classic_alarm: '/sounds/classic_alarm.wav',
  twin_bell: '/sounds/twin_bell.wav',
  high_chirp: '/sounds/high_chirp.wav',
  gym_whistle: '/sounds/gym_whistle.wav',
  buzzer_horn: '/sounds/buzzer_horn.wav',
};

const REPEAT_SPACING_SEC: Record<SoundId, number> = {
  raindrop: 0.35,
  marimba_pop: 0.35,
  beep: 0.28,
  digital_pulse: 0.28,
  high_chirp: 0.28,
  temple_bell: 0.5,
  gentle_chime: 0.5,
  singing_bowl: 0.7,
  zen_gong: 0.7,
  soft_harp: 0.7,
  classic_alarm: 0.65,
  twin_bell: 0.65,
  gym_whistle: 0.65,
  buzzer_horn: 0.65,
  none: 0.32,
};

class AudioController {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private loadingPromises = new Map<string, Promise<AudioBuffer | null>>();

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        this.ctx = new AudioCtxClass();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private async loadBuffer(id: Exclude<SoundId, 'none'>): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(id);
    if (cached) return cached;

    const existingPromise = this.loadingPromises.get(id);
    if (existingPromise) return existingPromise;

    const ctx = this.getAudioContext();
    if (!ctx || typeof fetch !== 'function') return null;

    const promise = fetch(SOUND_FILES[id])
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
      .then((decoded) => {
        if (decoded) {
          this.bufferCache.set(id, decoded);
        }
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.loadingPromises.delete(id);
      });

    this.loadingPromises.set(id, promise);
    return promise;
  }

  private playBuffer(buffer: AudioBuffer, volume: number, startOffset = 0): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    const clampedVol = Math.max(0, Math.min(1, volume));
    gain.gain.setValueAtTime(clampedVol, ctx.currentTime + startOffset);

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(ctx.currentTime + startOffset);
  }

  /**
   * Standard synthesized fallback beep (used if .wav buffer cannot be decoded).
   */
  playStandardBeep(volume = 0.85, startOffset = 0): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.4, now);
    masterGain.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.7, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc1.connect(gain1);
    gain1.connect(masterGain);
    osc1.start(now);
    osc1.stop(now + 0.18);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1320, now + 0.14);
    gain2.gain.setValueAtTime(0, now + 0.14);
    gain2.gain.linearRampToValueAtTime(0.85, now + 0.16);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc2.connect(gain2);
    gain2.connect(masterGain);
    osc2.start(now + 0.14);
    osc2.stop(now + 0.45);
  }

  /**
   * Short, crisp countdown beep played during the final N seconds of an interval.
   */
  playCountdownBeep(volume = 0.85): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const cached = this.bufferCache.get('beep');
    if (cached) {
      this.playBuffer(cached, volume * 0.75, 0);
      return;
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume * 0.3, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Plays the dedicated Zen Gong completion sound when a session finishes.
   */
  playCompletionSound(volume = 0.85): void {
    this.playSound('zen_gong', volume, 1);
  }

  /**
   * Router to play any bundled sound cue by soundId with optional repetition (1–5 times).
   */
  playSound(id: SoundId, volume = 0.85, repeat = 1): void {
    if (id === 'none') return;

    const count = Math.max(1, Math.min(5, Math.round(repeat)));
    const spacing = REPEAT_SPACING_SEC[id] ?? 0.5;
    const resolvedId: Exclude<SoundId, 'none'> = id in SOUND_FILES ? id : 'beep';

    const cached = this.bufferCache.get(resolvedId);
    if (cached) {
      for (let i = 0; i < count; i++) {
        this.playBuffer(cached, volume, i * spacing);
      }
      return;
    }

    // Load asynchronously on first use; fall back to synthesized beep if fetch/decode fails
    void this.loadBuffer(resolvedId).then((buffer) => {
      if (buffer) {
        for (let i = 0; i < count; i++) {
          this.playBuffer(buffer, volume, i * spacing);
        }
      } else {
        for (let i = 0; i < count; i++) {
          this.playStandardBeep(volume, i * spacing);
        }
      }
    });
  }
}

export const audioController = new AudioController();
