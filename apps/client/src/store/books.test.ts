// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SMBConfigSummary } from '@polka/shared';

const fetchServerVersionMock = vi.fn();
const fetchSMBConfigMock = vi.fn();
const saveSMBConfigMock = vi.fn();
const deleteSMBConfigMock = vi.fn();

vi.mock('../lib/api', () => ({
  fetchServerVersion: () => fetchServerVersionMock(),
  fetchSMBConfig: (...args: unknown[]) => fetchSMBConfigMock(...args),
  saveSMBConfig: (...args: unknown[]) => saveSMBConfigMock(...args),
  deleteSMBConfig: (...args: unknown[]) => deleteSMBConfigMock(...args),
}));

const summary: SMBConfigSummary = {
  ip: '192.168.1.10',
  port: 445,
  username: 'reader',
  share: 'books',
};

let setItemSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  fetchServerVersionMock.mockReset();
  fetchSMBConfigMock.mockReset();
  saveSMBConfigMock.mockReset();
  deleteSMBConfigMock.mockReset();
  setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
});

afterEach(() => {
  vi.restoreAllMocks();
});

function calledWithSmbKey(spy: ReturnType<typeof vi.spyOn>): boolean {
  return spy.mock.calls.some(
    ([key]) => typeof key === 'string' && key.toLowerCase().includes('smb'),
  );
}

describe('BookStore SMB status', () => {
  it('loadSMBStatus fetches the config from the server and never touches localStorage', async () => {
    const { store, BookStore } = await import('./books.ts');
    fetchSMBConfigMock.mockResolvedValue(summary);

    await BookStore.loadSMBStatus();

    expect(store.smbStatus).toEqual(summary);
    expect(calledWithSmbKey(setItemSpy)).toBe(false);
  });

  it('saveSMBConfig sends the config to the server and stores only the returned summary', async () => {
    const { store, BookStore } = await import('./books.ts');
    saveSMBConfigMock.mockResolvedValue(summary);
    const config = {
      ip: summary.ip,
      username: summary.username,
      share: summary.share,
      password: 'secret',
    };

    await BookStore.saveSMBConfig(config);

    expect(saveSMBConfigMock).toHaveBeenCalledWith({ config });
    expect(store.smbStatus).toEqual(summary);
    expect(calledWithSmbKey(setItemSpy)).toBe(false);
  });

  it('deleteSMBConfig clears the server config and the local status without writing to localStorage', async () => {
    const { store, BookStore } = await import('./books.ts');
    fetchSMBConfigMock.mockResolvedValue(summary);
    deleteSMBConfigMock.mockResolvedValue(undefined);
    await BookStore.loadSMBStatus();
    expect(store.smbStatus).toEqual(summary);

    await BookStore.deleteSMBConfig();

    expect(deleteSMBConfigMock).toHaveBeenCalled();
    expect(store.smbStatus).toBeNull();
    expect(calledWithSmbKey(setItemSpy)).toBe(false);
  });
});

describe('legacy SMB localStorage cleanup', () => {
  it('purges the pre-fix polka:smb key on load', async () => {
    localStorage.setItem(
      'polka:smb',
      JSON.stringify({
        ip: '1.2.3.4',
        port: 445,
        username: 'x',
        password: 'secret',
        share: 'books',
      }),
    );

    await import('./books.ts');

    expect(localStorage.getItem('polka:smb')).toBeNull();
  });
});

describe('explanation language', () => {
  it('defaults to English', async () => {
    const { store } = await import('./books.ts');

    expect(store.explanationLanguage).toBe('en');
  });

  it('is saved and restored on the next load', async () => {
    const { BookStore } = await import('./books.ts');
    BookStore.saveExplanationLanguage('uk');
    vi.resetModules();

    const { store } = await import('./books.ts');

    expect(store.explanationLanguage).toBe('uk');
  });

  it('falls back to English for a stored language this version does not support', async () => {
    localStorage.setItem('polka:explanation-language', JSON.stringify('xx'));

    const { store } = await import('./books.ts');

    expect(store.explanationLanguage).toBe('en');
  });
});

describe('server version', () => {
  it('is fetched once and then kept', async () => {
    const { store, BookStore } = await import('./books.ts');
    fetchServerVersionMock.mockResolvedValue('0.7.0');

    await BookStore.loadServerVersion();
    await BookStore.loadServerVersion();

    expect(store.serverVersion).toBe('0.7.0');
    expect(fetchServerVersionMock).toHaveBeenCalledTimes(1);
  });

  it('is fetched again after a failed attempt', async () => {
    const { store, BookStore } = await import('./books.ts');
    fetchServerVersionMock.mockResolvedValueOnce(null).mockResolvedValueOnce('0.7.0');

    await BookStore.loadServerVersion();
    expect(store.serverVersion).toBeNull();
    await BookStore.loadServerVersion();

    expect(store.serverVersion).toBe('0.7.0');
  });

  it('is forgotten when the server URL changes, but not when it stays the same', async () => {
    const { store, BookStore } = await import('./books.ts');
    fetchServerVersionMock.mockResolvedValue('0.7.0');
    BookStore.saveServerUrl('http://first.test');
    await BookStore.loadServerVersion();

    BookStore.saveServerUrl('http://first.test/');
    expect(store.serverVersion).toBe('0.7.0');
    BookStore.saveServerUrl('http://second.test');

    expect(store.serverVersion).toBeUndefined();
  });

  it('ignores an answer from a server that is no longer the configured one', async () => {
    const { store, BookStore } = await import('./books.ts');
    let answer: (version: string) => void = () => {};
    fetchServerVersionMock.mockReturnValue(
      new Promise<string>((resolve) => {
        answer = resolve;
      }),
    );

    const loading = BookStore.loadServerVersion();
    BookStore.saveServerUrl('http://second.test');
    answer('0.7.0');
    await loading;

    expect(store.serverVersion).toBeUndefined();
  });
});
