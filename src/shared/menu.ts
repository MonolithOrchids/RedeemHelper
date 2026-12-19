export interface MenuHandlers {
  onOpenSettings?: () => void;
  onSteamASF?: () => void;
  onIGBatch?: () => void;
  onItchExtract?: () => void;
  onSetItchLinkageCode?: () => void;
  onGOGBatch?: () => void;
}

export function registerMenus(handlers: MenuHandlers): void {
  const wrapMenuHandler = (handler: () => void) => (): void => {
    if (window.self !== window.top) {
      return;
    }
    handler();
  };

  if (handlers.onOpenSettings) {
    GM_registerMenuCommand('⚙ Steam Settings', wrapMenuHandler(handlers.onOpenSettings));
  }

  if (handlers.onSteamASF) {
    GM_registerMenuCommand('Run ASF Command', wrapMenuHandler(handlers.onSteamASF));
  }

  if (handlers.onIGBatch) {
    GM_registerMenuCommand('Add All IndieGala Links', wrapMenuHandler(handlers.onIGBatch));
  }

  if (handlers.onItchExtract) {
    GM_registerMenuCommand('Claim All itch.io Links', wrapMenuHandler(handlers.onItchExtract));
  }

  if (handlers.onSetItchLinkageCode) {
    GM_registerMenuCommand('Enter itch.io Linkage Code', wrapMenuHandler(handlers.onSetItchLinkageCode));
  }

  if (handlers.onGOGBatch) {
    GM_registerMenuCommand('Claim All GOG Links', wrapMenuHandler(handlers.onGOGBatch));
  }
}
