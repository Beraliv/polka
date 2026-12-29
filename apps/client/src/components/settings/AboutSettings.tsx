import { onMount } from 'solid-js';
import { ChevronRightIcon } from '../ChevronRightIcon.tsx';
import { HeartIcon } from '../HeartIcon.tsx';
import { BookStore, store } from '../../store/books.ts';
import { i18n } from '../../i18n';

export function AboutSettings() {
  onMount(() => void BookStore.loadServerVersion());

  // The row is shown in every state: adding or removing it once the server
  // answers would shift the rows below it.
  const serverVersionText = () => {
    if (store.serverVersion === undefined) {
      return i18n('settings.serverVersionLoading');
    }
    return store.serverVersion ?? i18n('settings.serverVersionUnavailable');
  };

  return (
    <section class="settings-group">
      <h2 class="settings-group-title">{i18n('settings.aboutGroupLabel')}</h2>
      <ul class="settings-menu">
        <li class="settings-menu-item about-app">
          {/* Decorative: the app's name is right next to it. */}
          <img class="about-app-icon" src={__APP_ICON_URL__} alt="" width="56" height="56" />
          <div>
            <p class="about-app-name">{i18n('home.appTitle')}</p>
            <p class="settings-value">{i18n('settings.appDescription')}</p>
          </div>
        </li>
        <li class="settings-menu-item">
          <span>{i18n('settings.clientVersionLabel')}</span>
          <span class="settings-value">{__APP_VERSION__}</span>
        </li>
        <li class="settings-menu-item">
          <span>{i18n('settings.serverVersionLabel')}</span>
          <span class="settings-value">{serverVersionText()}</span>
        </li>
        <li>
          <a
            class="settings-menu-item"
            href="https://github.com/Beraliv/polka"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{i18n('settings.githubLinkLabel')}</span>
            <ChevronRightIcon />
          </a>
        </li>
      </ul>
      <p class="app-credit">
        {i18n('settings.developedWith')} <HeartIcon /> {i18n('settings.developedBy')}
      </p>
    </section>
  );
}
