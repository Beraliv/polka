type WakeLockSentinelLike = { release: () => Promise<void> };
type WakeLockNavigator = {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
};

// Keeps the screen on while a word is changing, so a hands-free reader isn't
// interrupted by the screen dimming. Best effort: browsers without the API, and
// requests refused by the system, leave the screen to its normal timeout.
export function createWakeLock() {
  let sentinel: WakeLockSentinelLike | null = null;

  async function request(): Promise<void> {
    const wakeLockApi = (navigator as WakeLockNavigator).wakeLock;
    if (!wakeLockApi || sentinel) {
      return;
    }
    try {
      sentinel = await wakeLockApi.request('screen');
    } catch {
      sentinel = null;
    }
  }

  async function release(): Promise<void> {
    const held = sentinel;
    sentinel = null;
    await held?.release().catch(() => undefined);
  }

  return { request, release };
}
