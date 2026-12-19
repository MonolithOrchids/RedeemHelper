import { request } from '../../shared/http';
import { extractSteamKeys } from '../../shared/regex';
import { showModal } from '../../shared/ui';
import { clearRedeemRenderRoot, getSteamSessionID, redeemKeys, setRedeemRenderRoot, setSteamSessionID } from './redeem';

type StoreTokenParams = {
  steamID: string;
  nonce: string;
  redir: string;
  auth: string;
};

type RefreshTokenResponse = {
  success?: boolean;
  steamID: string;
  nonce: string;
  redir: string;
  auth: string;
};

const STEAM_HOSTS = {
  STORE: 'store.steampowered.com',
  LOGIN: 'login.steampowered.com'
} as const;

function showSwalMessage(options: SwalOptions): Promise<unknown> {
  return showModal({ className: 'swal-user', closeOnClickOutside: false, ...options });
}

function showCountryError(title: string): void {
  void showSwalMessage({ title, icon: 'error', closeOnClickOutside: true, buttons: { confirm: 'Close' } });
}

function htmlToElement(html: string): HTMLElement {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return (template.content.firstElementChild as HTMLElement | null) ?? document.createElement('div');
}

export async function refreshToken(): Promise<boolean> {
  const formData = new FormData();
  formData.append('redir', `https://${STEAM_HOSTS.STORE}/`);

  const response = await request<RefreshTokenResponse>({
    url: `https://${STEAM_HOSTS.LOGIN}/jwt/ajaxrefresh`,
    method: 'POST',
    responseType: 'json',
    headers: {
      Host: STEAM_HOSTS.LOGIN,
      Origin: `https://${STEAM_HOSTS.STORE}`,
      Referer: `https://${STEAM_HOSTS.STORE}/`
    },
    data: formData
  });

  if (response.ok && response.data?.success) {
    return setStoreToken(response.data);
  }
  return false;
}

export async function setStoreToken(param: StoreTokenParams): Promise<boolean> {
  const formData = new FormData();
  formData.append('steamID', param.steamID);
  formData.append('nonce', param.nonce);
  formData.append('redir', param.redir);
  formData.append('auth', param.auth);

  const response = await request({
    url: `https://${STEAM_HOSTS.STORE}/login/settoken`,
    method: 'POST',
    headers: {
      Accept: 'application/json, text/plain, */*',
      Host: STEAM_HOSTS.STORE,
      Origin: `https://${STEAM_HOSTS.STORE}`
    },
    data: formData
  });

  return response.status === 200;
}

export async function updateStoreAuth(retry = false): Promise<boolean> {
  const response = await request<string>({
    url: `https://${STEAM_HOSTS.STORE}/`,
    method: 'GET',
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9',
      'Cache-Control': 'max-age=0',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Upgrade-Insecure-Requests': '1'
    },
    fetch: false,
    redirect: 'manual'
  });

  const html = response.text ?? '';
  if (response.status === 200) {
    if (!html.includes('data-miniprofile=')) {
      if (await refreshToken()) return retry ? false : updateStoreAuth(true);
      return false;
    }

    const storeSessionID = html.match(/g_sessionID = "(.+?)";/)?.[1];
    if (storeSessionID) {
      setSteamSessionID(storeSessionID);
      return true;
    }
    return false;
  }

  if ([301, 302].includes(response.status)) {
    if (await refreshToken()) return retry ? false : updateStoreAuth(true);
    return false;
  }

  return false;
}

function createRedeemContent(): HTMLElement {
  return htmlToElement(`
    <div id="registerkey_examples_text">
      <div class="notice_box_content" id="unusedKeyArea">
        <b>Unused Keys:</b><br>
        <div><ol id="unusedKeys" align="left"></ol></div>
      </div>
      <div class="table-responsive table-condensed">
        <table class="table table-hover hclonely">
          <caption><h2>Redemption Log</h2></caption>
          <thead><tr><th>No.</th><th>Key</th><th>Result</th><th>Details</th><th>Sub</th></tr></thead>
          <tbody></tbody>
        </table>
      </div><br>
    </div>
  `);
}

export function webRedeem(keysCsv: string): void {
  const redeemContent = createRedeemContent();
  showSwalMessage({ title: 'Fetching sessionID...', buttons: { confirm: 'Close' } });

  if (!getSteamSessionID()) {
    handleNoSession(keysCsv, redeemContent);
    return;
  }

  showRedeemDialog(keysCsv, redeemContent);
}

function handleNoSession(keysCsv: string, redeemContent: HTMLElement): void {
  void request<string>({
    method: 'GET',
    url: 'https://store.steampowered.com/account/registerkey'
  }).then(async (response) => {
    if ((response.response?.finalUrl ?? '').includes('login') && !(await updateStoreAuth())) {
      showSwalMessage({
        title: 'Please log in to Steam first!',
        icon: 'warning',
        buttons: { confirm: 'Log In', cancel: 'Close' }
      }).then((value) => {
        if (value) window.open('https://store.steampowered.com/login/', '_blank');
      });
    } else if (response.status === 200) {
      setSteamSessionID(response.text?.match(/g_sessionID = "(.+?)";/)?.[1] || '');
      showRedeemDialog(keysCsv, redeemContent);
    } else {
      showSwalMessage({ title: 'Failed to get sessionID!', icon: 'error', buttons: { confirm: 'Close' } });
    }
  });
}

function showRedeemDialog(keysCsv: string, redeemContent: HTMLElement): void {
  setRedeemRenderRoot(redeemContent);
  showSwalMessage({
    title: 'Redeeming Steam keys...',
    content: redeemContent,
    buttons: { confirm: 'Copy Unused Keys', cancel: 'Close' }
  }).then((value) => {
    const modalContent = document.querySelector('.rh-modal-content');
    const textareaValue = modalContent?.querySelector<HTMLTextAreaElement>('textarea')?.value || '';
    GM_setValue('history', [modalContent?.innerHTML || '', textareaValue]);
    if (value) {
      GM_setClipboard(extractSteamKeys(redeemContent.querySelector('#unusedKeys')?.textContent || '').join(','));
      showSwalMessage({ title: 'Copied!', icon: 'success' });
    }
    clearRedeemRenderRoot(redeemContent);
  });

  redeemKeys(keysCsv);
}

export function redeemSub(raw?: string): void {
  const subText = raw || document.querySelector<HTMLTextAreaElement>('#gameSub')?.value;
  if (!subText) return;

  const ownedPackages: Record<number, boolean> = {};
  document.querySelectorAll<HTMLAnchorElement>('.account_table a').forEach((link) => {
    const match = link.href.match(/javascript:RemoveFreeLicense\( ([0-9]+), '/);
    if (match) ownedPackages[Number(match[1])] = true;
  });

  const freePackages = subText.match(/[\d]{2,}/g) || [];
  let loaded = 0;
  const total = freePackages.length;
  if (total === 0) return;

  const showCompletion = () => {
    if (window.location.href.includes('licenses')) {
      window.open('https://store.steampowered.com/account/licenses/', '_self');
    } else {
      showModal({
        title: 'All SUBs activated! Open your account licenses page to view results?',
        buttons: { cancel: 'Cancel', confirm: 'OK' }
      }).then((value) => {
        if (value) window.open('https://store.steampowered.com/account/licenses/', '_blank');
      });
    }
  };

  const markLoaded = () => {
    loaded++;
    if (loaded >= total) {
      showCompletion();
    } else {
      showModal('Activating…', `Progress: ${loaded}/${total}.`);
    }
  };

  showModal('Running…', 'Please wait for all requests to finish. Ignore any errors until completion.');

  freePackages.forEach((packageText) => {
    const packageId = Number.parseInt(packageText, 10);
    if (ownedPackages[packageId]) {
      markLoaded();
      return;
    }

    void request({
      url: 'https://store.steampowered.com/checkout/addfreelicense',
      method: 'POST',
      data: new URLSearchParams({ action: 'add_to_cart', sessionid: getSteamSessionID() || safeGlobalSessionID(), subid: String(packageId) }),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }
    }).then(markLoaded);
  });
}

export function redeemSubs(): void {
  const key = document.querySelector<HTMLTextAreaElement>('#inputKey')?.value.trim();
  if (key) redeemSub(key);
}

function safeGlobalSessionID(): string {
  try {
    return typeof g_sessionID === 'string' ? g_sessionID : '';
  } catch {
    return '';
  }
}

export function changeStoreCountryFlow(): void {
  void fetchCartData()
    .then((cartData) => {
      const { currentArea, areas } = parseCartData(cartData);
      if (!currentArea || !areas || areas.length < 2) {
        showSwalMessage({ title: 'A VPN/proxy for the target region is required!', icon: 'warning' });
        return;
      }
      showCountryChangeDialog(currentArea, areas);
    })
    .catch(() => showCountryError('Failed to get current country/region!'));

  showSwalMessage({ title: 'Fetching current country/region...', icon: 'info' });
}

function fetchCartData(): Promise<string> {
  return request<string>({ url: 'https://store.steampowered.com/cart/', method: 'GET' }).then((response) => {
    if (!response.ok && !response.text) throw new Error('Failed to fetch cart');
    return response.text ?? '';
  });
}

function decodeHtml(value: string): string {
  const temp = document.createElement('div');
  temp.innerHTML = value;
  return temp.textContent || temp.innerText || '';
}

function parseCartData(data: string): { currentArea?: string; areas?: string[] } {
  const config = JSON.parse(decodeHtml(data.match(/id="valve-ssr-data".+?>([\w\W]+?)<\/script>/)?.[1] || ''));
  const areasInfo = JSON.parse(config.loaderData?.find((LD: string) => {
    return LD.includes('countryOptions');
  }));
  if (!areasInfo.countryOptions || typeof config.UserConfig?.country_code !== 'string') {
    return {};
  }
  const areas = Object.values(areasInfo.countryOptions).filter((area): area is string => {
    return typeof area === 'string' && /^[A-Z]{2}$/.test(area);
  });
  return {
    currentArea: config.UserConfig.country_code,
    areas
  };
}

function showCountryChangeDialog(currentArea: string, areas: string[]): void {
  const content = document.createElement('div');
  content.className = 'rh-country-picker';

  const hint = document.createElement('p');
  hint.className = 'rh-country-picker-hint';
  hint.textContent = 'Select a target country/region to switch immediately.';

  const options = document.createElement('div');
  options.className = 'rh-country-options';
  options.setAttribute('role', 'radiogroup');
  options.setAttribute('aria-label', 'Target country/region (switches immediately on selection)');
  content.append(hint, options);

  areas.forEach((area) => {
    const label = document.createElement('label');
    label.className = 'rh-country-option';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'steam-country';
    radio.value = area;
    radio.checked = area.toUpperCase() === currentArea.toUpperCase();
    radio.addEventListener('change', () => {
      if (radio.checked) void changeCountry(radio.value);
    });

    const name = document.createElement('span');
    name.className = 'rh-country-code';
    name.textContent = area;
    label.append(radio, name);

    if (radio.checked) {
      const badge = document.createElement('span');
      badge.className = 'rh-country-badge';
      badge.textContent = 'Current';
      label.appendChild(badge);
    }

    options.appendChild(label);
  });

  showSwalMessage({
    closeOnClickOutside: false,
    title: `Current Country/Region: ${currentArea}`,
    content,
    buttons: { confirm: 'Close' }
  });
}

export async function changeCountry(country: string): Promise<void> {
  void showSwalMessage({ icon: 'info', title: 'Changing country/region...', buttons: { confirm: 'Close' } });
  const response = await request({
    url: 'https://store.steampowered.com/country/setcountry',
    method: 'POST',
    data: new URLSearchParams({ sessionid: getSteamSessionID() || safeGlobalSessionID(), cc: country }),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }
  });
  if (!response.ok) {
    showCountryError('Failed to change country/region!');
    return;
  }

  const cart = await fetchCartData().then(parseCartData).catch(() => null);
  if (!cart?.currentArea) {
    showCountryError('Failed to get current country/region!');
    return;
  }

  const { currentArea, areas } = cart;
  if (currentArea !== country) {
    showCountryError('Failed to change country/region!');
    return;
  }

  await showSwalMessage({ title: 'Country/region changed successfully!', icon: 'success' });
  showCountryChangeDialog(currentArea, areas ?? []);
}

export const cc = changeStoreCountryFlow;
