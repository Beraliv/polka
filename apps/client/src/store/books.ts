import { createStore } from 'solid-js/store';
import {
  DEFAULT_AI_PROVIDER,
  DEFAULT_EXPLANATION_LANGUAGE,
  isAiProviderCode,
  isExplanationLanguageCode,
  type AiProviderCode,
  type Book,
  type ExplanationLanguageCode,
  type FeatureId,
  type SMBConfig,
  type SMBConfigSummary,
} from '@polka/shared';
import type { SectionItem, TocEntry, Note } from '../lib/book';
import { BookFilesDB, ProgressDB } from '../lib/polka-db.ts';
import {
  fetchAiProviders,
  fetchFeatures,
  fetchSMBConfig,
  saveSMBConfig as saveSMBConfigApi,
  deleteSMBConfig as deleteSMBConfigApi,
} from '../lib/api';

const BOOKS_KEY = 'polka:books';
const SERVER_URL_KEY = 'polka:server-url';
const EXPLANATION_LANGUAGE_KEY = 'polka:explanation-language';
const AI_PROVIDER_KEY = 'polka:ai-provider';
/**
 * @deprecated Older versions of the client stored the NAS password in localStorage
 * under this key. It is no longer used. See https://github.com/Beraliv/polka/issues/7
 *
 * TODO: the logic with legacy smb key will be removed at next minor change of
 * client, i.e. client@0.14.x
 */
const LEGACY_SMB_KEY = 'polka:smb';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// A stored code this version doesn't support (e.g. saved by a newer client
// that offered more languages) falls back to the default.
function loadExplanationLanguage(): ExplanationLanguageCode {
  const stored = load<unknown>(EXPLANATION_LANGUAGE_KEY, DEFAULT_EXPLANATION_LANGUAGE);
  return isExplanationLanguageCode(stored) ? stored : DEFAULT_EXPLANATION_LANGUAGE;
}

// Same fallback as the explanation language: an unknown stored provider
// (saved by a newer client) falls back to the default.
function loadAiProvider(): AiProviderCode {
  const stored = load<unknown>(AI_PROVIDER_KEY, DEFAULT_AI_PROVIDER);
  return isAiProviderCode(stored) ? stored : DEFAULT_AI_PROVIDER;
}

try {
  localStorage.removeItem(LEGACY_SMB_KEY);
} catch {
  // localStorage unavailable — nothing to clean up
}

const [store, setStore] = createStore({
  books: load<Book[]>(BOOKS_KEY, []),
  // Populated asynchronously from the server via BookStore.loadSMBStatus() —
  // never persisted client-side, so the NAS password never touches localStorage.
  smbStatus: null as SMBConfigSummary | null,
  serverUrl: load<string>(SERVER_URL_KEY, ''),
  explanationLanguage: loadExplanationLanguage(),
  aiProvider: loadAiProvider(),
  // null until the server has answered. The Chat icon and the AI provider
  // setting depend on it. Never persisted, like smbStatus.
  availableAiProviders: null as AiProviderCode[] | null,
  // Optional features the server has switched on; null until the server answers.
  availableFeatures: null as FeatureId[] | null,
  sections: {} as Record<string, SectionItem[]>,
  toc: {} as Record<string, TocEntry[]>,
  notes: {} as Record<string, Record<string, Note>>,
  // Book image data URLs keyed by book id, then by image id.
  images: {} as Record<string, Record<string, string>>,
});

export { store, setStore };

type AddBookOptions = {
  book: Book;
  sections: SectionItem[];
  toc?: TocEntry[];
  notes?: Record<string, Note>;
  images?: Record<string, string>;
  arrayBuffer: ArrayBuffer;
};

export class BookStore {
  static async uploadBook({
    book,
    sections,
    toc,
    notes,
    images,
    arrayBuffer,
  }: AddBookOptions): Promise<void> {
    setStore('books', (previousBooks) => {
      const nextBooks = [book, ...previousBooks.filter((storedBook) => storedBook.id !== book.id)];
      try {
        localStorage.setItem(BOOKS_KEY, JSON.stringify(nextBooks));
      } catch (error) {
        console.error(`[uploadBook] Failed to upload book ${book.id} to local storage:`, error);
      }
      return nextBooks;
    });
    setStore('sections', book.id, sections);
    setStore('toc', book.id, toc ?? []);
    if (notes) {
      setStore('notes', book.id, notes);
    }
    setStore('images', book.id, images ?? {});
    try {
      await BookFilesDB.upload(book.id, { arrayBuffer, format: book.format });
      console.log(`[uploadBook] Successfully uploaded book ${book.id} to IndexedDB`);
    } catch (error) {
      console.error(`[uploadBook] Failed to upload book ${book.id} to IndexedDB:`, error);
    }
  }

  static updateTotalPages(id: string, totalPages: number): void {
    setStore('books', (previousBooks) => {
      const nextBooks = previousBooks.map((storedBook) =>
        storedBook.id === id ? { ...storedBook, totalPages } : storedBook,
      );
      try {
        localStorage.setItem(BOOKS_KEY, JSON.stringify(nextBooks));
      } catch (error) {
        console.error(
          `[updateTotalPages] Failed to update total pages for book ${id} in local storage:`,
          error,
        );
      }
      return nextBooks;
    });
  }

  static async deleteBook(id: string): Promise<void> {
    setStore('books', (previousBooks) => {
      const nextBooks = previousBooks.filter((storedBook) => storedBook.id !== id);
      try {
        localStorage.setItem(BOOKS_KEY, JSON.stringify(nextBooks));
      } catch (error) {
        console.error(`[deleteBook] Failed to delete book ${id} from local storage:`, error);
      }
      return nextBooks;
    });
    try {
      const [bookFilesResult, progressResult] = await Promise.allSettled([
        BookFilesDB.delete(id),
        ProgressDB.delete(id),
      ]);
      if (bookFilesResult.status === 'rejected') {
        console.error(
          `[deleteBook] Failed to delete book files from IndexedDB for ${id}:`,
          bookFilesResult.reason,
        );
      } else if (progressResult.status === 'rejected') {
        console.error(
          `[deleteBook] Failed to delete progress from IndexedDB for ${id}:`,
          progressResult.reason,
        );
      } else {
        console.log(`[deleteBook] Successfully deleted book ${id} from IndexedDB.`);
      }
    } catch (error) {
      console.error(`[deleteBook] Failed to delete book ${id} from IndexedDB:`, error);
    }
  }

  static saveServerUrl(url: string): void {
    const trimmed = url.trim().replace(/\/+$/, '');
    try {
      localStorage.setItem(SERVER_URL_KEY, JSON.stringify(trimmed));
    } catch (error) {
      console.error('[saveServerUrl] Failed to save server URL to local storage:', error);
    }
    setStore('serverUrl', trimmed);
  }

  static deleteServerUrl(): void {
    try {
      localStorage.removeItem(SERVER_URL_KEY);
    } catch (error) {
      console.error('[deleteServerUrl] Failed to delete server URL from local storage:', error);
    }
    setStore('serverUrl', '');
  }

  static saveExplanationLanguage(language: ExplanationLanguageCode): void {
    try {
      localStorage.setItem(EXPLANATION_LANGUAGE_KEY, JSON.stringify(language));
    } catch (error) {
      console.error(
        '[saveExplanationLanguage] Failed to save explanation language to local storage:',
        error,
      );
    }
    setStore('explanationLanguage', language);
  }

  static saveAiProvider(provider: AiProviderCode): void {
    try {
      localStorage.setItem(AI_PROVIDER_KEY, JSON.stringify(provider));
    } catch (error) {
      console.error('[saveAiProvider] Failed to save AI provider to local storage:', error);
    }
    setStore('aiProvider', provider);
  }

  static async loadAiProviders(): Promise<void> {
    const providers = await fetchAiProviders();
    if (providers === null) {
      console.error('[loadAiProviders] Failed to load AI providers from server');
      return;
    }
    setStore('availableAiProviders', providers);
  }

  static async loadFeatures(): Promise<void> {
    const features = await fetchFeatures();
    if (features === null) {
      console.error('[loadFeatures] Failed to load optional features from server');
      return;
    }
    setStore('availableFeatures', features);
  }

  static async loadSMBStatus(): Promise<void> {
    try {
      setStore('smbStatus', await fetchSMBConfig());
    } catch (error) {
      console.error('[loadSMBStatus] Failed to load NAS status from server:', error);
    }
  }

  static async saveSMBConfig(config: Partial<SMBConfig>): Promise<void> {
    const summary = await saveSMBConfigApi({ config });
    setStore('smbStatus', summary);
  }

  static async deleteSMBConfig(): Promise<void> {
    await deleteSMBConfigApi();
    setStore('smbStatus', null);
  }
}
