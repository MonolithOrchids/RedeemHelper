import { request } from '../../shared/http';
import { extractSteamKeys } from '../../shared/regex';
import { showModal } from '../../shared/ui';
import { getSteamSettings } from './settings';
import { ASF_COMMANDS_HTML } from './asfCommands.generated';

type ASFResponse = {
  Success?: boolean;
  Message?: string;
  Result?: string;
};

function getASFHeaders(setting = getSteamSettings()): Record<string, string> {
  const origin = `${setting.asfProtocol}://${setting.asfHost}:${setting.asfPort}`;
  return {
    accept: 'application/json',
    'Content-Type': 'application/json',
    Authentication: setting.asfPassword,
    Host: `${setting.asfHost}:${setting.asfPort}`,
    Origin: origin,
    Referer: `${origin}/page/commands`
  };
}

function getASFUrl(setting = getSteamSettings()): string {
  return `${setting.asfProtocol}://${setting.asfHost}:${setting.asfPort}/Api/Command`;
}

function htmlToElement(html: string): HTMLElement {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return (template.content.firstElementChild as HTMLElement | null) ?? document.createElement('div');
}

function showASFRequired(): void {
  showModal({
    closeOnClickOutside: false,
    className: 'swal-user',
    icon: 'warning',
    title: 'This feature requires configuring ASF IPC and enabling ASF in settings!',
    buttons: { confirm: 'OK' }
  });
}

function normalizeASFCommandFromTable(rawCommand: string, asfBot: string): string {
  const command = rawCommand.trim().replace(/^!/, '');
  if (!command) return '';
  if (asfBot.trim()) {
    return `!${command.replace(/\[Bots\]/g, asfBot.trim())}`;
  }
  return `!${command}`;
}

export function asfSend(command = ''): void {
  const setting = getSteamSettings();
  if (!setting.asf) {
    showASFRequired();
    return;
  }

  const input = document.createElement('input');
  input.placeholder = 'Enter ASF command';
  input.value = command ? `!${command.replace(/^!/, '')}` : '';

  const modalPromise = showModal({
    closeOnClickOutside: false,
    className: 'swal-user',
    text: 'Enter the ASF command to execute below:',
    content: input,
    buttons: {
      test: 'Test Connection',
      redeem: 'Redeem Keys',
      pause: 'Pause Farming',
      resume: 'Resume Farming',
      '2fa': 'Get 2FA',
      '2faok': '2faok',
      more: 'More Commands',
      confirm: 'OK',
      cancel: 'Cancel'
    }
  });
  requestAnimationFrame(() => input.focus());

  modalPromise.then((value) => {
    switch (value) {
      case 'redeem':
        swalRedeem();
        break;
      case 'pause':
      case 'resume':
      case '2fa':
      case '2faok':
        asfRedeem(`!${value}`);
        break;
      case 'test':
        asfTest();
        break;
      case 'more':
        showASFCommands();
        break;
      case null:
      case undefined:
        break;
      default: {
        const inputValue = input.value.trim();
        if (!inputValue) {
          showModal({ closeOnClickOutside: false, title: 'ASF command cannot be empty!', icon: 'warning', buttons: { confirm: 'OK' } }).then(() => asfSend(command));
        } else {
          asfRedeem(inputValue);
        }
      }
    }
  });
}

function showASFCommands(): void {
  const content = htmlToElement(ASF_COMMANDS_HTML);

  content.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button.rh-asf-use[data-command]');
    if (!button) return;
    const setting = getSteamSettings();
    const normalizedCommand = normalizeASFCommandFromTable(button.dataset.command ?? '', setting.asfBot ?? '');
    if (!normalizedCommand) return;
    asfSend(normalizedCommand);
  });

  showModal({
    closeOnClickOutside: false,
    className: 'swal-user',
    text: 'ASF Commands',
    content,
    buttons: { confirm: 'Back', cancel: 'Close' }
  }).then((value) => {
    if (value) asfSend();
  });
}

export function swalRedeem(): void {
  const textarea = document.createElement('textarea');
  textarea.id = 'keyText';
  textarea.className = 'asf-output';

  showModal({
    closeOnClickOutside: false,
    className: 'swal-user',
    title: 'Enter Steam keys to redeem:',
    content: textarea,
    buttons: { confirm: 'Redeem', cancel: 'Back' }
  }).then((value) => {
    if (value) {
      const keys = extractSteamKeys(textarea.value.trim());
      if (keys.length > 0) {
        const setting = getSteamSettings();
        const asfBot = setting.asfBot ? `${setting.asfBot} ` : '';
        asfRedeem(`!redeem ${asfBot}${keys.join(',')}`);
      } else {
        showModal({ closeOnClickOutside: false, title: 'Steam keys cannot be empty!', icon: 'error', buttons: { confirm: 'Back', cancel: 'Close' } }).then((v) => {
          if (v) swalRedeem();
        });
      }
    } else {
      asfSend();
    }
  });
}

export function asfTest(): void {
  const setting = getSteamSettings();
  if (!setting.asf) {
    showModal({ closeOnClickOutside: false, title: 'Please enable ASF in settings first.', icon: 'warning', buttons: { confirm: 'OK' } });
    return;
  }

  const apiUrl = getASFUrl(setting);
  showModal({ closeOnClickOutside: false, title: 'ASF Connection Test', text: `Attempting to connect to "${apiUrl}"`, buttons: { confirm: 'OK' } });

  void request<ASFResponse>({
    method: 'POST',
    url: apiUrl,
    data: '{"Command":"!stats"}',
    responseType: 'json',
    headers: getASFHeaders(setting)
  }).then(({ status, data, text }) => {
    if (status === 200) {
      if (data?.Success === true && data.Message === 'OK' && data.Result) {
        showModal({ closeOnClickOutside: false, title: 'ASF connected successfully!', icon: 'success', text: `Endpoint: "${apiUrl}"\nResponse: "${data.Result.trim()}"`, buttons: { confirm: 'OK' } });
      } else if (data?.Message) {
        showModal({ closeOnClickOutside: false, title: 'ASF connected?', icon: 'info', text: `Endpoint: "${apiUrl}"\nResponse: "${data.Message.trim()}"`, buttons: { confirm: 'OK' } });
      } else {
        showModal({ closeOnClickOutside: false, title: 'ASF connection failed!', icon: 'error', text: `Endpoint: "${apiUrl}"\nResponse: "${text ?? ''}"`, buttons: { confirm: 'OK' } });
      }
    } else {
      showModal({ closeOnClickOutside: false, title: `ASF connection failed: ${status}`, icon: 'error', text: `Endpoint: "${apiUrl}"`, buttons: { confirm: 'OK' } });
    }
  });
}

export function asfRedeem(command: string): void {
  const setting = getSteamSettings();
  const apiUrl = getASFUrl(setting);
  const textarea = document.createElement('textarea');
  textarea.className = 'asf-output';
  textarea.readOnly = true;
  const isRedeemCommand = /!redeem/gim.test(command);

  showModal({
    closeOnClickOutside: false,
    className: 'swal-user',
    text: `Running ASF command: ${command}`,
    content: textarea,
    buttons: isRedeemCommand ? { confirm: 'Copy Unused Keys', cancel: 'Close' } : { confirm: 'OK' }
  }).then((value) => {
    if (!isRedeemCommand) return;
    GM_setValue('history', [document.querySelector('.rh-modal-content')?.innerHTML ?? '', textarea.value]);
    if (value) {
      const unusedKeys = textarea.value
        .split(/[(\r\n)\r\n]+/)
        .filter((line) => /未使用|Unused/i.test(line))
        .join(',');
      if (unusedKeys) {
        GM_setClipboard(extractSteamKeys(unusedKeys).join(','));
        showModal({ title: 'Copied!', icon: 'success' });
      }
    }
  });

  void request<ASFResponse>({
    method: 'POST',
    url: apiUrl,
    data: JSON.stringify({ Command: command }),
    responseType: 'json',
    headers: getASFHeaders(setting)
  }).then(({ status, data, text, error }) => {
    if (status === 200) {
      if (data?.Success && data.Message === 'OK' && data.Result) {
        textarea.value += `${data.Result.trim()} \n`;
      } else if (data?.Message) {
        textarea.value += `${data.Message.trim()} \n`;
      } else {
        textarea.value += text ?? '';
      }
      return;
    }

    showModal({
      closeOnClickOutside: false,
      className: 'swal-user',
      title: `Failed to execute ASF command (${command})! Please check your ASF settings.`,
      text: text || String(error ?? status),
      icon: 'error',
      buttons: { confirm: 'Close' }
    });
  });
}

export function openASFDialog(): void {
  asfSend();
}
