import type { Component } from 'solid-js';
import type { FeatureId } from '@polka/shared';
import type { KeyWithoutPlaceholders } from '../i18n';
import type { Page, SectionItem } from '../lib/book';

// What a feature may use from the reader. It gets read-only accessors and a way
// to move the page, so a feature never reaches into ReaderPage's internals.
export interface ReaderFeatureContext {
  bookId: string;
  sections: () => SectionItem[];
  pages: () => Page[];
  sectionStartPageIndexes: () => number[];
  // The first page the reader shows.
  pageIndex: () => number;
  // Clamps the page and respects two-page view; the reader's progress effect saves it.
  goToPage: (pageIndex: number) => void;
  isReady: () => boolean;
  // Blocks page turns and Escape-to-home while a feature's overlay is open.
  // Returns the release function.
  claimOverlay: () => () => void;
}

export interface FeatureDefinition {
  id: FeatureId;
  // A page in Settings. Listed only while the feature is known to be on.
  settingsPage?: {
    id: string;
    labelKey: KeyWithoutPlaceholders;
    component: Component;
  };
  // Rendered in the reader header and, through its own overlay, on the reader screen.
  readerAction?: {
    component: Component<{ context: ReaderFeatureContext }>;
  };
}
