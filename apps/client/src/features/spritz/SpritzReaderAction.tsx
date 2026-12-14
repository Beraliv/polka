import { createMemo, createSignal, Show } from 'solid-js';
import { i18n } from '../../i18n';
import type { ReaderFeatureContext } from '../types.ts';
import { SpritzIcon } from './SpritzIcons.tsx';
import { spritzEnabled } from './settings.ts';
import { buildSpritzText } from './spritz-text.ts';
import { SpritzSession } from './SpritzSession.tsx';

// What the reader header shows for Spritz: the icon that opens a session.
export function SpritzReaderAction(props: { context: ReaderFeatureContext }) {
  const [isOpen, setIsOpen] = createSignal(false);
  const hasWords = createMemo(
    () => buildSpritzText({ sections: props.context.sections() }).words.length > 0,
  );

  return (
    <>
      <Show when={spritzEnabled() && props.context.isReady()}>
        <button
          class="icon-btn"
          onClick={() => setIsOpen(true)}
          disabled={!hasWords()}
          title={i18n('reader.spritzTooltip')}
          aria-label={i18n('reader.spritzTooltip')}
        >
          <SpritzIcon />
        </button>
      </Show>
      <Show when={isOpen()}>
        <SpritzSession context={props.context} onClose={() => setIsOpen(false)} />
      </Show>
    </>
  );
}
