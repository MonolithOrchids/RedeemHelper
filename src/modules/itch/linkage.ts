import { showModal } from '../../shared/ui';
import type { ItchLinkage } from './types';

declare const unsafeWindow: Window & typeof globalThis & Record<string, unknown>;

export const ITCH_LINKAGE_CODE_KEY = 'itchLinkageCode';

function isItchLinkage(value: unknown): value is ItchLinkage {
  if (typeof value !== 'function' || value === null) return false;

  const linkage = value as Partial<ItchLinkage>;
  return typeof linkage.connected === 'boolean'
    && typeof linkage.has === 'function'
    && typeof linkage.get === 'function'
    && typeof linkage.add === 'function'
    && typeof linkage.update === 'function'
    && typeof linkage.removeOwned === 'function';
}

export function getItchLinkage(): ItchLinkage | null {
  const linkageCode = GM_getValue<string>(ITCH_LINKAGE_CODE_KEY)?.trim();
  const linkage = linkageCode ? unsafeWindow[linkageCode] : undefined;
  return isItchLinkage(linkage) && linkage.connected ? linkage : null;
}

export async function setItchLinkageCode(): Promise<void> {
  const savedCode = (GM_getValue<string>(ITCH_LINKAGE_CODE_KEY) || '').trim();
  const input = document.createElement('input');
  input.type = 'text';
  input.value = savedCode;
  input.placeholder = 'Global variable name of the itch.io linkage service';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'itch.io Linkage Code');

  const resultPromise = showModal({
    title: 'Enter itch.io Linkage Code',
    text: 'Enter the global variable name that provides the itch.io linkage service.',
    content: input,
    buttons: {
      confirm: 'Save',
      cancel: 'Cancel'
    }
  });
  input.focus();
  input.select();
  const confirmed = await resultPromise;

  if (confirmed !== true) return;

  const linkageCode = input.value.trim();
  GM_setValue(ITCH_LINKAGE_CODE_KEY, linkageCode);

  if (linkageCode && !getItchLinkage()) {
    await showModal({
      title: 'itch.io Linkage Code Unavailable',
      text: 'No connected itch.io linkage service was found. Please verify the linkage code and ensure the companion script is enabled.',
      icon: 'error'
    });
  }
}

export async function isItchOwned(game: string): Promise<boolean> {
  const linkage = getItchLinkage();
  if (!linkage) return false;

  try {
    return Boolean(await linkage.has(game.match(/https?:\/\/(.+?\/[^/]+)/i)?.[1] || ''));
  } catch (error) {
    reportLinkageFailure('ownership check', error);
    return false;
  }
}

export async function removeOwnedItchGames(games: string[]): Promise<string[]> {
  const linkage = getItchLinkage();
  if (!linkage) return [...games];

  try {
    const unownedGames = await linkage.removeOwned([...games].map((game) => game.match(/https?:\/\/(.+?\/[^/]+)/i)?.[1] || ''));
    return Array.isArray(unownedGames) && unownedGames.every((game) => typeof game === 'string')
      ? [...unownedGames].map((game) => `https://${game}`)
      : [...games];
  } catch {
    return [...games];
  }
}

export async function updateItchLinkage(): Promise<void> {
  const linkage = getItchLinkage();
  if (!linkage) return;

  try {
    await linkage.update();
  } catch (error) {
    reportLinkageFailure('update', error);
  }
}

function reportLinkageFailure(operation: string, error: unknown): void {
  try {
    console.warn(`[RedeemHelper] Itch linkage ${operation} failed; continuing without linkage.`, error);
  } catch {
    // Linkage is optional, including its diagnostic path.
  }
}
