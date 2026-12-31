import { describe, it, expect, vi, beforeEach } from 'vitest';
import { APP_SOUNDS, audioController } from '../core/audio';

describe('AudioController bundled sounds & fallback synth', () => {
  beforeEach(() => {
    const mockOscillator = {
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };

    const mockGain = {
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };

    class MockAudioContext {
      currentTime = 100;
      state = 'running';
      destination = {};
      createOscillator = vi.fn(() => ({ ...mockOscillator }));
      createGain = vi.fn(() => ({ ...mockGain }));
      createBufferSource = vi.fn(() => ({
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(),
      }));
      decodeAudioData = vi.fn().mockRejectedValue(new Error('not supported in test'));
      resume = vi.fn().mockResolvedValue(undefined);
    }

    // @ts-expect-error Mocking window.AudioContext
    window.AudioContext = MockAudioContext;
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false }) as unknown as typeof fetch;
  });

  it('exposes all 14 sounds plus Mute option', () => {
    expect(APP_SOUNDS).toHaveLength(15);
    expect(APP_SOUNDS.some((s) => s.id === 'raindrop')).toBe(true);
    expect(APP_SOUNDS.some((s) => s.id === 'zen_gong')).toBe(true);
    expect(APP_SOUNDS.some((s) => s.id === 'buzzer_horn')).toBe(true);
    expect(APP_SOUNDS[APP_SOUNDS.length - 1].id).toBe('none');
  });

  it('plays standard synthesized fallback beep without errors', () => {
    expect(() => audioController.playStandardBeep(0.8)).not.toThrow();
  });

  it('is silent when soundId is none', () => {
    const beepSpy = vi.spyOn(audioController, 'playStandardBeep');
    audioController.playSound('none', 0.8, 3);
    expect(beepSpy).not.toHaveBeenCalled();
    beepSpy.mockRestore();
  });

  it('repeats playSound fallback between 1 and 5 times and clamps out-of-range counts', async () => {
    const beepSpy = vi.spyOn(audioController, 'playStandardBeep');
    audioController.playSound('beep', 0.8, 3);
    await new Promise((r) => setTimeout(r, 15));
    expect(beepSpy).toHaveBeenCalledTimes(3);

    beepSpy.mockClear();
    audioController.playSound('beep', 0.8, 10);
    await new Promise((r) => setTimeout(r, 15));
    expect(beepSpy).toHaveBeenCalledTimes(5);
    beepSpy.mockRestore();
  });

  it('plays short countdown beep and zen_gong completion sound without errors', () => {
    expect(() => audioController.playCountdownBeep(0.8)).not.toThrow();
    expect(() => audioController.playCompletionSound(0.9)).not.toThrow();
  });
});
