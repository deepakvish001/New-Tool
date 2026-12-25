/** Shared helpers for the timer tools: beeps, a tick source that keeps running in background tabs, wake lock. */
export function createBeeper() {
  let ac: AudioContext | null = null;
  return {
    /** Call from a click handler: browsers only allow sound after a user gesture. */
    unlock() {
      try {
        ac ??= new AudioContext();
        if (ac.state === 'suspended') void ac.resume();
      } catch {
        ac = null;
      }
    },
    beep(freq = 880, seconds = 0.15, volume = 0.25) {
      if (!ac || ac.state === 'closed') return;
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    },
    close() {
      if (ac && ac.state !== 'closed') void ac.close();
      ac = null;
    },
  };
}

/** Calls fn every ms. A small worker is used because page timers are slowed down in background tabs. */
export function ticker(ms: number, fn: () => void): () => void {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${Number(ms)})`], { type: 'text/javascript' }));
    const w = new Worker(url);
    let fallback: ReturnType<typeof setInterval> | undefined;
    w.onmessage = fn;
    w.onerror = () => {
      fallback ??= setInterval(fn, ms);
    };
    return () => {
      w.terminate();
      clearInterval(fallback);
      URL.revokeObjectURL(url);
    };
  } catch {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  }
}

/** Keep the screen on while a timer runs (ignored where unsupported). */
export function wakeLock() {
  let lock: { release(): Promise<void> } | null = null;
  let wanted = false;
  const request = async () => {
    try {
      const l = await (navigator as any).wakeLock?.request('screen');
      if (!wanted) await l?.release();
      else lock = l ?? null;
    } catch {
      lock = null;
    }
  };
  // Browsers drop the lock when the tab is hidden, so ask again when it is shown.
  const again = () => {
    if (wanted && document.visibilityState === 'visible') void request();
  };
  return {
    async on() {
      if (!wanted) document.addEventListener('visibilitychange', again);
      wanted = true;
      await request();
    },
    off() {
      wanted = false;
      document.removeEventListener('visibilitychange', again);
      lock?.release().catch(() => {});
      lock = null;
    },
  };
}
export const clock = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  const hrs = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return hrs ? `${hrs}:${String(mm).padStart(2, '0')}:${ss}` : `${String(mm).padStart(2, '0')}:${ss}`;
};
