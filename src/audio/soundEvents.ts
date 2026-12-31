export type SoundCue = 'card' | 'envido' | 'truco' | 'call' | 'hand' | 'match' | 'reset';

export interface SoundManager {
  playCue: (cue: SoundCue) => void;
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
}

let muted = false;
let lastCue: SoundCue | null = null;

export const soundManager: SoundManager = {
  playCue(cue) {
    if (muted) return;
    lastCue = cue;
  },
  setMuted(value) {
    muted = value;
  },
  isMuted() {
    return muted;
  },
};

export function playCue(cue: SoundCue): void {
  soundManager.playCue(cue);
}

export function setMuted(value: boolean): void {
  soundManager.setMuted(value);
}

export function isMuted(): boolean {
  return soundManager.isMuted();
}

export function getLastCue(): SoundCue | null {
  return lastCue;
}
