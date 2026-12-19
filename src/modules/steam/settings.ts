import { extractSteamKeys } from '../../shared/regex';
import { defaultSettings, getSettings, setSettings } from '../../shared/storage';
import { showModal } from '../../shared/ui';

export type SteamSettings = UnifiedSettings['steam'];

type LegacySteamSettings = Partial<SteamSettings> & { steam?: never };

type ActivationHistory = [string, string | null];

export function getSteamSettings(): SteamSettings {
  const raw = GM_getValue<Partial<UnifiedSettings> | LegacySteamSettings>('setting', {});

  if (raw && 'steam' in raw) {
    return getSettings().steam;
  }

  if (raw && Object.keys(raw).some((key) => key in defaultSettings.steam)) {
    const migrated = { ...defaultSettings.steam, ...raw } as SteamSettings;
    if (typeof migrated.asfPort === 'string') {
      migrated.asfPort = Number.parseInt(migrated.asfPort, 10) || defaultSettings.steam.asfPort;
    }
    setSettings({ steam: migrated });
    return migrated;
  }

  return getSettings().steam;
}

export function saveSteamSettings(settings: Partial<SteamSettings>): void {
  const next: SteamSettings = {
    ...getSteamSettings(),
    ...settings,
    asfPort: Number(settings.asfPort ?? getSteamSettings().asfPort) || defaultSettings.steam.asfPort
  };

  setSettings({ steam: next });
}

function showHistory(): void {
  const history = GM_getValue<ActivationHistory | undefined>('history');

  if (Array.isArray(history)) {
    showModal({
      closeOnClickOutside: false,
      className: 'swal-user',
      title: 'Last Redemption History:',
      content: htmlToElement(history[0]),
      buttons: { confirm: 'OK' }
    });

    if (history[1]) {
      setTimeout(() => {
        const textarea = document.querySelector<HTMLTextAreaElement>('.rh-modal-content textarea');
        if (textarea) textarea.value = history[1] ?? '';
      }, 0);
    }
  } else {
    showModal({ closeOnClickOutside: false, title: 'No redemption history found!', icon: 'error', buttons: { cancel: 'Close' } });
  }
}

function showSwitchKey(): void {
  const content = htmlToElement(`
    <div class="switch-key">
      <div class="switch-key-left"><p>key</p><p>key</p><p>key</p><input name="keyType" type="radio" value="1"/></div>
      <div class="switch-key-right"><p>&nbsp;</p><p>key,key,key</p><p>&nbsp;</p><input name="keyType" type="radio" value="2"/></div>
    </div>
  `);

  showModal({
    closeOnClickOutside: false,
    title: 'Select target key format:',
    content,
    buttons: { confirm: 'OK', cancel: 'Close' }
  }).then((value) => {
    if (value) {
      const selectedValue = content.querySelector<HTMLInputElement>('input[name="keyType"]:checked')?.value;
      if (selectedValue) {
        showSwitchArea(selectedValue);
      } else {
        showModal({ closeOnClickOutside: false, title: 'Please select a format to convert keys to!', icon: 'warning' }).then(() => showSwitchKey());
      }
    }
  });

  content.querySelectorAll('div').forEach((div) => div.addEventListener('click', () => div.querySelector<HTMLInputElement>('input')?.click()));
}

function showSwitchArea(type: string): void {
  const textarea = document.createElement('textarea');
  textarea.style.width = '80%';
  textarea.style.height = '100px';

  showModal({
    closeOnClickOutside: false,
    title: 'Enter keys to convert:',
    content: textarea,
    buttons: { confirm: 'Convert', back: 'Back', cancel: 'Close' }
  }).then((value) => {
    if (value === 'back') {
      showSwitchKey();
    } else if (value) {
      switchKey(textarea.value, type);
    }
  });
}

function switchKey(key: string, type: string): void {
  const keys = extractSteamKeys(key);
  if (type === '1') {
    showKey(keys.join('\n'), type);
  } else if (type === '2') {
    showKey(keys.join(','), type);
  }
}

function showKey(key: string, type: string): void {
  const textarea = document.createElement('textarea');
  textarea.style.width = '80%';
  textarea.style.height = '100px';
  textarea.readOnly = true;
  textarea.value = key;
  textarea.addEventListener('click', () => textarea.select());

  showModal({
    closeOnClickOutside: false,
    icon: 'success',
    title: 'Converted successfully!',
    content: textarea,
    buttons: { confirm: 'Back', cancel: 'Close' }
  }).then((value) => {
    if (value) showSwitchArea(type);
  });
}

function htmlToElement(html: string): HTMLElement {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return (template.content.firstElementChild as HTMLElement | null) ?? document.createElement('div');
}

export function openSteamSettingsDialog(): void {
  const setting = getSteamSettings();
  const div = htmlToElement(`
    <div id="hclonely-asf">
      <input type="checkbox" name="newTab" ${setting.newTab ? 'checked' : ''} title="Disabled when ASF redemption is enabled"/>
      <span title="Disabled when ASF redemption is enabled">Redeem in new tab</span><br/>
      <input type="checkbox" name="copyListen" ${setting.copyListen ? 'checked' : ''} title="Prompt to redeem when copying a key"/>
      <span title="Prompt to redeem when copying a key">Capture on copy</span>
      <input type="checkbox" name="selectListen" ${setting.selectListen ? 'checked' : ''} title="Show a redeem icon when selecting a key"/>
      <span title="Show a redeem icon when selecting a key">Capture on select</span>
      <input type="checkbox" name="clickListen" ${setting.clickListen ? 'checked' : ''} title="Turn clicked keys into redemption links"/>
      <span title="Turn clicked keys into redemption links">Capture on click</span><br/>
      <input type="checkbox" name="allKeyListen" ${setting.allKeyListen ? 'checked' : ''} title="Match all Steam keys found on the page"/>
      <span title="Match all Steam keys found on the page">Capture all keys on page</span>
      <div class="rh-modal-title">ASF IPC Settings</div>
      <span>ASF IPC Protocol</span><input type="text" name="asfProtocol" value="${setting.asfProtocol}" placeholder="http or https (default: http)"/><br/>
      <span>ASF IPC Host</span><input type="text" name="asfHost" value="${setting.asfHost}" placeholder="IP or hostname (default: 127.0.0.1)"/><br/>
      <span>ASF IPC Port</span><input type="text" name="asfPort" value="${setting.asfPort}" placeholder="Default: 1242"/><br/>
      <span>ASF IPC Password</span><input type="text" name="asfPassword" value="${setting.asfPassword}" placeholder="ASF IPC password"/><br/>
      <span>ASF Bot Name</span><input type="text" name="asfBot" value="${setting.asfBot}" placeholder="ASF Bot name (optional)"/><br/>
      <input type="checkbox" name="asf" ${setting.asf ? 'checked' : ''} title="Disables new-tab redemption by default"/>
      <span title="Disables new-tab redemption by default">Enable ASF redemption</span>
    </div>
  `);

  showModal({
    closeOnClickOutside: false,
    className: 'asf-class',
    title: 'Global Settings',
    content: div,
    buttons: { save: 'Save', showHistory: 'Last History', showSwitchKey: 'Key Formatter', cancel: 'Cancel' }
  }).then((value) => {
    if (value === 'save') {
      const next: Partial<SteamSettings> = {};
      div.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
        const name = input.name as keyof SteamSettings;
        if (!name) return;
        if (input.type === 'checkbox') {
          (next as Record<string, boolean>)[name] = input.checked;
        } else if (name === 'asfPort') {
          next.asfPort = Number.parseInt(input.value, 10) || defaultSettings.steam.asfPort;
        } else {
          (next as Record<string, string>)[name] = input.value;
        }
      });
      saveSteamSettings(next);
      showModal({ closeOnClickOutside: false, icon: 'success', title: 'Saved!', text: 'Refresh the page for changes to take effect.', buttons: { confirm: 'OK' } });
    } else if (value === 'showHistory') {
      showHistory();
    } else if (value === 'showSwitchKey') {
      showSwitchKey();
    }
  });
}
