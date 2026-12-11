let audioCtx: AudioContext | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let activeUtteranceId = 0;

export const SOS_VOICE_SCRIPT =
  'Emergency! Emergency! This is an SOS alert. Immediate assistance is required. Please respond immediately.';

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function warmUpVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const load = () => {
      cachedVoices = window.speechSynthesis.getVoices();
    };
    load();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', load);
    } else {
      window.speechSynthesis.onvoiceschanged = load;
    }
  } catch {
    // Ignore unsupported environments
  }
}

function selectPreferredEnglishFemaleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = englishVoices.length ? englishVoices : voices;

  const preferredFemaleKeywords = [
    'google us english',
    'google uk english female',
    'samantha',
    'aria',
    'jenny',
    'zira',
    'victoria',
    'karen',
    'moira',
    'serena',
    'tessa',
    'veena',
    'fiona',
    'ava',
    'allison',
    'susan',
    'female',
    'natural',
  ];

  for (const kw of preferredFemaleKeywords) {
    const match = pool.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }

  return pool.find((v) => v.localService) || pool[0] || null;
}

export function playTone(
  freq: number,
  durationSec: number,
  volume = 0.045,
  type: OscillatorType = 'sine',
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // Ignore autoplay blocks
  }
}

export function playAlertChime(silent: boolean): void {
  if (silent) return;
  playTone(620, 0.16, 0.05, 'triangle');
  setTimeout(() => playTone(820, 0.22, 0.05, 'triangle'), 150);
}

export function playHapticBuzz(silent: boolean): void {
  if (!silent) {
    playTone(780, 0.11, 0.035, 'sine');
  }
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([160, 70, 160]);
    }
  } catch {
    // Vibration unavailable on desktop
  }
}

export function cancelEmergencyVoice(): void {
  activeUtteranceId += 1;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export interface SpeakVoiceCallbacks {
  onStart?: (voiceName: string) => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function speakEmergencyAnnouncement(
  silent: boolean,
  callbacks: SpeakVoiceCallbacks = {},
  forceReplay = false,
): boolean {
  if (silent || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  // Prevent duplicate overlapping speech announcements on automated triggers
  if (!forceReplay && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    return false;
  }

  try {
    if (forceReplay) {
      window.speechSynthesis.cancel();
    }
    const myId = ++activeUtteranceId;
    const utterance = new SpeechSynthesisUtterance(SOS_VOICE_SCRIPT);
    const chosenVoice = selectPreferredEnglishFemaleVoice();

    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else {
      utterance.lang = 'en-US';
    }

    utterance.rate = 0.98;
    utterance.pitch = 1.04;
    utterance.volume = 1.0;

    let settled = false;
    const finish = (errored = false) => {
      if (settled || myId !== activeUtteranceId) return;
      settled = true;
      if (errored) {
        callbacks.onError?.();
      } else {
        callbacks.onEnd?.();
      }
    };

    const safetyTimeout = window.setTimeout(() => finish(false), 9500);

    utterance.onstart = () => {
      if (myId !== activeUtteranceId) return;
      callbacks.onStart?.(chosenVoice?.name || 'System English Voice');
    };

    utterance.onend = () => {
      window.clearTimeout(safetyTimeout);
      finish(false);
    };

    utterance.onerror = () => {
      window.clearTimeout(safetyTimeout);
      finish(true);
    };

    if (forceReplay) {
      window.setTimeout(() => {
        if (myId === activeUtteranceId) {
          window.speechSynthesis.speak(utterance);
        }
      }, 45);
    } else {
      window.speechSynthesis.speak(utterance);
    }
    callbacks.onStart?.(chosenVoice?.name || 'System English Voice');
    return true;
  } catch {
    callbacks.onError?.();
    return false;
  }
}
