import { i18n } from '../../i18n';
import { spritzEnabled, saveSpritzEnabled } from './settings.ts';
import './spritz.css';

export function ReadingSettings() {
  return (
    <section class="settings-group">
      <h2 class="settings-group-title">{i18n('settings.spritzGroupLabel')}</h2>
      <ul class="settings-menu">
        <li class="settings-menu-item">
          <label class="settings-switch-row">
            <span>{i18n('settings.spritzEnabledLabel')}</span>
            <input
              type="checkbox"
              role="switch"
              class="settings-switch"
              checked={spritzEnabled()}
              onChange={(event) => saveSpritzEnabled(event.currentTarget.checked)}
            />
          </label>
        </li>
      </ul>
      <p class="field-hint">{i18n('settings.spritzHint')}</p>
    </section>
  );
}
