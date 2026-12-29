import { createEffect, createMemo, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { useNavigate, useParams } from '@solidjs/router';
import { ChevronLeftIcon } from './ChevronLeftIcon.tsx';
import { SettingsMenu } from './SettingsMenu.tsx';
import { AboutSettings } from './settings/AboutSettings.tsx';
import { resolveSettingsPath, settingsNodePath, settingsRoot } from '../settings/tree.ts';
import { i18n } from '../i18n';

export function SettingsPage() {
  const navigate = useNavigate();
  const params = useParams<{ path: string }>();

  const segments = createMemo(() => params.path.split('/').filter(Boolean));
  const chain = createMemo(() => resolveSettingsPath(segments()));

  // An unresolvable path (bad bookmark, typo, or segments past a leaf page)
  // falls back to the settings root; redirect so the URL bar matches.
  createEffect(() => {
    if (!chain()) {
      navigate('/settings', { replace: true });
    }
  });

  const resolvedChain = createMemo(() => chain() ?? [settingsRoot]);
  const currentNode = createMemo(() => resolvedChain().at(-1) ?? settingsRoot);
  const groupNode = createMemo(() => {
    const node = currentNode();
    return node.type === 'group' ? node : null;
  });
  const pageNode = createMemo(() => {
    const node = currentNode();
    return node.type === 'page' ? node : null;
  });
  const isRoot = () => (chain()?.length ?? 0) <= 1;

  function goBack() {
    const nodes = chain();
    navigate(!nodes || nodes.length <= 1 ? '/' : settingsNodePath(nodes.slice(0, -1)));
  }

  return (
    <div class="page">
      <div class="page-header">
        <button
          class="icon-btn"
          onClick={goBack}
          title={i18n('settings.backTooltip')}
          aria-label={i18n('settings.backTooltip')}
        >
          <ChevronLeftIcon />
        </button>
        <h1 class="page-title">{i18n(currentNode().labelKey)}</h1>
        <div style={{ width: '40px' }} />
      </div>

      <div class="settings-form">
        <Show when={groupNode()}>
          {(node) => <SettingsMenu node={node()} parentPath={settingsNodePath(resolvedChain())} />}
        </Show>
        <Show when={pageNode()}>{(node) => <Dynamic component={node().component} />}</Show>

        <Show when={isRoot()}>
          <AboutSettings />
        </Show>
      </div>
    </div>
  );
}
