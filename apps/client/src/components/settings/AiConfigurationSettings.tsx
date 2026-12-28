import { For, Show } from 'solid-js';
import {
  AI_PROVIDERS,
  EXPLANATION_LANGUAGES,
  isAiProviderCode,
  isExplanationLanguageCode,
  type AiProviderCode,
} from '@polka/shared';
import { store, BookStore } from '../../store/books.ts';
import { resolveEffectiveAiProvider } from '../../lib/resolve-effective-ai-provider.ts';
import { ChevronRightIcon } from '../ChevronRightIcon.tsx';
import { i18n } from '../../i18n';

// Where each provider's usage and billing are managed.
const BILLING_PAGE_URLS: Record<AiProviderCode, string> = {
  claude: 'https://platform.claude.com/settings/billing',
  gemini: 'https://aistudio.google.com/billing',
  openai: 'https://platform.openai.com/settings/organization/billing/overview',
};

export function AiConfigurationSettings() {
  // Only providers with a key are offered: an unavailable one could only fail.
  const selectableProviders = () =>
    AI_PROVIDERS.filter((provider) => store.availableAiProviders?.includes(provider.code));
  // The provider requests actually use, so the dropdown never shows one that isn't used.
  const effectiveProvider = () =>
    resolveEffectiveAiProvider({
      storedProvider: store.aiProvider,
      availableProviders: store.availableAiProviders,
    });

  return (
    <>
      {/* Until the server answers, the provider isn't known, so naming one would be a guess. */}
      <Show when={store.availableAiProviders !== null}>
        <section class="settings-group">
          <h2 class="settings-group-title">{i18n('settings.providerGroupLabel')}</h2>
          <ul class="settings-menu">
            <li class="settings-menu-item">
              <span>{i18n('settings.activeProviderLabel')}</span>
              <Show
                when={selectableProviders().length > 1}
                fallback={<span class="settings-value">{providerName(effectiveProvider())}</span>}
              >
                <select
                  class="settings-select"
                  aria-label={i18n('settings.activeProviderLabel')}
                  onChange={(event) => {
                    const code = event.currentTarget.value;
                    if (isAiProviderCode(code)) {
                      BookStore.saveAiProvider(code);
                    }
                  }}
                >
                  <For each={selectableProviders()}>
                    {(provider) => (
                      <option
                        value={provider.code}
                        selected={effectiveProvider() === provider.code}
                      >
                        {provider.name}
                      </option>
                    )}
                  </For>
                </select>
              </Show>
            </li>
            <li>
              <a
                class="settings-menu-item"
                href={BILLING_PAGE_URLS[effectiveProvider()]}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{i18n('settings.billingLinkLabel')}</span>
                <ChevronRightIcon />
              </a>
            </li>
          </ul>
          <p class="field-hint">{i18n('settings.aiProviderHint')}</p>
        </section>
      </Show>

      <section class="settings-group">
        <h2 class="settings-group-title">{i18n('settings.explanationGroupLabel')}</h2>
        <ul class="settings-menu">
          <li class="settings-menu-item">
            <span>{i18n('settings.languageLabel')}</span>
            <select
              class="settings-select"
              aria-label={i18n('settings.languageLabel')}
              onChange={(event) => {
                const code = event.currentTarget.value;
                if (isExplanationLanguageCode(code)) {
                  BookStore.saveExplanationLanguage(code);
                }
              }}
            >
              <For each={EXPLANATION_LANGUAGES}>
                {(language) => (
                  <option
                    value={language.code}
                    lang={language.code}
                    selected={store.explanationLanguage === language.code}
                  >
                    {language.nativeName}
                  </option>
                )}
              </For>
            </select>
          </li>
        </ul>
        <p class="field-hint">{i18n('settings.explanationLanguageHint')}</p>
      </section>
    </>
  );
}

function providerName(code: AiProviderCode): string {
  return AI_PROVIDERS.find((provider) => provider.code === code)!.name;
}
