// Settings are stored as JSON in localStorage. Storage can be unavailable (private
// windows, blocked site data), so reads and writes never throw: a setting falls back
// to its default instead.
export function readStoredSetting(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function writeStoredSetting(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`[writeStoredSetting] Failed to save ${key}:`, error);
  }
}
