// ==UserScript==
// @name            RedeemHelper
// @namespace       https://github.com/MonolithOrchids/RedeemHelper
// @author          HCLonely (English fork by MonolithOrchids)
// @description     Unified game key extraction and redemption helper for Steam, IndieGala, itch.io, and GOG.
// @version         4.1.6
// @supportURL      https://github.com/MonolithOrchids/RedeemHelper/issues
// @homepageURL     https://github.com/MonolithOrchids/RedeemHelper
// @updateURL       https://github.com/MonolithOrchids/RedeemHelper/blob/main/RedeemHelper.user.js?raw=true
// @downloadURL     https://github.com/MonolithOrchids/RedeemHelper/blob/main/RedeemHelper.user.js?raw=true
// @icon            https://github.com/MonolithOrchids/RedeemHelper/blob/main/icon.ico?raw=true
// @tag             games

// @match           *://*/*
// @exclude         *://store.steampowered.com/widget/*
// @exclude         *://*googleads*

// @grant           GM_setClipboard
// @grant           GM_addStyle
// @grant           GM_registerMenuCommand
// @grant           GM_setValue
// @grant           GM_getValue
// @grant           GM_xmlhttpRequest
// @grant           GM_cookie
// @grant           unsafeWindow
// @run-at          document-idle
// @connect         www.gog.com
// @connect         www.indiegala.com
// @connect         itch.io
// @connect         store.steampowered.com
// @connect         login.steampowered.com
// @connect         itchclaim.tmbpeter.com
// @connect         shaigrorb.github.io
// @connect         freebies.indiegala.com
// @connect         *
// ==/UserScript==
"use strict";
(() => {
  // src/shared/http.ts
  function request(options) {
    return new Promise((resolve) => {
      const finish = (response, error) => {
        const status = response?.status ?? 0;
        const statusText = response?.statusText ?? (error ? "Error" : "");
        let responseData = response?.response;
        if (options.responseType === "json") {
          if (typeof responseData !== "object" && response?.responseText) {
            try {
              responseData = JSON.parse(response.responseText);
            } catch (_e) {
            }
          }
        }
        resolve({
          ok: status >= 200 && status < 300,
          status,
          statusText,
          data: responseData,
          text: response?.responseText,
          response,
          error
        });
      };
      try {
        options.fetch = options.fetch ?? true;
        GM_xmlhttpRequest({
          timeout: 3e4,
          ...options,
          onload: (response) => finish(response),
          onerror: (response) => finish(response, response),
          ontimeout: (response) => finish(response, new Error("Request timed out")),
          onabort: (response) => finish(response, new Error("Request aborted"))
        });
      } catch (error) {
        finish(null, error);
      }
    });
  }

  // src/shared/observer.ts
  function mountObserver(callback) {
    const observer4 = new MutationObserver(callback);
    observer4.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true
    });
    callback();
    return observer4;
  }

  // src/shared/inlineAction.ts
  function exposeInlineAction(action) {
    let name;
    do {
      name = `f${crypto.getRandomValues(new Uint32Array(2)).join("")}`;
    } while (typeof unsafeWindow[name] !== "undefined");
    unsafeWindow[name] = action;
    return name;
  }
  function setInlineAction(button, actionName) {
    button.setAttribute("onclick", `${actionName}(this)`);
  }

  // src/shared/ui.ts
  var activeModal = null;
  var stylesInjected = false;
  var MODAL_STYLES = `
  .rh-modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(17, 24, 39, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2147483647;
    padding: 12px;
    box-sizing: border-box;
  }

  .rh-modal {
    width: min(92vw, 460px);
    max-height: 85vh;
    overflow: auto;
    border-radius: 12px;
    background: #ffffff;
    color: #111827;
    box-shadow: 0 18px 40px rgba(15, 23, 42, 0.24);
    padding: 20px;
    box-sizing: border-box;
    font-family: inherit;
  }

  .rh-modal-icon {
    margin: 0 0 10px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border-radius: 999px;
    background: #e5e7eb;
    color: #374151;
  }

  .rh-modal-title {
    font-size: 18px;
    font-weight: 600;
    margin: 0 0 10px;
    color: #111827;
  }

  .rh-modal-text,
  .rh-modal-content {
    margin: 0 0 16px;
    line-height: 1.6;
    font-size: 14px;
    color: #374151;
    word-break: break-word;
  }

  .rh-modal-content input:not([type]),
  .rh-modal-content input[type="text"],
  .rh-modal-content input[type="password"],
  .rh-modal-content input[type="number"],
  .rh-modal-content textarea,
  .rh-modal-content select {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    color: #111827;
    background: #ffffff;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 14px;
    line-height: 1.4;
  }

  .rh-modal-content input:not([type]):focus,
  .rh-modal-content input[type="text"]:focus,
  .rh-modal-content input[type="password"]:focus,
  .rh-modal-content input[type="number"]:focus,
  .rh-modal-content textarea:focus,
  .rh-modal-content select:focus {
    outline: 2px solid #93c5fd;
    outline-offset: 1px;
    border-color: #60a5fa;
  }

  .rh-modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    flex-wrap: wrap;
  }

  .rh-country-picker .rh-country-picker-hint {
    margin: 0 0 14px;
    color: #4b5563;
    font-size: 13px;
  }

  .rh-country-picker .rh-country-options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
    gap: 10px;
  }

  .rh-country-picker .rh-country-option {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    min-width: 0;
    margin: 0;
    padding: 12px;
    box-sizing: border-box;
    border: 1px solid #d1d5db;
    border-radius: 10px;
    background: #f9fafb;
    color: #374151;
    cursor: pointer;
    transition: background-color 150ms ease, border-color 150ms ease;
  }

  .rh-country-picker .rh-country-option:hover {
    border-color: #93c5fd;
    background: #eff6ff;
  }

  .rh-country-picker .rh-country-option:has(input:checked) {
    border-color: #2563eb;
    background: #eff6ff;
    color: #1d4ed8;
  }

  .rh-country-picker .rh-country-option:focus-within {
    outline: 2px solid #2563eb;
    outline-offset: 2px;
  }

  .rh-country-picker input[type="radio"] {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: #2563eb;
    cursor: pointer;
  }

  .rh-country-picker .rh-country-code {
    font-size: 15px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .rh-country-picker .rh-country-badge {
    flex-shrink: 0;
    margin-left: auto;
    padding: 2px 8px;
    border-radius: 999px;
    background: #dbeafe;
    color: #1e40af;
    font-size: 12px;
    font-weight: 500;
  }

  @media (prefers-reduced-motion: reduce) {
    .rh-country-picker .rh-country-option {
      transition: none;
    }
  }

  .rh-modal-button {
    border: 1px solid transparent;
    border-radius: 8px;
    padding: 8px 14px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
  }

  .rh-modal-button--primary {
    background: #2563eb;
    color: #ffffff;
  }

  .rh-modal-button--secondary {
    background: #f3f4f6;
    border-color: #d1d5db;
    color: #374151;
  }

  .rh-modal-button--danger {
    background: #dc2626;
    color: #ffffff;
  }

  .rh-modal--success {
    border-top: 3px solid #16a34a;
  }

  .rh-modal--error {
    border-top: 3px solid #dc2626;
  }

  .rh-modal--warning {
    border-top: 3px solid #ea580c;
  }

  .rh-modal--info {
    border-top: 3px solid #2563eb;
  }

  .rh-modal-icon--success {
    background: #dcfce7;
    color: #166534;
  }

  .rh-modal-icon--error {
    background: #fee2e2;
    color: #991b1b;
  }

  .rh-modal-icon--warning {
    background: #ffedd5;
    color: #9a3412;
  }

  .rh-modal-icon--info {
    background: #dbeafe;
    color: #1d4ed8;
  }
`;
  function getModalTone(icon) {
    if (icon === "success" || icon === "error" || icon === "warning" || icon === "info") {
      return icon;
    }
    return void 0;
  }
  function getModalToneClass(icon) {
    const tone = getModalTone(icon);
    return tone ? `rh-modal--${tone}` : "";
  }
  function getButtonRoleClass(key, tone) {
    if (key === "confirm") {
      return tone === "error" ? "rh-modal-button--danger" : "rh-modal-button--primary";
    }
    return "rh-modal-button--secondary";
  }
  function normalizeOptions(optionsOrTitle, text, icon) {
    if (typeof optionsOrTitle === "string") {
      return {
        title: optionsOrTitle,
        text,
        icon
      };
    }
    return optionsOrTitle;
  }
  function injectStyles() {
    if (stylesInjected) return;
    const style = document.createElement("style");
    style.textContent = MODAL_STYLES;
    const mountTarget = document.head ?? document.documentElement;
    mountTarget.appendChild(style);
    stylesInjected = true;
  }
  function closeActiveModal(value) {
    if (!activeModal) return;
    const current = activeModal;
    activeModal = null;
    document.removeEventListener("keydown", current.escHandler);
    current.overlay.remove();
    current.resolve(value);
  }
  function renderModal(options) {
    if (!activeModal) return;
    const { iconEl, titleEl, textEl, contentEl, actionsEl } = activeModal;
    const opts = options;
    const title = opts.titleText ?? opts.title ?? "";
    titleEl.textContent = title;
    titleEl.style.display = title ? "" : "none";
    iconEl.className = `rh-modal-icon${opts.icon ? ` rh-modal-icon--${opts.icon}` : ""}`;
    iconEl.textContent = opts.icon ?? "";
    iconEl.style.display = opts.icon ? "" : "none";
    textEl.textContent = opts.text ?? "";
    textEl.style.display = textEl.textContent ? "" : "none";
    contentEl.replaceChildren();
    if (typeof opts.content === "string") {
      contentEl.textContent = opts.content;
    } else if (opts.content instanceof HTMLElement) {
      contentEl.appendChild(opts.content);
    }
    contentEl.style.display = contentEl.textContent || contentEl.childNodes.length ? "" : "none";
    const toneClass = getModalToneClass(opts.icon);
    const tone = getModalTone(opts.icon);
    activeModal.modal.className = `rh-modal${opts.className ? ` ${opts.className}` : ""}${toneClass ? ` ${toneClass}` : ""}`;
    activeModal.closeOnClickOutside = opts.closeOnClickOutside !== false;
    actionsEl.replaceChildren();
    const buttons = opts.buttons && Object.keys(opts.buttons).length ? opts.buttons : opts.showCancelButton ? {
      confirm: opts.confirmButtonText || "OK",
      cancel: opts.cancelButtonText || "Cancel"
    } : { confirm: "OK" };
    Object.entries(buttons).forEach(([key, config]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `rh-modal-button ${getButtonRoleClass(key, tone)}`;
      button.textContent = typeof config === "string" ? config : config?.text || key;
      button.addEventListener("click", () => {
        if (key === "cancel") {
          closeActiveModal(null);
          return;
        }
        if (key === "confirm") {
          closeActiveModal(true);
          return;
        }
        closeActiveModal(key);
      });
      actionsEl.appendChild(button);
    });
  }
  function showModal(optionsOrTitle, text, icon) {
    injectStyles();
    const options = normalizeOptions(optionsOrTitle, text, icon);
    if (activeModal) {
      closeActiveModal(null);
    }
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "rh-modal-overlay";
      const modal = document.createElement("div");
      modal.className = "rh-modal";
      const iconEl = document.createElement("div");
      iconEl.className = "rh-modal-icon";
      const titleEl = document.createElement("div");
      titleEl.className = "rh-modal-title";
      const textEl = document.createElement("div");
      textEl.className = "rh-modal-text";
      const contentEl = document.createElement("div");
      contentEl.className = "rh-modal-content";
      const actionsEl = document.createElement("div");
      actionsEl.className = "rh-modal-actions";
      modal.append(iconEl, titleEl, textEl, contentEl, actionsEl);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
      const escHandler = (event) => {
        if (event.key === "Escape" && activeModal?.closeOnClickOutside) {
          closeActiveModal(null);
        }
      };
      overlay.addEventListener("click", (event) => {
        if (event.target === overlay && activeModal?.closeOnClickOutside) {
          closeActiveModal(null);
        }
      });
      document.addEventListener("keydown", escHandler);
      activeModal = {
        overlay,
        modal,
        iconEl,
        titleEl,
        textEl,
        contentEl,
        actionsEl,
        resolve,
        closeOnClickOutside: true,
        escHandler
      };
      renderModal(options);
    });
  }
  function updateOrShowModal(options) {
    if (activeModal) {
      renderModal(options);
      return;
    }
    void showModal(options);
  }

  // src/modules/gog/index.ts
  var GOG_BUTTON_CLASS = "gog-claim-button";
  var GOG_PROCESSED_CLASS = "gog-claimed";
  var GOG_CSS = `
.rh-claim-button{
  display:inline-flex;align-items:center;gap:0.25em;
  box-sizing:border-box;height:inherit;align-self:stretch;padding:0 0.85em;
  background:linear-gradient(135deg,#10b981 0%,#047857 100%);
  color:#ffffff !important;
  font-weight:600;font-size:0.85em;line-height:1.35;
  border:1px solid rgba(5,150,105,.85);border-radius:0.5em;
  cursor:pointer;text-decoration:none !important;
  box-shadow:0 2px 5px rgba(4,120,87,.28),inset 0 1px 0 rgba(255,255,255,.16);
  transition:transform 0.2s ease,box-shadow 0.2s ease,filter 0.2s ease;
  vertical-align:middle;
  white-space:nowrap;
  margin-left:0.5em;
}
.rh-claim-button:hover{
  background:linear-gradient(135deg,#14b8a6 0%,#047857 100%);
  box-shadow:0 5px 12px rgba(4,120,87,.34),inset 0 1px 0 rgba(255,255,255,.18);
  transform:translateY(-1px);
  color:#ffffff !important;text-decoration:none !important;
}
.rh-claim-button:active{
  transform:translateY(0);
  box-shadow:0 1px 3px rgba(4,120,87,.28);
}
.rh-claim-button:focus-visible{outline:3px solid rgba(16,185,129,.55);outline-offset:2px;}
@media (prefers-reduced-motion:reduce){.rh-claim-button{transition:none;}}
`;
  var initialized = false;
  var observer = null;
  var claimGOGAction = exposeInlineAction(() => {
    void claimGOGGiveaway("https://www.gog.com/giveaway/claim");
  });
  function isEligibleGOGLink(href) {
    try {
      const url = new URL(href);
      return url.hostname === "www.gog.com" && url.pathname === "/giveaway/claim";
    } catch {
      return false;
    }
  }
  function addButtons() {
    for (const link of Array.from(document.querySelectorAll(`a[href*="gog.com/giveaway/claim"]:not(.${GOG_PROCESSED_CLASS})`))) {
      link.classList.add(GOG_PROCESSED_CLASS);
      const href = link.href;
      if (!isEligibleGOGLink(href)) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = `rh-claim-button ${GOG_BUTTON_CLASS}`;
      setInlineAction(button, claimGOGAction);
      button.textContent = "Claim";
      link.after(button);
    }
  }
  function collectBatchLinks() {
    const links = Array.from(document.querySelectorAll(`a.${GOG_BUTTON_CLASS}`)).map((button) => button.previousElementSibling).filter((sibling) => sibling !== null && sibling.tagName === "A").map((link) => link.href);
    return [...new Set(links)];
  }
  async function claimGOGGiveaway(url) {
    void showModal({
      title: "Claiming GOG giveaway...",
      text: "",
      icon: "info"
    });
    const response = await request({
      url,
      method: "GET",
      // data: '{}',
      headers: {
        // 'Content-Type': 'application/json'
        "sec-fetch-dest": "document",
        "sec-fetch-mode": "navigate",
        "sec-fetch-site": "none"
      },
      responseType: "json"
    });
    if (response.status === 201 || response.status === 409 && response.data?.message === "Already claimed") {
      updateOrShowModal({
        title: "Claimed successfully!",
        text: "",
        icon: "success"
      });
      return true;
    }
    updateOrShowModal({
      title: "Claim failed!",
      text: response.data?.message || `Status code: ${response.status}`,
      icon: "error"
    });
    return false;
  }
  function initGOG() {
    if (initialized) return;
    initialized = true;
    GM_addStyle(GOG_CSS);
    observer = mountObserver(addButtons);
  }
  async function runGOGBatch() {
    addButtons();
    const links = collectBatchLinks();
    const failedLinks = [];
    for (const link of links) {
      const ok = await claimGOGGiveaway(link);
      if (!ok) {
        failedLinks.push(link);
      }
    }
    if (failedLinks.length === 0) {
      void showModal({
        title: "All giveaways claimed!",
        icon: "success"
      });
      return;
    }
    void showModal({
      title: "Some items failed to claim:",
      icon: "warning",
      text: failedLinks.join("\n")
    });
  }

  // src/shared/dom.ts
  function isHost(host) {
    const hosts = Array.isArray(host) ? host : [host];
    const currentHost = window.location.hostname;
    return hosts.some((candidate) => currentHost === candidate || currentHost.endsWith(`.${candidate}`));
  }

  // src/modules/ig/addToLib.ts
  function updateModal(options) {
    updateOrShowModal(options);
  }
  function parseAddToLibraryRequest(pageHtml, href) {
    const pageId = pageHtml.match(/dataToSend\.(gala_page_)?id[\s]*?=[\s]*?'(.*?)';/)?.[2];
    if (!pageId) return null;
    const csrfToken = pageHtml.match(/<input name="csrfmiddlewaretoken".+?value="(.+?)"/)?.[1];
    if (!csrfToken) return null;
    const targetUrl = new URL(href);
    const gameSlug = targetUrl.pathname.replace(/\//g, "");
    const subdomain = targetUrl.hostname.replace(".indiegala.com", "");
    const url = new URL(`/developers/ajax/add-to-library/${pageId}/${gameSlug}/${subdomain}`, targetUrl).href;
    return { url, csrfToken };
  }
  function syncOwnedIndieGalaLinks() {
    const syncIgLib = window.syncIgLib;
    if (typeof syncIgLib !== "function") return;
    void syncIgLib(false, false).then((allGames) => {
      for (const link of Array.from(document.querySelectorAll('a[href*=".indiegala.com/"]'))) {
        link.classList.add("ig-checked");
        try {
          const href = link.href;
          const url = new URL(href);
          if (/^https?:\/\/[\w\d]+?\.indiegala\.com\/.+$/.test(href) && allGames.includes(url.pathname.replace(/\//g, ""))) {
            link.classList.add("ig-owned");
          }
        } catch (error) {
          console.error(error);
        }
      }
    });
  }
  async function promptLogin() {
    const result = await showModal({
      title: "Please log in first!",
      icon: "error",
      showCancelButton: true,
      confirmButtonText: "Log In",
      cancelButtonText: "Close"
    });
    if (result) {
      window.open("https://www.indiegala.com/login", "_blank");
    }
  }
  async function addToIndiegalaLibrary(target) {
    const href = target;
    void showModal({
      title: "Fetching library link...",
      text: href,
      icon: "info"
    });
    const pageResponse = await request({
      url: href,
      method: "GET",
      anonymous: false,
      timeout: 3e4
    });
    if (!pageResponse.text) {
      console.error(pageResponse);
      updateModal({
        title: "Failed to fetch library link!",
        text: href,
        icon: "error"
      });
      return null;
    }
    if (pageResponse.text.includes("loginRedirect")) {
      updateModal({
        title: "Please log in first!",
        text: "https://www.indiegala.com/login",
        icon: "error"
      });
      return null;
    }
    const addRequest = parseAddToLibraryRequest(pageResponse.text, href);
    if (!addRequest) {
      console.error(pageResponse);
      updateModal({
        title: "Failed to get library ID!",
        text: href,
        icon: "error"
      });
      return null;
    }
    updateModal({
      title: "Adding to library...",
      text: href,
      icon: "info"
    });
    const addResponse = await request({
      url: addRequest.url,
      method: "POST",
      responseType: "json",
      nocache: true,
      headers: {
        "content-type": "application/json",
        "X-CSRFToken": addRequest.csrfToken,
        "X-CSRF-Token": addRequest.csrfToken
      },
      timeout: 3e4
    });
    if (addResponse.data?.status === "ok") {
      updateModal({
        title: "Added to library!",
        text: href,
        icon: "success"
      });
      syncOwnedIndieGalaLinks();
      return true;
    }
    if (addResponse.data?.status === "added") {
      updateModal({
        title: "Already in library!",
        text: href,
        icon: "warning"
      });
      return true;
    }
    if (addResponse.data?.status === "login" || addResponse.data?.status === "auth") {
      await promptLogin();
      return false;
    }
    console.error(addResponse);
    updateModal({
      title: "Failed to add to library!",
      text: href,
      icon: "error"
    });
    return null;
  }

  // src/modules/ig/index.ts
  var IG_BUTTON_CLASS = "add-to-library";
  var IG_PROCESSED_CLASS = "ig-add2lib";
  var IG_CSS = `
.${IG_BUTTON_CLASS}{
  display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:inherit;align-self:stretch;
  margin-left:10px;padding:0 13px;border:1px solid rgba(5,150,105,.85);border-radius:8px;
  background:linear-gradient(135deg,#10b981 0%,#047857 100%);color:#fff !important;
  font:600 13px/1.35 system-ui,sans-serif;letter-spacing:.015em;cursor:pointer;
  box-shadow:0 2px 5px rgba(4,120,87,.28),inset 0 1px 0 rgba(255,255,255,.16);transition:transform .18s ease,box-shadow .18s ease,filter .18s ease;
}
.${IG_BUTTON_CLASS}:hover{color:#fff !important;filter:brightness(1.07) saturate(1.06);transform:translateY(-1px);box-shadow:0 5px 12px rgba(4,120,87,.34),inset 0 1px 0 rgba(255,255,255,.18);}
.${IG_BUTTON_CLASS}:active{transform:translateY(0);box-shadow:0 1px 3px rgba(4,120,87,.28);}
.${IG_BUTTON_CLASS}:focus-visible{outline:3px solid rgba(16,185,129,.55);outline-offset:2px;}
@media (prefers-reduced-motion:reduce){.${IG_BUTTON_CLASS}{transition:none;}}
`;
  var initialized2 = false;
  var observer2 = null;
  var addToLibraryAction = exposeInlineAction((element) => {
    void addToIndiegalaLibrary(element.dataset.targetUrl || "");
  });
  function isEligibleIndieGalaLink(href) {
    try {
      const url = new URL(href);
      return /^https?:$/.test(url.protocol) && /^.+?\.indiegala\.com$/.test(url.hostname) && !["/login", "/library"].includes(url.pathname) && url.pathname !== "/";
    } catch {
      return false;
    }
  }
  function addButtons2() {
    for (const link of Array.from(document.querySelectorAll(`a[href*=".indiegala.com/"]:not(.${IG_PROCESSED_CLASS})`))) {
      link.classList.add(IG_PROCESSED_CLASS);
      const href = link.href;
      if (!isEligibleIndieGalaLink(href)) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = IG_BUTTON_CLASS;
      button.dataset.targetUrl = href;
      setInlineAction(button, addToLibraryAction);
      button.textContent = "Add to Library";
      link.after(button);
    }
  }
  function collectBatchLinks2() {
    const links = Array.from(document.querySelectorAll(`button.${IG_BUTTON_CLASS}`)).filter((button) => !button.previousElementSibling?.classList.contains("ig-owned")).map((button) => button.dataset.targetUrl || "").filter(Boolean);
    return [...new Set(links)];
  }
  function initIG() {
    if (initialized2 || isHost("indiegala.com")) return;
    initialized2 = true;
    GM_addStyle(IG_CSS);
    observer2 = mountObserver(addButtons2);
  }
  async function runIGBatch() {
    if (isHost("indiegala.com")) return;
    addButtons2();
    const links = collectBatchLinks2();
    const failedLinks = [];
    for (const link of links) {
      const result = await addToIndiegalaLibrary(link);
      if (result === false) break;
      if (!result) {
        failedLinks.push(link);
      }
    }
    if (failedLinks.length === 0) {
      void showModal({
        title: "All tasks completed!",
        icon: "success"
      });
      return;
    }
    void showModal({
      titleText: "Some tasks failed:",
      icon: "warning",
      text: failedLinks.join("\n")
    });
  }

  // src/modules/itch/linkage.ts
  var ITCH_LINKAGE_CODE_KEY = "itchLinkageCode";
  function isItchLinkage(value) {
    if (typeof value !== "function" || value === null) return false;
    const linkage = value;
    return typeof linkage.connected === "boolean" && typeof linkage.has === "function" && typeof linkage.get === "function" && typeof linkage.add === "function" && typeof linkage.update === "function" && typeof linkage.removeOwned === "function";
  }
  function getItchLinkage() {
    const linkageCode = GM_getValue(ITCH_LINKAGE_CODE_KEY)?.trim();
    const linkage = linkageCode ? unsafeWindow[linkageCode] : void 0;
    return isItchLinkage(linkage) && linkage.connected ? linkage : null;
  }
  async function setItchLinkageCode() {
    const savedCode = (GM_getValue(ITCH_LINKAGE_CODE_KEY) || "").trim();
    const input = document.createElement("input");
    input.type = "text";
    input.value = savedCode;
    input.placeholder = "Global variable name of the itch.io linkage service";
    input.autocomplete = "off";
    input.setAttribute("aria-label", "itch.io Linkage Code");
    const resultPromise = showModal({
      title: "Enter itch.io Linkage Code",
      text: "Enter the global variable name that provides the itch.io linkage service.",
      content: input,
      buttons: {
        confirm: "Save",
        cancel: "Cancel"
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
        title: "itch.io Linkage Code Unavailable",
        text: "No connected itch.io linkage service was found. Please verify the linkage code and ensure the companion script is enabled.",
        icon: "error"
      });
    }
  }
  async function isItchOwned(game) {
    const linkage = getItchLinkage();
    if (!linkage) return false;
    try {
      return Boolean(await linkage.has(game.match(/https?:\/\/(.+?\/[^/]+)/i)?.[1] || ""));
    } catch (error) {
      reportLinkageFailure("ownership check", error);
      return false;
    }
  }
  async function removeOwnedItchGames(games) {
    const linkage = getItchLinkage();
    if (!linkage) return [...games];
    try {
      const unownedGames = await linkage.removeOwned([...games].map((game) => game.match(/https?:\/\/(.+?\/[^/]+)/i)?.[1] || ""));
      return Array.isArray(unownedGames) && unownedGames.every((game) => typeof game === "string") ? [...unownedGames].map((game) => `https://${game}`) : [...games];
    } catch {
      return [...games];
    }
  }
  async function updateItchLinkage() {
    const linkage = getItchLinkage();
    if (!linkage) return;
    try {
      await linkage.update();
    } catch (error) {
      reportLinkageFailure("update", error);
    }
  }
  function reportLinkageFailure(operation, error) {
    try {
      console.warn(`[RedeemHelper] Itch linkage ${operation} failed; continuing without linkage.`, error);
    } catch {
    }
  }

  // src/modules/itch/logging.ts
  var ICON_BY_LEVEL = {
    info: "info",
    success: "success",
    warning: "warning",
    error: "error"
  };
  function reportItch(reporter, message, level = "info", details) {
    if (reporter) {
      reporter({ timestamp: Date.now(), level, message, details });
      return;
    }
    updateOrShowModal({
      title: message,
      text: details,
      icon: ICON_BY_LEVEL[level],
      className: "break-all"
    });
    console.log(details ? `${message}
${details}` : message);
  }

  // src/shared/storage.ts
  var SETTINGS_KEY = "setting";
  var defaultSettings = {
    steam: {
      newTab: false,
      copyListen: true,
      selectListen: true,
      clickListen: true,
      allKeyListen: false,
      asf: false,
      asfProtocol: "http",
      asfHost: "127.0.0.1",
      asfPort: 1242,
      asfPassword: "",
      asfBot: ""
    },
    ig: {
      enableButtons: true
    },
    itch: {
      autoClose: true
    },
    gog: {
      enableButtons: true
    }
  };
  function mergeSettings(settings = {}, base = defaultSettings) {
    return {
      steam: {
        ...base.steam,
        ...settings.steam
      },
      ig: {
        ...base.ig,
        ...settings.ig
      },
      itch: {
        ...base.itch,
        ...settings.itch
      },
      gog: {
        ...base.gog,
        ...settings.gog
      }
    };
  }
  function getSettings() {
    return mergeSettings(GM_getValue(SETTINGS_KEY, {}));
  }
  function setSettings(settings) {
    GM_setValue(SETTINGS_KEY, mergeSettings(settings, getSettings()));
  }

  // src/modules/itch/redeem.ts
  var GAME_URL_RE = /^https?:\/\/.+?\.itch\.io\/[^/?#]+\/?(?:purchase(?:\?.*)?)?$/i;
  var REWARD_PURCHASE_URL_RE = /^https?:\/\/.+?\.itch\.io\/[^/?#]+\/purchase\?[^#]*reward_id=/i;
  var BUNDLE_URL_RE = /^https?:\/\/itch\.io\/s\/\d+\/.+/i;
  var redeemItchAction = exposeInlineAction((element) => {
    void redeemItchGame(element.dataset.targetUrl || "");
  });
  function parseHtml(html) {
    return new DOMParser().parseFromString(html, "text/html");
  }
  function textContent(documentOrElement, selector) {
    return documentOrElement.querySelector(selector)?.textContent?.trim() || "";
  }
  function inputValue(document2, selector) {
    const element = document2.querySelector(selector);
    return element?.value || element?.getAttribute("value") || "";
  }
  function isFreePurchasePage(document2) {
    const buttonMessage = document2.querySelector(".button_message");
    const dollars = buttonMessage?.querySelector(".dollars[itemprop]")?.textContent || "";
    const buyMessage = buttonMessage?.querySelector(".buy_message")?.textContent || "";
    const placeholder = document2.querySelector(".money_input")?.placeholder || "";
    return /0\.00/i.test(dollars) || /0\.00/i.test(placeholder) || /自己出价|Name your own price/i.test(buyMessage);
  }
  function isOwnedPageText(html) {
    return html.includes("purchase_banner_inner");
  }
  function isLinkedDownloadPage(document2) {
    const innerText = textContent(document2, "div.inner_column");
    return /This page is linked|此页面已链接到帐户/i.test(innerText) || document2.querySelector("a.button.download_btn[data-upload_id]") !== null;
  }
  function normalizeGameUrl(target) {
    let url;
    try {
      url = new URL(target, window.location.href);
    } catch {
      return null;
    }
    if (REWARD_PURCHASE_URL_RE.test(url.href)) return url.href;
    if (!GAME_URL_RE.test(url.href)) return null;
    if (url.pathname.endsWith("/purchase")) {
      url.pathname = url.pathname.replace(/\/purchase\/?$/, "");
      url.search = "";
    }
    url.hash = "";
    return url.href.replace(/\/$/, "");
  }
  function requestFailure(url, message, response, reporter) {
    const details = `${url} (${response.status} ${response.statusText || "Request failed"})`;
    reportItch(reporter, message, "error", details);
    return { url, status: "failed", message: details };
  }
  async function checkOwnedAndRedeem(url, reporter) {
    reportItch(reporter, "Checking if game is already owned...", "info", url);
    const response = await request({
      url,
      method: "GET"
    });
    if (response.status === 404) {
      if (response.text?.includes("You do not have access to this page")) {
        return requestFailure(url, "Access denied. The creator may have made this page private!", response, reporter);
      }
      return requestFailure(url, "Game page not found!", response, reporter);
    }
    if (!response.ok || !response.text) {
      return requestFailure(url, "Failed to load game page!", response, reporter);
    }
    if (isOwnedPageText(response.text)) {
      reportItch(reporter, "Game already owned!", "success", url);
      return { url, status: "owned" };
    }
    return purchase(url, reporter);
  }
  async function purchase(url, reporter) {
    try {
      reportItch(reporter, "Loading purchase page...", "info", url);
      const purchaseUrl = url.includes("/purchase") ? url : `${url}/purchase`;
      const response = await request({
        url: purchaseUrl,
        method: "GET"
      });
      if (!response.ok || !response.text) {
        if (response.status === 404) {
          reportItch(reporter, "This game cannot be purchased or claimed!", "warning", url);
          return { url, status: "cannot" };
        }
        return requestFailure(url, "Failed to load purchase page!", response, reporter);
      }
      const document2 = parseHtml(response.text);
      if (!isFreePurchasePage(document2)) {
        reportItch(reporter, "Price is not $0; the promotion may have ended!", "warning", url);
        return { url, status: "expired" };
      }
      const csrfToken = inputValue(document2, '[name="csrf_token"]');
      const rewardId = inputValue(document2, '[name="reward_id"]');
      if (!csrfToken) {
        reportItch(reporter, "Failed to get csrf_token!", "error", url);
        return { url, status: "failed", message: "Missing csrf_token" };
      }
      return download(purchaseUrl.replace(/\/purchase.*/, ""), csrfToken, rewardId, reporter);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      reportItch(reporter, "Claim request failed!", "error", `${url}: ${message}`);
      return { url, status: "failed", message };
    }
  }
  async function download(url, csrfToken, rewardId, reporter) {
    reportItch(reporter, "Requesting download page...", "info", url);
    const body = new URLSearchParams({ csrf_token: csrfToken });
    if (rewardId) body.set("reward_id", rewardId);
    const response = await request({
      url: `${url}/download_url`,
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
      },
      data: body.toString(),
      responseType: "json"
    });
    if (response.ok && response.data?.url) {
      return loadDownload(response.data.url, url, reporter);
    }
    const errorMessage = response.data?.errors?.filter((error) => typeof error === "string").join("\n");
    if (errorMessage) {
      if (errorMessage === "you must buy this game to download") {
        const message = "This game requires purchase!";
        reportItch(reporter, message, "error", url);
        return { url, status: "failed", message };
      }
      reportItch(reporter, errorMessage, "error", url);
      return { url, status: "failed", message: errorMessage };
    }
    return requestFailure(url, "Failed to request download URL!", response, reporter);
  }
  function downloadHeaders(url, referer) {
    return {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
      "Accept-Language": "en-US,en;q=0.9",
      DNT: "1",
      Host: url.hostname,
      Referer: referer,
      "Upgrade-Insecure-Requests": "1"
    };
  }
  async function loadDownload(downloadUrl, referer, reporter) {
    reportItch(reporter, "Loading download page...", "info", referer);
    const url = new URL(downloadUrl);
    const response = await request({
      url: url.href,
      method: "GET",
      headers: downloadHeaders(url, referer)
    });
    if (!response.ok || !response.text) {
      return requestFailure(referer, "Failed to load download page!", response, reporter);
    }
    const document2 = parseHtml(response.text);
    const claimButton = Array.from(document2.querySelectorAll("button.button")).find((button) => /link|claim|链接/i.test(button.textContent || ""));
    const claimForm = document2.querySelector('form[action*="claim-key"]') || claimButton?.closest("form");
    if (isLinkedDownloadPage(document2)) {
      reportItch(reporter, "Claimed successfully!", "success", referer);
      return { url: referer, status: "claimed" };
    } else if (claimForm) {
      const action = claimForm.getAttribute("action");
      const csrfToken = claimForm.querySelector('input[name="csrf_token"]')?.value || "";
      if (action && csrfToken) {
        return claimGame(new URL(action, url.href).href, csrfToken, url.href, referer, reporter);
      } else {
        reportItch(reporter, "Failed to parse claim form!", "error", referer);
        return { url: referer, status: "failed", message: "Invalid claim form" };
      }
    } else if (response.response?.finalUrl?.includes("/register")) {
      reportItch(reporter, "Claim failed; please log in first!", "error", referer);
      return { url: referer, status: "login-required" };
    } else {
      reportItch(reporter, "Claim finished, but result is unknown!", "warning", referer);
      return { url: referer, status: "unknown" };
    }
  }
  async function claimGame(action, token, referer, gameUrl, reporter) {
    reportItch(reporter, "Claiming game...", "info", gameUrl);
    const url = new URL(action);
    const response = await request({
      url: url.href,
      method: "POST",
      headers: {
        ...downloadHeaders(url, referer),
        "Cache-Control": "max-age=0",
        "Content-Type": "application/x-www-form-urlencoded",
        Origin: url.origin
      },
      data: `csrf_token=${encodeURIComponent(token)}`
    });
    if (response.ok && response.text) {
      const document2 = parseHtml(response.text);
      const claimed = isLinkedDownloadPage(document2);
      reportItch(reporter, claimed ? "Claimed successfully!" : "Claim finished, but result is unknown!", claimed ? "success" : "warning", gameUrl);
      const checker = window.checkItchGame;
      if (typeof checker === "function") checker();
      return { url: gameUrl, status: claimed ? "claimed" : "unknown" };
    } else if (response.response?.finalUrl?.includes("/register")) {
      reportItch(reporter, "Please log in first!", "error", gameUrl);
      return { url: gameUrl, status: "login-required" };
    } else {
      return requestFailure(gameUrl, "Claim request failed!", response, reporter);
    }
  }
  function handleItchDownloadPage() {
    for (const button of Array.from(document.querySelectorAll("button.button"))) {
      if (/link|claim|链接/i.test(button.textContent || "")) button.click();
    }
    if (getSettings().itch.autoClose && isLinkedDownloadPage(document)) {
      window.close();
    }
  }
  function injectItchPurchaseButton() {
    const directDownloadButton = document.querySelector("a.direct_download_btn");
    if (/No thanks, just take me to the downloads|不用了，请带我去下载页面/i.test(directDownloadButton?.textContent || "")) {
      directDownloadButton?.click();
      return;
    }
    if (document.querySelector(".purchase_banner_inner") || !isFreePurchasePage(document)) return;
    const buyButton = document.querySelector(".buy_btn");
    if (!buyButton || buyButton.nextElementSibling?.classList.contains("redeem-itch-purchase")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button redeem-itch-purchase";
    button.title = "Free games only";
    button.dataset.targetUrl = buyButton.href;
    setInlineAction(button, redeemItchAction);
    button.textContent = "Background Claim";
    buyButton.after(button);
  }
  async function redeemItchGame(target, reporter, options = {}) {
    reportItch(reporter, "Current game/bundle link:", "info", target);
    if (BUNDLE_URL_RE.test(target)) {
      await redeemItchBundle(target, reporter);
      return { url: target, status: "unknown", message: "Bundle processed" };
    }
    const url = normalizeGameUrl(target);
    if (!url) {
      reportItch(reporter, "Invalid itch.io link, skipped", "warning", target);
      return { url: target, status: "failed", message: "Invalid itch.io URL" };
    }
    if (!options.skipLinkedOwnershipCheck && await isItchOwned(url)) {
      reportItch(reporter, "Game already owned, skipped!", "success", url);
      return { url, status: "owned" };
    }
    const result = await checkOwnedAndRedeem(url, reporter);
    if (!options.deferLinkageUpdate) await updateItchLinkage();
    return result;
  }

  // src/modules/itch/bundle.ts
  var BUNDLE_URL_RE2 = /^https?:\/\/itch\.io\/s\/\d+\/.+/i;
  function parseBundleGames(html, baseUrl) {
    const document2 = new DOMParser().parseFromString(html, "text/html");
    const games = Array.from(document2.querySelectorAll(".game_grid_widget.promo_game_grid a.thumb_link.game_link, a.thumb_link.game_link")).map((link) => new URL(link.href || link.getAttribute("href") || "", baseUrl).href.replace(/\/$/, "")).filter((href) => /^https?:\/\/.+?\.itch\.io\/[^/?#]+$/i.test(href));
    return [...new Set(games)];
  }
  async function getItchBundleGames(url, reporter) {
    reportItch(reporter, "Fetching bundle info...", "info", url);
    const response = await request({
      url,
      method: "GET"
    });
    if (!response.ok || !response.text) {
      reportItch(reporter, "Failed to fetch bundle!", "error", `${url} (${response.status} ${response.statusText})`);
      return [];
    }
    if (response.text.includes("not_active_notification")) {
      reportItch(reporter, "Bundle promotion has ended!", "warning", url);
      return [];
    }
    return parseBundleGames(response.text, url);
  }
  async function redeemItchBundle(url, reporter) {
    if (!BUNDLE_URL_RE2.test(url)) return;
    const games = await getItchBundleGames(url, reporter);
    const originalTotal = games.length;
    const unownedGames = await removeOwnedItchGames(games);
    let completed = 0;
    for (const [index, game] of unownedGames.entries()) {
      await redeemItchGame(game, reporter, {
        skipLinkedOwnershipCheck: true,
        deferLinkageUpdate: true
      });
      completed = index + 1;
      if (originalTotal > 50 && completed % 30 === 0) await updateItchLinkage();
    }
    if (originalTotal <= 50 || completed === 0 || completed % 30 !== 0) await updateItchLinkage();
  }
  async function redeemCurrentItchBundle() {
    const games = Array.from(document.querySelectorAll(".thumb_link.game_link"), (game) => game.href);
    const originalTotal = games.length;
    const unownedGames = await removeOwnedItchGames(games);
    if (unownedGames.length === 0) {
      reportItch(void 0, "All games are already owned!", "success");
      return;
    }
    let completed = 0;
    for (const [index, game] of unownedGames.entries()) {
      await redeemItchGame(game, void 0, {
        skipLinkedOwnershipCheck: true,
        deferLinkageUpdate: true
      });
      completed = index + 1;
      if (originalTotal > 50 && completed % 30 === 0) await updateItchLinkage();
    }
    if (originalTotal <= 50 || completed === 0 || completed % 30 !== 0) await updateItchLinkage();
  }

  // src/modules/itch/extract.ts
  var GAME_LINK_RE = /^https?:\/\/.+?\.itch\.io\/[^/?#]+\/?(?:purchase)?$/i;
  var REWARD_LINK_RE = /^https?:\/\/.+?\.itch\.io\/[^/?#]+\/purchase\?[^#]*reward_id=/i;
  var BUNDLE_LINK_RE = /^https?:\/\/itch\.io\/s\/\d+\/.+/i;
  function normalizeItchHref(href, baseUrl = window.location.href) {
    try {
      const url = new URL(href, baseUrl);
      url.hash = "";
      if (/itch\.io\/(?:b|c)\//i.test(url.href)) return null;
      if (BUNDLE_LINK_RE.test(url.href) || REWARD_LINK_RE.test(url.href)) return url.href.replace(/\/$/, "");
      if (!GAME_LINK_RE.test(url.href)) return null;
      if (url.pathname.endsWith("/purchase")) {
        url.pathname = url.pathname.replace(/\/purchase\/?$/, "");
        url.search = "";
      }
      return url.href.replace(/\/$/, "");
    } catch {
      return null;
    }
  }
  function extractItchHrefs(html, baseUrl) {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const links = Array.from(parsed.querySelectorAll('a[href*="itch.io"]')).map((link) => link.getAttribute("href") || link.href).map((href) => normalizeItchHref(href, baseUrl)).filter((href) => Boolean(href));
    return [...new Set(links)];
  }
  async function prepareItchRedeemQueue(hrefs, reporter) {
    const games = [];
    const bundleCache = /* @__PURE__ */ new Map();
    try {
      for (const href of [...new Set(hrefs)]) {
        reportItch(reporter, "Processing game/bundle link", "info", href);
        if (BUNDLE_LINK_RE.test(href)) {
          let bundleGames = bundleCache.get(href);
          if (!bundleGames) {
            bundleGames = await getItchBundleGames(href, reporter);
            bundleCache.set(href, bundleGames);
          }
          games.push(...bundleGames);
        } else {
          const normalized = normalizeItchHref(href);
          if (normalized) games.push(normalized);
        }
      }
      return [...new Set(games)];
    } finally {
      bundleCache.clear();
      games.length = 0;
    }
  }
  function emptyBatchResult() {
    return { total: 0, claimed: 0, owned: 0, expired: 0, loginRequired: 0, failed: 0, cannot: 0, unknown: 0 };
  }
  async function redeemItchQueue(games, reporter, onProgress, onPrepared) {
    const result = emptyBatchResult();
    const originalTotal = games.length;
    const unownedGames = await removeOwnedItchGames(games);
    onPrepared?.(unownedGames.length, originalTotal - unownedGames.length);
    let completed = 0;
    for (const [index, game] of unownedGames.entries()) {
      const item = await redeemItchGame(game, reporter, {
        skipLinkedOwnershipCheck: true,
        deferLinkageUpdate: true
      });
      completed = index + 1;
      result.total += 1;
      if (item.status === "login-required") result.loginRequired += 1;
      else result[item.status] += 1;
      onProgress?.(item, completed, unownedGames.length);
      if (originalTotal > 50 && completed % 30 === 0) await updateItchLinkage();
      if (item.status === "login-required") {
        reportItch(reporter, "Detected itch.io is not logged in; stopping remaining claims", "error", game);
        break;
      }
    }
    if (originalTotal <= 50 || completed === 0 || completed % 30 !== 0) await updateItchLinkage();
    return result;
  }
  async function extractAndRedeemItchLinks() {
    reportItch(void 0, "Extracting links, please wait...");
    const links = Array.from(document.querySelectorAll('a[href*="itch.io"]')).filter((link) => !link.classList.contains("itch-io-game-link-owned")).map((link) => link.dataset.itchHref || link.href).map((href) => normalizeItchHref(href)).filter((href) => Boolean(href));
    const queue = await prepareItchRedeemQueue(links);
    await redeemItchQueue(queue);
    reportItch(void 0, "All claims completed!", "success");
  }

  // src/modules/itch/itchFreeListSite.json
  var itchFreeListSite_default = [
    "https://itchclaim.tmbpeter.com/",
    "https://shaigrorb.github.io/freetchio/"
  ];

  // src/modules/itch/autoConsole.ts
  var CONFIG_KEY = "itchAutoClaimConfig";
  var RUNTIME_KEY = "itchAutoClaimRuntime";
  var MAX_LOG_ENTRIES = 300;
  var HEARTBEAT_INTERVAL_MS = 3e4;
  var KEEPALIVE_REQUEST_INTERVAL_MS = 4 * 6e4;
  var DEFAULT_CONFIG = {
    sites: [...itchFreeListSite_default],
    intervalHours: 6,
    keepAlive: false
  };
  var EMPTY_STATS = {
    cycles: 0,
    sourceSucceeded: 0,
    sourceFailed: 0,
    rawLinks: 0,
    uniqueLinks: 0,
    total: 0,
    claimed: 0,
    owned: 0,
    expired: 0,
    loginRequired: 0,
    failed: 0,
    cannot: 0,
    pending: 0,
    unknown: 0
  };
  function normalizeConfig(value) {
    const configuredSites = Array.isArray(value?.sites) ? value.sites.filter((site) => itchFreeListSite_default.includes(site)) : DEFAULT_CONFIG.sites;
    const interval = Number(value?.intervalHours);
    return {
      sites: [...new Set(configuredSites)],
      intervalHours: Number.isFinite(interval) && interval >= 0.1 ? interval : DEFAULT_CONFIG.intervalHours,
      keepAlive: typeof value?.keepAlive === "boolean" ? value.keepAlive : DEFAULT_CONFIG.keepAlive
    };
  }
  function loadConfig() {
    return normalizeConfig(GM_getValue(CONFIG_KEY, {}));
  }
  function saveConfig(config) {
    GM_setValue(CONFIG_KEY, {
      sites: [...config.sites],
      intervalHours: config.intervalHours,
      keepAlive: config.keepAlive
    });
  }
  function loadRuntime() {
    const saved = GM_getValue(RUNTIME_KEY, {});
    return {
      running: saved.running === true,
      nextRunAt: Number.isFinite(saved.nextRunAt) ? saved.nextRunAt : null,
      lastRunAt: Number.isFinite(saved.lastRunAt) ? saved.lastRunAt : null
    };
  }
  function saveRuntime(runtime) {
    GM_setValue(RUNTIME_KEY, { ...runtime });
  }
  function formatTime(timestamp) {
    if (!timestamp) return "—";
    return new Date(timestamp).toLocaleString(void 0, { hour12: false });
  }
  function createHeartbeatWorker(onTick) {
    try {
      const source = `setInterval(() => postMessage('tick'), ${HEARTBEAT_INTERVAL_MS}); postMessage('tick');`;
      const objectUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
      const worker = new Worker(objectUrl);
      URL.revokeObjectURL(objectUrl);
      worker.addEventListener("message", onTick);
      return worker;
    } catch {
      return null;
    }
  }
  var CONSOLE_CSS = `
  :host{all:initial;display:block;min-height:100vh;color-scheme:light;font-family:Inter,"Segoe UI",system-ui,sans-serif;color:#172033}
  *{box-sizing:border-box}
  button,input{font:inherit}
  .app{min-height:100vh;background:#f3f6fb;padding:24px}
  .shell{max-width:1180px;margin:0 auto}
  .header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:18px}
  h1{font-size:26px;line-height:1.2;margin:0 0 6px;color:#172033}
  .subtitle{font-size:14px;color:#667085}
  .status{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:999px;background:#fff;border:1px solid #dce3ed;font-size:13px;font-weight:700}
  .dot{width:9px;height:9px;border-radius:50%;background:#98a2b3}.dot.running{background:#16a34a;box-shadow:0 0 0 4px #dcfce7}.dot.error{background:#dc2626}
  .grid{display:grid;grid-template-columns:minmax(310px,0.8fr) minmax(460px,1.2fr);gap:18px;align-items:start}
  .card{background:#fff;border:1px solid #dce3ed;border-radius:14px;box-shadow:0 8px 24px rgba(28,39,60,.06);padding:20px}
  .card-title{font-size:16px;font-weight:750;margin:0 0 16px;color:#172033}
  .field{margin-bottom:18px}.label{display:block;font-size:13px;font-weight:700;margin-bottom:8px;color:#344054}
  .sites{display:grid;gap:9px}.site{display:flex;gap:9px;align-items:flex-start;padding:10px;border:1px solid #e4e9f1;border-radius:9px;background:#f9fbfd;font-size:13px;word-break:break-all}.site input{margin-top:2px}
  .interval-row{display:flex;align-items:center;gap:9px}.interval{width:120px;border:1px solid #cfd8e5;border-radius:8px;padding:9px 10px;color:#172033}
  .switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.switch{position:relative;width:46px;height:25px}.switch input{opacity:0;width:0;height:0}.slider{position:absolute;inset:0;background:#cbd5e1;border-radius:30px;cursor:pointer;transition:.2s}.slider:before{content:"";position:absolute;width:19px;height:19px;left:3px;top:3px;background:white;border-radius:50%;transition:.2s;box-shadow:0 1px 4px rgba(0,0,0,.25)}.switch input:checked + .slider{background:#2563eb}.switch input:checked + .slider:before{transform:translateX(21px)}
  .hint{font-size:12px;line-height:1.55;color:#667085;margin-top:8px}
  .browser-tip{margin-top:10px;padding:10px 11px;border:1px solid #bfdbfe;border-radius:9px;background:#eff6ff;color:#1e3a8a;font-size:12px;line-height:1.6}.browser-tip code{padding:2px 5px;border-radius:5px;background:#dbeafe;color:#1e40af;word-break:break-all}.copy-site{margin-left:7px;border:0;border-radius:6px;padding:3px 7px;background:#2563eb;color:#fff;font-size:11px;font-weight:700;cursor:pointer}
  .actions{display:flex;gap:9px;flex-wrap:wrap}.btn{border:0;border-radius:9px;padding:10px 15px;font-weight:700;cursor:pointer}.primary{background:#2563eb;color:#fff}.primary.stop{background:#dc2626}.secondary{background:#eef2f7;color:#344054}.btn:disabled{opacity:.5;cursor:not-allowed}
  .keepalive{margin-top:18px;border-top:1px solid #edf0f5;padding-top:15px;display:grid;grid-template-columns:1fr auto;gap:8px;font-size:12px}.keepalive span:nth-child(odd){color:#667085}.keepalive span:nth-child(even){font-weight:700;text-align:right}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px}.stat{padding:12px;border-radius:10px;background:#f7f9fc;border:1px solid #e8edf4}.stat b{display:block;font-size:21px;margin-bottom:3px}.stat span{font-size:11px;color:#667085}
  .times{display:flex;gap:18px;flex-wrap:wrap;margin:0 0 16px;font-size:12px;color:#667085}.times b{color:#344054}
  .log-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}.log-actions{display:flex;gap:7px}.mini{border:0;border-radius:7px;background:#eef2f7;color:#344054;padding:6px 9px;font-size:12px;cursor:pointer}
  .logs{height:480px;overflow:auto;background:#111827;border-radius:10px;padding:12px;color:#d1d5db;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}.log{padding:3px 0;border-bottom:1px solid rgba(255,255,255,.04);word-break:break-all}.log .time{color:#7f8ea3}.log .level{display:inline-block;width:62px;font-weight:700}.log.info .level{color:#60a5fa}.log.success .level{color:#4ade80}.log.warning .level{color:#fbbf24}.log.error .level{color:#f87171}.details{color:#aeb8c7}
  @media(max-width:850px){.app{padding:14px}.grid{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,1fr)}.header{align-items:flex-start;flex-direction:column}.logs{height:400px}}
`;
  function mountItchAutoConsole() {
    const host = document.createElement("div");
    host.id = "redeem-helper-itch-auto-console";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
    <style>${CONSOLE_CSS}</style>
    <main class="app"><div class="shell">
      <header class="header"><div><h1>itch.io Auto-Claim Console</h1><div class="subtitle">Concurrently fetch free game lists and sequentially claim itch.io games</div></div><div class="status"><i class="dot"></i><span data-status>Not Started</span></div></header>
      <div class="grid">
        <section class="card"><h2 class="card-title">Settings</h2>
          <div class="field"><span class="label">Source Sites (multi-select)</span><div class="sites" data-sites></div></div>
          <label class="field"><span class="label">Cycle Interval</span><span class="interval-row"><input class="interval" data-interval type="number" min="0.1" step="0.1"><span>hours</span></span></label>
          <div class="field"><div class="switch-row"><span class="label" style="margin:0">Page Keep-Alive</span><label class="switch"><input data-keepalive type="checkbox"><span class="slider"></span></label></div><div class="hint">Uses Screen Wake Lock, a Worker heartbeat, and catch-up runs to avoid sleep; cannot guarantee execution if the browser closes, the system sleeps, or the tab is discarded.</div><div class="browser-tip">Tip: Open browser "Settings → Performance" and add this site to "Always keep these sites active" (or "Never put these sites to sleep"): <code data-current-site></code><button class="copy-site" data-copy-site>Copy Site</button></div></div>
          <div class="actions"><button class="btn primary" data-start>Start Auto-Claim</button><button class="btn secondary" data-run-once>Run Once Now</button></div>
          <div class="keepalive"><span>Wake Lock</span><span data-wake>Disabled</span><span>Worker Heartbeat</span><span data-heartbeat>Not Started</span><span>Page State</span><span data-visibility>Foreground</span><span>Last Heartbeat</span><span data-heartbeat-time>—</span><span>Temp Resources</span><span data-resource>Cleared</span></div>
        </section>
        <section class="card"><div class="log-head"><h2 class="card-title" style="margin:0">Run Statistics</h2><span data-log-count>Logs 0 / ${MAX_LOG_ENTRIES}</span></div>
          <div class="times"><span>Last run: <b data-last-run>—</b></span><span>Next run: <b data-next-run>—</b></span></div>
          <div class="stats">
            <div class="stat"><b data-stat="cycles">0</b><span>Cycles</span></div><div class="stat"><b data-stat="sources">0/0</b><span>Sources OK/Failed</span></div>
            <div class="stat"><b data-stat="rawLinks">0</b><span>Raw Links</span></div><div class="stat"><b data-stat="uniqueLinks">0</b><span>Deduplicated</span></div>
            <div class="stat"><b data-stat="pending">0</b><span>Pending This Cycle (unowned only; requires <a href="https://github.com/HCLonely/Game-library-check" target="_blank">Game-Library-check</a>)</span></div>
            <div class="stat"><b data-stat="claimed">0</b><span>Newly Claimed</span></div><div class="stat"><b data-stat="owned">0</b><span>Already Owned</span></div>
            <div class="stat"><b data-stat="expired">0</b><span>Expired</span></div><div class="stat"><b data-stat="failed">0</b><span>Failed/Login/Unknown</span></div>
          </div>
          <div class="log-head"><h2 class="card-title" style="margin:0">Detailed Logs</h2><div class="log-actions"><button class="mini" data-clear>Clear Logs</button><button class="mini" data-copy>Copy Logs</button></div></div>
          <div class="logs" data-logs></div>
        </section>
      </div>
    </div></main>`;
    document.body.replaceChildren(host);
    document.body.removeAttribute("class");
    document.body.removeAttribute("style");
    document.body.style.margin = "0";
    document.body.style.minWidth = "320px";
    document.title = "itch.io Auto-Claim Console";
    const config = loadConfig();
    let runtime = loadRuntime();
    const stats = { ...EMPTY_STATS };
    const logEntries = [];
    let cycleActive = false;
    let heartbeatWorker = null;
    let wakeLock = null;
    let lastKeepaliveRequestAt = 0;
    const get = (selector) => shadow.querySelector(selector);
    const sitesEl = get("[data-sites]");
    const intervalEl = get("[data-interval]");
    const keepaliveEl = get("[data-keepalive]");
    const startEl = get("[data-start]");
    const runOnceEl = get("[data-run-once]");
    const logsEl = get("[data-logs]");
    const setText = (selector, value) => {
      get(selector).textContent = value;
    };
    const updateStatus = (text, active = false, error = false) => {
      setText("[data-status]", text);
      get(".dot").className = `dot${active ? " running" : ""}${error ? " error" : ""}`;
    };
    const updateRuntimeUi = () => {
      startEl.textContent = runtime.running ? "Stop Auto-Claim" : "Start Auto-Claim";
      startEl.classList.toggle("stop", runtime.running);
      setText("[data-last-run]", formatTime(runtime.lastRunAt));
      setText("[data-next-run]", formatTime(runtime.nextRunAt));
    };
    const updateStats = () => {
      setText('[data-stat="cycles"]', String(stats.cycles));
      setText('[data-stat="sources"]', `${stats.sourceSucceeded}/${stats.sourceFailed}`);
      setText('[data-stat="rawLinks"]', String(stats.rawLinks));
      setText('[data-stat="uniqueLinks"]', String(stats.uniqueLinks));
      setText('[data-stat="pending"]', String(stats.pending));
      setText('[data-stat="claimed"]', String(stats.claimed));
      setText('[data-stat="owned"]', String(stats.owned));
      setText('[data-stat="expired"]', String(stats.expired));
      setText('[data-stat="failed"]', String(stats.failed + stats.loginRequired + stats.unknown));
    };
    const reporter = (entry) => {
      logEntries.push(entry);
      const row = document.createElement("div");
      row.className = `log ${entry.level}`;
      const time = new Date(entry.timestamp).toLocaleTimeString(void 0, { hour12: false });
      row.textContent = `${time}  ${entry.level.toUpperCase().padEnd(7)} ${entry.message}${entry.details ? `  ${entry.details}` : ""}`;
      logsEl.append(row);
      while (logEntries.length > MAX_LOG_ENTRIES) logEntries.shift();
      while (logsEl.childElementCount > MAX_LOG_ENTRIES) logsEl.firstElementChild?.remove();
      setText("[data-log-count]", `Logs ${logEntries.length} / ${MAX_LOG_ENTRIES}`);
      logsEl.scrollTop = logsEl.scrollHeight;
    };
    const persistConfig = () => saveConfig(config);
    const refreshVisibility = () => setText("[data-visibility]", document.hidden ? "Background" : "Foreground");
    const requestWakeLock = async () => {
      if (!config.keepAlive || document.hidden || wakeLock && !wakeLock.released) return;
      try {
        const wakeApi = navigator.wakeLock;
        if (!wakeApi) {
          setText("[data-wake]", "Unsupported");
          return;
        }
        wakeLock = await wakeApi.request("screen");
        setText("[data-wake]", "Active");
        wakeLock.addEventListener("release", () => setText("[data-wake]", "Released"), { once: true });
      } catch {
        setText("[data-wake]", "Request Failed");
      }
    };
    const releaseWakeLock = async () => {
      const current = wakeLock;
      wakeLock = null;
      if (current && !current.released) await current.release().catch(() => void 0);
      setText("[data-wake]", config.keepAlive ? "Released" : "Disabled");
    };
    const keepaliveRequest = async () => {
      if (!runtime.running || !config.keepAlive || !config.sites.length) return;
      if (Date.now() - lastKeepaliveRequestAt < KEEPALIVE_REQUEST_INTERVAL_MS) return;
      lastKeepaliveRequestAt = Date.now();
      const response = await request({ url: config.sites[0], method: "HEAD", timeout: 15e3 });
      if (!response.ok) reporter({ timestamp: Date.now(), level: "warning", message: "Keep-alive request failed", details: `${response.status} ${response.statusText}` });
    };
    const runCycle = async (scheduled) => {
      if (cycleActive || !config.sites.length) {
        if (!config.sites.length) reporter({ timestamp: Date.now(), level: "warning", message: "Please select at least one source site" });
        return;
      }
      cycleActive = true;
      runOnceEl.disabled = true;
      startEl.disabled = scheduled;
      setText("[data-resource]", "In Use");
      updateStatus("Fetching source sites", true);
      reporter({ timestamp: Date.now(), level: "info", message: `Starting auto-claim cycle #${stats.cycles + 1}` });
      let allLinks = [];
      let queue = [];
      let terminatedForLogin = false;
      stats.pending = 0;
      try {
        const sourceResults = await Promise.all(config.sites.map(async (site) => {
          const response = await request({ url: site, method: "GET", timeout: 3e4 });
          if (!response.ok || !response.text) {
            stats.sourceFailed += 1;
            updateStats();
            reporter({ timestamp: Date.now(), level: "error", message: "Failed to fetch source site", details: `${site} (${response.status} ${response.statusText})` });
            return [];
          }
          const links = extractItchHrefs(response.text, site);
          stats.sourceSucceeded += 1;
          stats.rawLinks += links.length;
          updateStats();
          reporter({ timestamp: Date.now(), level: "success", message: `Source fetched successfully; found ${links.length} links`, details: site });
          return links;
        }));
        allLinks = sourceResults.flat();
        updateStatus("Processing links", true);
        queue = await prepareItchRedeemQueue(allLinks, reporter);
        stats.uniqueLinks += queue.length;
        updateStats();
        reporter({ timestamp: Date.now(), level: "info", message: `Links processed: ${allLinks.length} source links, ${queue.length} queued` });
        updateStatus("Claiming sequentially", true);
        const batch = await redeemItchQueue(queue, reporter, (item, completed, total) => {
          stats.total += 1;
          if (item.status === "login-required") stats.loginRequired += 1;
          else stats[item.status] += 1;
          updateStats();
          updateStatus(`Claiming sequentially ${completed}/${total}`, true);
        }, (remaining, removedOwned) => {
          stats.pending = remaining;
          updateStats();
          reporter({
            timestamp: Date.now(),
            level: "info",
            message: `Linkage filter complete: skipped ${removedOwned} owned, ${remaining} left to claim`
          });
        });
        stats.cycles += 1;
        runtime.lastRunAt = Date.now();
        updateStats();
        if (batch.loginRequired > 0) {
          terminatedForLogin = true;
          runtime.running = false;
          runtime.nextRunAt = null;
          stopHeartbeat();
          void releaseWakeLock();
          updateStatus("Login required; stopped", false, true);
        }
        reporter({
          timestamp: Date.now(),
          level: terminatedForLogin ? "error" : "success",
          message: terminatedForLogin ? `Detected logged-out state; stopped this cycle and future runs (${batch.total}/${queue.length} processed)` : `Cycle complete: ${batch.claimed} claimed, ${batch.owned} owned, ${batch.failed + batch.unknown} failed`
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        reporter({ timestamp: Date.now(), level: "error", message: "Cycle execution error", details: message });
        updateStatus("Execution Error", false, true);
      } finally {
        allLinks.length = 0;
        queue.length = 0;
        cycleActive = false;
        runOnceEl.disabled = false;
        startEl.disabled = false;
        setText("[data-resource]", "Cleared");
        if (terminatedForLogin) {
          updateStatus("Login required; stopped", false, true);
        } else if (runtime.running && scheduled) {
          runtime.nextRunAt = Date.now() + config.intervalHours * 60 * 6e4;
          updateStatus("Waiting for next cycle", true);
        } else if (!runtime.running) {
          updateStatus("Not Started");
        }
        saveRuntime(runtime);
        updateRuntimeUi();
        updateStats();
      }
    };
    const heartbeat = () => {
      const now = Date.now();
      setText("[data-heartbeat]", "Healthy");
      setText("[data-heartbeat-time]", new Date(now).toLocaleTimeString(void 0, { hour12: false }));
      if (runtime.running && runtime.nextRunAt && now >= runtime.nextRunAt && !cycleActive) void runCycle(true);
      void keepaliveRequest();
    };
    const startHeartbeat = () => {
      if (heartbeatWorker) return;
      heartbeatWorker = createHeartbeatWorker(heartbeat);
      if (!heartbeatWorker) {
        setText("[data-heartbeat]", "Worker Unavailable");
        return;
      }
      setText("[data-heartbeat]", "Healthy");
    };
    const stopHeartbeat = () => {
      heartbeatWorker?.terminate();
      heartbeatWorker = null;
      setText("[data-heartbeat]", "Not Started");
      setText("[data-heartbeat-time]", "—");
    };
    const start = (resume) => {
      if (!config.sites.length) {
        reporter({ timestamp: Date.now(), level: "warning", message: "Please select at least one source site" });
        return;
      }
      saveConfig(config);
      runtime.running = true;
      startHeartbeat();
      if (config.keepAlive) void requestWakeLock();
      if (resume && runtime.nextRunAt && runtime.nextRunAt > Date.now()) {
        updateStatus("Waiting for next cycle", true);
      } else {
        runtime.nextRunAt = null;
        void runCycle(true);
      }
      saveRuntime(runtime);
      updateRuntimeUi();
    };
    const stop = () => {
      runtime = { ...runtime, running: false, nextRunAt: null };
      saveRuntime(runtime);
      stopHeartbeat();
      void releaseWakeLock();
      updateStatus(cycleActive ? "Stopping after current cycle" : "Stopped");
      updateRuntimeUi();
    };
    itchFreeListSite_default.forEach((site) => {
      const label = document.createElement("label");
      label.className = "site";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = site;
      checkbox.checked = config.sites.includes(site);
      const text = document.createElement("span");
      text.textContent = site;
      checkbox.addEventListener("change", () => {
        config.sites = Array.from(sitesEl.querySelectorAll("input:checked")).map((item) => item.value);
        persistConfig();
      });
      label.append(checkbox, text);
      sitesEl.append(label);
    });
    intervalEl.value = String(config.intervalHours);
    keepaliveEl.checked = config.keepAlive;
    setText("[data-current-site]", window.location.hostname);
    intervalEl.addEventListener("change", () => {
      const value = Number(intervalEl.value);
      config.intervalHours = Number.isFinite(value) && value >= 0.1 ? value : DEFAULT_CONFIG.intervalHours;
      intervalEl.value = String(config.intervalHours);
      persistConfig();
      if (runtime.running && runtime.lastRunAt) {
        runtime.nextRunAt = runtime.lastRunAt + config.intervalHours * 60 * 6e4;
        saveRuntime(runtime);
        updateRuntimeUi();
      }
    });
    keepaliveEl.addEventListener("change", () => {
      config.keepAlive = keepaliveEl.checked;
      persistConfig();
      if (config.keepAlive && runtime.running) void requestWakeLock();
      else void releaseWakeLock();
    });
    startEl.addEventListener("click", () => runtime.running ? stop() : start(false));
    runOnceEl.addEventListener("click", () => void runCycle(false));
    get("[data-clear]").addEventListener("click", () => {
      logEntries.length = 0;
      logsEl.replaceChildren();
      setText("[data-log-count]", `Logs 0 / ${MAX_LOG_ENTRIES}`);
    });
    get("[data-copy]").addEventListener("click", () => {
      const text = logEntries.map((entry) => `${new Date(entry.timestamp).toLocaleString(void 0, { hour12: false })} ${entry.level.toUpperCase()} ${entry.message}${entry.details ? ` ${entry.details}` : ""}`).join("\n");
      GM_setClipboard(text, "text");
    });
    get("[data-copy-site]").addEventListener("click", () => {
      GM_setClipboard(window.location.hostname, "text");
      const button = get("[data-copy-site]");
      button.textContent = "Copied";
      window.setTimeout(() => {
        button.textContent = "Copy Site";
      }, 1500);
    });
    document.addEventListener("visibilitychange", () => {
      refreshVisibility();
      if (!document.hidden && runtime.running && config.keepAlive) void requestWakeLock();
      heartbeat();
    });
    window.addEventListener("pageshow", heartbeat);
    window.addEventListener("focus", heartbeat);
    window.addEventListener("beforeunload", () => saveRuntime(runtime));
    refreshVisibility();
    updateRuntimeUi();
    updateStats();
    if (runtime.running) start(true);
  }

  // src/modules/itch/index.ts
  var ITCH_PROCESSED_CLASS = "redeem-itch-game";
  var ITCH_EXTRACT_BUTTON_ID = "redeem-itch-extract";
  var ITCH_AUTO_CONSOLE_BUTTON_ID = "redeem-itch-auto-console-button";
  var ITCH_EXTRACT_BUTTON_POSITION_KEY = "itchExtractButtonPosition";
  var ITCH_AUTO_CONSOLE_BUTTON_POSITION_KEY = "itchAutoConsoleButtonPosition";
  var EXTERNAL_HOSTS = [.../* @__PURE__ */ new Set([
    "keylol.com",
    "www.steamgifts.com",
    "www.reddit.com",
    "new.isthereanydeal.com",
    "freegames.codes",
    ...itchFreeListSite_default.map((site) => new URL(site).hostname)
  ])];
  var ITCH_CSS = `
.rh-modal.break-all .rh-modal-title{word-wrap:break-word;word-break:break-all;}
.rh-claim-button{
  display:inline-flex;align-items:center;gap:0.25em;
  box-sizing:border-box;height:inherit;align-self:stretch;padding:0 0.85em;
  background:linear-gradient(135deg,#10b981 0%,#047857 100%);
  color:#ffffff !important;
  font-weight:600;font-size:0.85em;line-height:1.35;
  border:1px solid rgba(5,150,105,.85);border-radius:0.5em;
  cursor:pointer;text-decoration:none !important;
  box-shadow:0 2px 5px rgba(4,120,87,.28),inset 0 1px 0 rgba(255,255,255,.16);
  transition:transform 0.2s ease,box-shadow 0.2s ease,filter 0.2s ease;
  vertical-align:middle;
  white-space:nowrap;
  margin-left:0.5em;
}
.rh-claim-button:hover{
  background:linear-gradient(135deg,#14b8a6 0%,#047857 100%);
  box-shadow:0 5px 12px rgba(4,120,87,.34),inset 0 1px 0 rgba(255,255,255,.18);
  transform:translateY(-1px);
  color:#ffffff !important;text-decoration:none !important;
}
.rh-claim-button:active{
  transform:translateY(0);
  box-shadow:0 1px 3px rgba(4,120,87,.28);
}
.rh-claim-button:focus-visible{outline:3px solid rgba(16,185,129,.55);outline-offset:2px;}
@media (prefers-reduced-motion:reduce){.rh-claim-button{transition:none;}}
.freegames-codes .rh-claim-button{margin-top:0.5em !important;margin-left:0 !important;}
.shaigrorb-itch-button{position:relative;height:min-content;right:39px;top:4px;margin-left:0;padding:5px 10px;font-size:13px;}
#redeem-itch-io,.redeem-itch-purchase{box-sizing:border-box;height:inherit;border:1px solid rgba(5,150,105,.85);border-radius:8px;background:linear-gradient(135deg,#10b981 0%,#047857 100%);box-shadow:0 2px 5px rgba(4,120,87,.28),inset 0 1px 0 rgba(255,255,255,.16);transition:transform .18s ease,box-shadow .18s ease,filter .18s ease;}
#redeem-itch-io:hover,.redeem-itch-purchase:hover{filter:brightness(1.07) saturate(1.06);transform:translateY(-1px);box-shadow:0 5px 12px rgba(4,120,87,.34),inset 0 1px 0 rgba(255,255,255,.18);}
#redeem-itch-io:active,.redeem-itch-purchase:active{transform:translateY(0);box-shadow:0 1px 3px rgba(4,120,87,.28);}
#redeem-itch-io:focus-visible,.redeem-itch-purchase:focus-visible{outline:3px solid rgba(16,185,129,.55);outline-offset:2px;}
@media (prefers-reduced-motion:reduce){#redeem-itch-io,.redeem-itch-purchase{transition:none;}}
#${ITCH_EXTRACT_BUTTON_ID},#${ITCH_AUTO_CONSOLE_BUTTON_ID}{position:fixed;right:16px;z-index:2147483647;margin:0;padding:8px 16px;font-size:14px;line-height:1.5;cursor:grab;user-select:none;touch-action:none;}
#${ITCH_EXTRACT_BUTTON_ID}{top:16px;}
#${ITCH_AUTO_CONSOLE_BUTTON_ID}{top:60px;background:linear-gradient(135deg,#2563eb 0%,#1d4ed8 100%);box-shadow:0 1px 3px rgba(37,99,235,0.35);}
#${ITCH_EXTRACT_BUTTON_ID}.rh-dragging,#${ITCH_AUTO_CONSOLE_BUTTON_ID}.rh-dragging{cursor:grabbing;transition:none;transform:none;}
`;
  var initialized3 = false;
  var observer3 = null;
  var redeemItchAction2 = exposeInlineAction((element) => {
    void redeemItchGame(element.dataset.targetUrl || "");
  });
  var redeemItchBundleAction = exposeInlineAction(() => {
    void redeemCurrentItchBundle();
  });
  function isDownloadPage(url) {
    return /^https?:\/\/.+\.itch\.io\/[\w-]+\/download(?:\/.*|\?.*)?$/i.test(url);
  }
  function isPurchasePage(url) {
    return /^https?:\/\/.*?itch\.io\/.*?\/purchase(?:\?.*)?$/i.test(url);
  }
  function isBundlePage(url) {
    return /^https?:\/\/itch\.io\/s\/\d+\/.+/i.test(url);
  }
  function isGamePage(url) {
    return /^https?:\/\/.+?\.itch\.io\/[^/]+$/i.test(url);
  }
  function isEligibleItchHref(href) {
    try {
      const url = new URL(href, window.location.href);
      return /(^|\.)itch\.io$/i.test(url.hostname) && !/itch\.io\/(?:b|c)\//i.test(url.href) && (/^https?:\/\/itch\.io\/s\/\d+\/.+/i.test(url.href) || /^https?:\/\/.+?\.itch\.io\/[^/?#]+\/?(?:purchase(?:\?.*)?)?$/i.test(url.href));
    } catch {
      return false;
    }
  }
  function isItchFreeListSite() {
    const currentUrl = new URL(window.location.href);
    return itchFreeListSite_default.some((site) => {
      const configuredUrl = new URL(site);
      const configuredPath = configuredUrl.pathname.replace(/\/$/, "");
      const currentPath = currentUrl.pathname.replace(/\/$/, "");
      return currentUrl.hostname === configuredUrl.hostname && (currentPath === configuredPath || currentPath.startsWith(`${configuredPath}/`));
    });
  }
  function injectDraggableButton(options) {
    if (document.getElementById(options.id)) return;
    const button = document.createElement("button");
    button.id = options.id;
    button.type = "button";
    button.className = "rh-claim-button";
    button.textContent = options.text;
    button.title = options.title;
    document.body.append(button);
    const clampPosition = (left, top) => ({
      left: Math.max(0, Math.min(left, window.innerWidth - button.offsetWidth)),
      top: Math.max(0, Math.min(top, window.innerHeight - button.offsetHeight))
    });
    const applyPosition = (position) => {
      const clamped = clampPosition(position.left, position.top);
      button.style.left = `${clamped.left}px`;
      button.style.top = `${clamped.top}px`;
      button.style.right = "auto";
    };
    const savedPosition = GM_getValue(options.positionKey, null);
    if (Number.isFinite(savedPosition?.left) && Number.isFinite(savedPosition?.top)) {
      applyPosition({ left: savedPosition.left, top: savedPosition.top });
    }
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let offsetX = 0;
    let offsetY = 0;
    let suppressClick = false;
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      const rect = button.getBoundingClientRect();
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      offsetX = event.clientX - rect.left;
      offsetY = event.clientY - rect.top;
      suppressClick = false;
      button.setPointerCapture(event.pointerId);
      button.classList.add("rh-dragging");
    });
    button.addEventListener("pointermove", (event) => {
      if (event.pointerId !== pointerId) return;
      if (Math.hypot(event.clientX - startX, event.clientY - startY) >= 3) {
        suppressClick = true;
      }
      if (!suppressClick) return;
      event.preventDefault();
      applyPosition({ left: event.clientX - offsetX, top: event.clientY - offsetY });
    });
    const finishDragging = (event) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      button.classList.remove("rh-dragging");
      if (!suppressClick) return;
      const rect = button.getBoundingClientRect();
      const position = clampPosition(rect.left, rect.top);
      applyPosition(position);
      GM_setValue(options.positionKey, position);
    };
    button.addEventListener("pointerup", finishDragging);
    button.addEventListener("pointercancel", finishDragging);
    button.addEventListener("click", (event) => {
      if (suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        suppressClick = false;
        return;
      }
      options.onClick();
    });
    window.addEventListener("resize", () => {
      const rect = button.getBoundingClientRect();
      applyPosition({ left: rect.left, top: rect.top });
    });
  }
  function injectItchActionButtons() {
    injectDraggableButton({
      id: ITCH_EXTRACT_BUTTON_ID,
      text: "Claim All",
      title: "Click to claim all, drag to move",
      positionKey: ITCH_EXTRACT_BUTTON_POSITION_KEY,
      onClick: () => {
        void runItchExtract();
      }
    });
    injectDraggableButton({
      id: ITCH_AUTO_CONSOLE_BUTTON_ID,
      text: "Auto-Claim Console",
      title: "Open Auto-Claim Console, drag to move",
      positionKey: ITCH_AUTO_CONSOLE_BUTTON_POSITION_KEY,
      onClick: () => {
        observer3?.disconnect();
        observer3 = null;
        mountItchAutoConsole();
      }
    });
  }
  function createRedeemButton(href) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.targetUrl = href;
    setInlineAction(button, redeemItchAction2);
    button.textContent = "Claim";
    if (window.location.hostname === "freegames.codes") {
      button.className = "details__buy rh-claim-button";
    } else if (window.location.hostname === "shaigrorb.github.io") {
      button.className = "shaigrorb-itch-button rh-claim-button";
    } else {
      button.className = "rh-claim-button";
    }
    return button;
  }
  function addExternalRedeemButtons() {
    for (const link of Array.from(document.querySelectorAll(`a[href*="itch.io"]:not(.${ITCH_PROCESSED_CLASS})`))) {
      link.classList.add(ITCH_PROCESSED_CLASS);
      const href = link.href;
      if (!isEligibleItchHref(href)) continue;
      const button = createRedeemButton(href);
      if (window.location.hostname === "shaigrorb.github.io") {
        const card = link.closest(".item-card");
        (card || link).after(button);
      } else {
        link.after(button);
      }
    }
  }
  function injectBundleButton() {
    if (document.querySelector("#redeem-itch-io")) return;
    const button = document.createElement("button");
    button.id = "redeem-itch-io";
    button.className = "button";
    setInlineAction(button, redeemItchBundleAction);
    button.textContent = "Background Claim";
    const buyRowButton = document.querySelector(".promotion_buy_row .buy_game_btn");
    if (buyRowButton) {
      button.setAttribute("style", "font-size:15px;letter-spacing:0.025em;padding:0 5px;margin:0 5px");
      buyRowButton.after(button);
      return;
    }
    const countdownRow = document.querySelector(".countdown_row");
    if (!countdownRow) return;
    const wrapper = document.createElement("div");
    wrapper.style.width = "100%";
    button.setAttribute("style", "font-size:15px;letter-spacing:0.025em;padding:0 5px;margin:5px 30%;width:40%;");
    wrapper.append(button);
    countdownRow.prepend(wrapper);
  }
  function injectGameButton() {
    if (document.querySelector("#redeem-itch-io")) return;
    const button = document.createElement("button");
    button.id = "redeem-itch-io";
    button.className = "button";
    button.dataset.targetUrl = window.location.href;
    setInlineAction(button, redeemItchAction2);
    button.textContent = "Background Claim";
    const buyRowButton = document.querySelectorAll(".buy_row .buy_btn");
    if (buyRowButton.length > 0) {
      buyRowButton.forEach((rowButton) => {
        button.setAttribute("style", "font-size:15px;letter-spacing:0.025em;padding:0 5px;margin:0 5px");
        rowButton.after(button);
      });
      return;
    }
  }
  function initItchHostPage() {
    const url = window.location.href;
    if (isDownloadPage(url)) {
      handleItchDownloadPage();
      return;
    }
    if (isPurchasePage(url)) {
      injectItchPurchaseButton();
      return;
    }
    if (isBundlePage(url)) {
      injectBundleButton();
      return;
    }
    if (isGamePage(url)) {
      injectGameButton();
    }
  }
  function initItch() {
    if (initialized3) return;
    initialized3 = true;
    void getItchLinkage();
    GM_addStyle(ITCH_CSS);
    if (isHost("itch.io")) {
      initItchHostPage();
      return;
    }
    if (!isHost(EXTERNAL_HOSTS)) return;
    if (isItchFreeListSite()) injectItchActionButtons();
    document.documentElement.classList.toggle("freegames-codes", window.location.hostname === "freegames.codes");
    observer3 = mountObserver(addExternalRedeemButtons);
  }
  async function runItchExtract() {
    await extractAndRedeemItchLinks();
  }

  // src/shared/regex.ts
  var STEAM_KEY_RE = /\b(?:[A-Z0-9]{5}-){2,4}[A-Z0-9]{5}\b/gi;
  function extractSteamKeys(input) {
    const matches = input.match(STEAM_KEY_RE) ?? [];
    return [...new Set(matches.map((key) => key.toUpperCase()))];
  }

  // src/modules/steam/settings.ts
  function getSteamSettings() {
    const raw = GM_getValue("setting", {});
    if (raw && "steam" in raw) {
      return getSettings().steam;
    }
    if (raw && Object.keys(raw).some((key) => key in defaultSettings.steam)) {
      const migrated = { ...defaultSettings.steam, ...raw };
      if (typeof migrated.asfPort === "string") {
        migrated.asfPort = Number.parseInt(migrated.asfPort, 10) || defaultSettings.steam.asfPort;
      }
      setSettings({ steam: migrated });
      return migrated;
    }
    return getSettings().steam;
  }
  function saveSteamSettings(settings) {
    const next = {
      ...getSteamSettings(),
      ...settings,
      asfPort: Number(settings.asfPort ?? getSteamSettings().asfPort) || defaultSettings.steam.asfPort
    };
    setSettings({ steam: next });
  }
  function showHistory() {
    const history = GM_getValue("history");
    if (Array.isArray(history)) {
      showModal({
        closeOnClickOutside: false,
        className: "swal-user",
        title: "Last Redemption History:",
        content: htmlToElement(history[0]),
        buttons: { confirm: "OK" }
      });
      if (history[1]) {
        setTimeout(() => {
          const textarea = document.querySelector(".rh-modal-content textarea");
          if (textarea) textarea.value = history[1] ?? "";
        }, 0);
      }
    } else {
      showModal({ closeOnClickOutside: false, title: "No redemption history found!", icon: "error", buttons: { cancel: "Close" } });
    }
  }
  function showSwitchKey() {
    const content = htmlToElement(`
    <div class="switch-key">
      <div class="switch-key-left"><p>key</p><p>key</p><p>key</p><input name="keyType" type="radio" value="1"/></div>
      <div class="switch-key-right"><p>&nbsp;</p><p>key,key,key</p><p>&nbsp;</p><input name="keyType" type="radio" value="2"/></div>
    </div>
  `);
    showModal({
      closeOnClickOutside: false,
      title: "Select target key format:",
      content,
      buttons: { confirm: "OK", cancel: "Close" }
    }).then((value) => {
      if (value) {
        const selectedValue = content.querySelector('input[name="keyType"]:checked')?.value;
        if (selectedValue) {
          showSwitchArea(selectedValue);
        } else {
          showModal({ closeOnClickOutside: false, title: "Please select a format to convert keys to!", icon: "warning" }).then(() => showSwitchKey());
        }
      }
    });
    content.querySelectorAll("div").forEach((div) => div.addEventListener("click", () => div.querySelector("input")?.click()));
  }
  function showSwitchArea(type) {
    const textarea = document.createElement("textarea");
    textarea.style.width = "80%";
    textarea.style.height = "100px";
    showModal({
      closeOnClickOutside: false,
      title: "Enter keys to convert:",
      content: textarea,
      buttons: { confirm: "Convert", back: "Back", cancel: "Close" }
    }).then((value) => {
      if (value === "back") {
        showSwitchKey();
      } else if (value) {
        switchKey(textarea.value, type);
      }
    });
  }
  function switchKey(key, type) {
    const keys = extractSteamKeys(key);
    if (type === "1") {
      showKey(keys.join("\n"), type);
    } else if (type === "2") {
      showKey(keys.join(","), type);
    }
  }
  function showKey(key, type) {
    const textarea = document.createElement("textarea");
    textarea.style.width = "80%";
    textarea.style.height = "100px";
    textarea.readOnly = true;
    textarea.value = key;
    textarea.addEventListener("click", () => textarea.select());
    showModal({
      closeOnClickOutside: false,
      icon: "success",
      title: "Converted successfully!",
      content: textarea,
      buttons: { confirm: "Back", cancel: "Close" }
    }).then((value) => {
      if (value) showSwitchArea(type);
    });
  }
  function htmlToElement(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild ?? document.createElement("div");
  }
  function openSteamSettingsDialog() {
    const setting = getSteamSettings();
    const div = htmlToElement(`
    <div id="hclonely-asf">
      <input type="checkbox" name="newTab" ${setting.newTab ? "checked" : ""} title="Disabled when ASF redemption is enabled"/>
      <span title="Disabled when ASF redemption is enabled">Redeem in new tab</span><br/>
      <input type="checkbox" name="copyListen" ${setting.copyListen ? "checked" : ""} title="Prompt to redeem when copying a key"/>
      <span title="Prompt to redeem when copying a key">Capture on copy</span>
      <input type="checkbox" name="selectListen" ${setting.selectListen ? "checked" : ""} title="Show a redeem icon when selecting a key"/>
      <span title="Show a redeem icon when selecting a key">Capture on select</span>
      <input type="checkbox" name="clickListen" ${setting.clickListen ? "checked" : ""} title="Turn clicked keys into redemption links"/>
      <span title="Turn clicked keys into redemption links">Capture on click</span><br/>
      <input type="checkbox" name="allKeyListen" ${setting.allKeyListen ? "checked" : ""} title="Match all Steam keys found on the page"/>
      <span title="Match all Steam keys found on the page">Capture all keys on page</span>
      <div class="rh-modal-title">ASF IPC Settings</div>
      <span>ASF IPC Protocol</span><input type="text" name="asfProtocol" value="${setting.asfProtocol}" placeholder="http or https (default: http)"/><br/>
      <span>ASF IPC Host</span><input type="text" name="asfHost" value="${setting.asfHost}" placeholder="IP or hostname (default: 127.0.0.1)"/><br/>
      <span>ASF IPC Port</span><input type="text" name="asfPort" value="${setting.asfPort}" placeholder="Default: 1242"/><br/>
      <span>ASF IPC Password</span><input type="text" name="asfPassword" value="${setting.asfPassword}" placeholder="ASF IPC password"/><br/>
      <span>ASF Bot Name</span><input type="text" name="asfBot" value="${setting.asfBot}" placeholder="ASF Bot name (optional)"/><br/>
      <input type="checkbox" name="asf" ${setting.asf ? "checked" : ""} title="Disables new-tab redemption by default"/>
      <span title="Disables new-tab redemption by default">Enable ASF redemption</span>
    </div>
  `);
    showModal({
      closeOnClickOutside: false,
      className: "asf-class",
      title: "Global Settings",
      content: div,
      buttons: { save: "Save", showHistory: "Last History", showSwitchKey: "Key Formatter", cancel: "Cancel" }
    }).then((value) => {
      if (value === "save") {
        const next = {};
        div.querySelectorAll("input").forEach((input) => {
          const name = input.name;
          if (!name) return;
          if (input.type === "checkbox") {
            next[name] = input.checked;
          } else if (name === "asfPort") {
            next.asfPort = Number.parseInt(input.value, 10) || defaultSettings.steam.asfPort;
          } else {
            next[name] = input.value;
          }
        });
        saveSteamSettings(next);
        showModal({ closeOnClickOutside: false, icon: "success", title: "Saved!", text: "Refresh the page for changes to take effect.", buttons: { confirm: "OK" } });
      } else if (value === "showHistory") {
        showHistory();
      } else if (value === "showSwitchKey") {
        showSwitchKey();
      }
    });
  }

  // src/modules/steam/asfCommands.generated.ts
  var ASF_COMMANDS_HTML = `<table role="table" class="hclonely">
<thead>
<tr>
<th>Command</th>
<th>Access</th>
<th>Description</th>
<th>Action</th></tr>
</thead>
<tbody>
<tr>
<td><code>2fa [Bots]</code></td>
<td><code>Master</code></td>
<td>Generates temporary <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication">2FA</a></strong> token for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fa [Bots]">Use</button></td></tr>
<tr>
<td><code>2fafinalize [Bots] &lt;ActivationCode&gt;</code></td>
<td><code>Master</code></td>
<td>Finalizes process of assigning new <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances, using SMS/e-mail activation code.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fafinalize [Bots] &lt;ActivationCode&gt;">Use</button></td></tr>
<tr>
<td><code>2fafinalized [Bots] &lt;2FACodeFromApp&gt;</code></td>
<td><code>Master</code></td>
<td>Imports already-finalized <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances, using 2FA token for verification.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fafinalized [Bots] &lt;2FACodeFromApp&gt;">Use</button></td></tr>
<tr>
<td><code>2fafinalizedforce [Bots]</code></td>
<td><code>Master</code></td>
<td>Imports already-finalized <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances, skipping 2FA token verification.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fafinalizedforce [Bots]">Use</button></td></tr>
<tr>
<td><code>2fainit [Bots]</code></td>
<td><code>Master</code></td>
<td>Starts process of assigning new <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fainit [Bots]">Use</button></td></tr>
<tr>
<td><code>2fano [Bots]</code></td>
<td><code>Master</code></td>
<td>Denies all pending <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication">2FA</a></strong> confirmations for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fano [Bots]">Use</button></td></tr>
<tr>
<td><code>2faok [Bots]</code></td>
<td><code>Master</code></td>
<td>Accepts all pending <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication">2FA</a></strong> confirmations for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2faok [Bots]">Use</button></td></tr>
<tr>
<td><code>addlicense [Bots] &lt;Licenses&gt;</code></td>
<td><code>Operator</code></td>
<td>Activates given <code>licenses</code>, explained <strong><a href="#licenses">below</a></strong>, on given bot instances (free games only).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="addlicense [Bots] &lt;Licenses&gt;">Use</button></td></tr>
<tr>
<td><code>balance [Bots]</code></td>
<td><code>Master</code></td>
<td>Shows wallet balance of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="balance [Bots]">Use</button></td></tr>
<tr>
<td><code>bgr [Bots]</code></td>
<td><code>Master</code></td>
<td>Prints information about <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Background-games-redeemer">BGR</a></strong> queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="bgr [Bots]">Use</button></td></tr>
<tr>
<td><code>bgrclear [Bots]</code></td>
<td><code>Master</code></td>
<td>Clears <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Background-games-redeemer">BGR</a></strong> queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="bgrclear [Bots]">Use</button></td></tr>
<tr>
<td><code>encrypt &lt;encryptionMethod&gt; &lt;stringToEncrypt&gt;</code></td>
<td><code>Owner</code></td>
<td>Encrypts the string using provided cryptographic method - further explained <strong><a href="#encrypt-command">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="encrypt &lt;encryptionMethod&gt; &lt;stringToEncrypt&gt;">Use</button></td></tr>
<tr>
<td><code>exit</code></td>
<td><code>Owner</code></td>
<td>Stops whole ASF process.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="exit">Use</button></td></tr>
<tr>
<td><code>farm [Bots]</code></td>
<td><code>Master</code></td>
<td>Restarts cards farming module for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="farm [Bots]">Use</button></td></tr>
<tr>
<td><code>fb [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists apps blacklisted from automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fb [Bots]">Use</button></td></tr>
<tr>
<td><code>fbadd [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Adds given <code>appIDs</code> to apps blacklisted from automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fbadd [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>fbrm [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>appIDs</code> (or <code>all</code>) from apps blacklisted from automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fbrm [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>fq [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists priority farming queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fq [Bots]">Use</button></td></tr>
<tr>
<td><code>fqadd [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Adds given <code>appIDs</code> to priority farming queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fqadd [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>fqrm [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>appIDs</code> (or <code>all</code>) from farming queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fqrm [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>hash &lt;hashingMethod&gt; &lt;stringToHash&gt;</code></td>
<td><code>Owner</code></td>
<td>Generated a hash of the string using provided cryptographic method - further explained <strong><a href="#hash-command">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="hash &lt;hashingMethod&gt; &lt;stringToHash&gt;">Use</button></td></tr>
<tr>
<td><code>help</code></td>
<td><code>FamilySharing</code></td>
<td>Shows help (link to this page).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="help">Use</button></td></tr>
<tr>
<td><code>input [Bots] &lt;Type&gt; &lt;Value&gt;</code></td>
<td><code>Master</code></td>
<td>Sets given input type to given value for given bot instances, works only in <code>Headless</code> mode - further explained <strong><a href="#input-command">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="input [Bots] &lt;Type&gt; &lt;Value&gt;">Use</button></td></tr>
<tr>
<td><code>inventory [Bots]</code></td>
<td><code>Operator</code></td>
<td>Shows inventory summary of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="inventory [Bots]">Use</button></td></tr>
<tr>
<td><code>level [Bots]</code></td>
<td><code>Master</code></td>
<td>Shows Steam account level of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="level [Bots]">Use</button></td></tr>
<tr>
<td><code>loot [Bots]</code></td>
<td><code>Master</code></td>
<td>Sends all <code>LootableTypes</code> Steam community items of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot [Bots]">Use</button></td></tr>
<tr>
<td><code>loot@ [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>LootableTypes</code> Steam community items matching given <code>AppIDs</code> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one). This is the opposite of <code>loot%</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot@ [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>loot% [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>LootableTypes</code> Steam community items apart from given <code>AppIDs</code> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one). This is the opposite of <code>loot@</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot% [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>loot^ [Bots] &lt;AppID&gt; &lt;ContextID&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot^ [Bots] &lt;AppID&gt; &lt;ContextID&gt;">Use</button></td></tr>
<tr>
<td><code>loot&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;Rarities&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> matching given <strong><a href="#recognized-rarities"><code>Rarities</code></a></strong> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;Rarities&gt;">Use</button></td></tr>
<tr>
<td><code>mab [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists apps blacklisted from automatic trading in <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>MatchActively</code></a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="mab [Bots]">Use</button></td></tr>
<tr>
<td><code>mabadd [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Adds given <code>appIDs</code> to apps blacklisted from automatic trading in <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>MatchActively</code></a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="mabadd [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>mabrm [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>appIDs</code> (or <code>all</code>) from apps blacklisted from automatic trading in <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>MatchActively</code></a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="mabrm [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>match [Bots]</code></td>
<td><code>Master</code></td>
<td>Special command for <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>ItemsMatcherPlugin</code></a></strong> which triggers <code>MatchActively</code> routine immediately.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="match [Bots]">Use</button></td></tr>
<tr>
<td><code>nickname [Bots] &lt;Nickname&gt;</code></td>
<td><code>Master</code></td>
<td>Changes Steam nickname of given bot instances to given <code>nickname</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="nickname [Bots] &lt;Nickname&gt;">Use</button></td></tr>
<tr>
<td><code>owns [Bots] &lt;Games&gt;</code></td>
<td><code>Operator</code></td>
<td>Checks if given bot instances already own given <code>games</code>, explained <strong><a href="#owns-games">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="owns [Bots] &lt;Games&gt;">Use</button></td></tr>
<tr>
<td><code>pause [Bots]</code></td>
<td><code>Operator</code></td>
<td>Permanently pauses automatic cards farming module of given bot instances. ASF will not attempt to farm current account in this session, unless you manually <code>resume</code> it, or restart the process.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="pause [Bots]">Use</button></td></tr>
<tr>
<td><code>pause~ [Bots]</code></td>
<td><code>FamilySharing</code></td>
<td>Temporarily pauses automatic cards farming module of given bot instances. Farming will be automatically resumed on the next playing event, or bot disconnect. You can <code>resume</code> farming to unpause it.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="pause~ [Bots]">Use</button></td></tr>
<tr>
<td><code>pause&amp; [Bots] &lt;Seconds&gt;</code></td>
<td><code>Operator</code></td>
<td>Temporarily pauses automatic cards farming module of given bot instances for given amount of <code>seconds</code>. After delay, cards farming module is automatically resumed.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="pause&amp; [Bots] &lt;Seconds&gt;">Use</button></td></tr>
<tr>
<td><code>play [Bots] &lt;AppIDs,GameName&gt;</code></td>
<td><code>Master</code></td>
<td>Switches to manual farming - launches given <code>AppIDs</code> on given bot instances, optionally also with custom <code>GameName</code>. In order for this feature to work properly, your Steam account <strong>must</strong> own a valid license to all the <code>AppIDs</code> that you specify here, this includes F2P games as well. Use <code>reset</code> or <code>resume</code> for returning.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="play [Bots] &lt;AppIDs,GameName&gt;">Use</button></td></tr>
<tr>
<td><code>points [Bots]</code></td>
<td><code>Master</code></td>
<td>Displays number of points in <strong><a href="https://store.steampowered.com/points/shop" rel="nofollow">Steam points shop</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="points [Bots]">Use</button></td></tr>
<tr>
<td><code>privacy [Bots] &lt;Settings&gt;</code></td>
<td><code>Master</code></td>
<td>Changes <strong><a href="https://steamcommunity.com/my/edit/settings" rel="nofollow">Steam privacy settings</a></strong> of given bot instances, to appropriately selected options explained <strong><a href="#privacy-settings">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="privacy [Bots] &lt;Settings&gt;">Use</button></td></tr>
<tr>
<td><code>redeem [Bots] &lt;Keys&gt;</code></td>
<td><code>Operator</code></td>
<td>Redeems given cd-keys or wallet codes on given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="redeem [Bots] &lt;Keys&gt;">Use</button></td></tr>
<tr>
<td><code>redeem^ [Bots] &lt;Modes&gt; &lt;Keys&gt;</code></td>
<td><code>Operator</code></td>
<td>Redeems given cd-keys or wallet codes on given bot instances, using given <code>modes</code> explained <strong><a href="#redeem-modes">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="redeem^ [Bots] &lt;Modes&gt; &lt;Keys&gt;">Use</button></td></tr>
<tr>
<td><code>redeempoints [Bots] &lt;DefinitionIDs&gt;</code></td>
<td><code>Operator</code></td>
<td>Redeems <strong><a href="https://store.steampowered.com/points/shop" rel="nofollow">Steam points</a></strong> for given assets on given bot instances. By default, only free items are allowed, append <code>!</code> character at the end of each <code>DefinitionID</code> that you want to redeem unconditionally, even if paid.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="redeempoints [Bots] &lt;DefinitionIDs&gt;">Use</button></td></tr>
<tr>
<td><code>reset [Bots]</code></td>
<td><code>Master</code></td>
<td>Resets the playing status back to original (previous) state, the command is used during manual farming with <code>play</code> command.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="reset [Bots]">Use</button></td></tr>
<tr>
<td><code>restart</code></td>
<td><code>Owner</code></td>
<td>Restarts ASF process.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="restart">Use</button></td></tr>
<tr>
<td><code>resume [Bots]</code></td>
<td><code>FamilySharing</code></td>
<td>Resumes automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="resume [Bots]">Use</button></td></tr>
<tr>
<td><code>rmlicense [Bots] &lt;Licenses&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>licenses</code>, explained <strong><a href="#licenses">below</a></strong>, on given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="rmlicense [Bots] &lt;Licenses&gt;">Use</button></td></tr>
<tr>
<td><code>start [Bots]</code></td>
<td><code>Master</code></td>
<td>Starts given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="start [Bots]">Use</button></td></tr>
<tr>
<td><code>stats</code></td>
<td><code>Owner</code></td>
<td>Prints process statistics, such as managed memory usage.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="stats">Use</button></td></tr>
<tr>
<td><code>status [Bots]</code></td>
<td><code>FamilySharing</code></td>
<td>Prints status of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="status [Bots]">Use</button></td></tr>
<tr>
<td><code>std [Bots]</code></td>
<td><code>Master</code></td>
<td>Special command for <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/SteamTokenDumperPlugin"><code>SteamTokenDumperPlugin</code></a></strong> which triggers refresh of selected bots and submission of data immediately.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="std [Bots]">Use</button></td></tr>
<tr>
<td><code>stop [Bots]</code></td>
<td><code>Master</code></td>
<td>Stops given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="stop [Bots]">Use</button></td></tr>
<tr>
<td><code>tb [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists blacklisted users from trading module of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="tb [Bots]">Use</button></td></tr>
<tr>
<td><code>tbadd [Bots] &lt;SteamIDs64&gt;</code></td>
<td><code>Master</code></td>
<td>Blacklists given <code>steamIDs</code> from trading module of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="tbadd [Bots] &lt;SteamIDs64&gt;">Use</button></td></tr>
<tr>
<td><code>tbrm [Bots] &lt;SteamIDs64&gt;</code></td>
<td><code>Master</code></td>
<td>Removes blacklist of given <code>steamIDs</code> (or <code>all</code>) from trading module of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="tbrm [Bots] &lt;SteamIDs64&gt;">Use</button></td></tr>
<tr>
<td><code>transfer [Bots] &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>TransferableTypes</code> Steam community items from given bot instances to target bot instance.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer [Bots] &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer@ [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>TransferableTypes</code> Steam community items matching given <code>AppIDs</code> from given bot instances to target bot instance. This is the opposite of <code>transfer%</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer@ [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer% [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>TransferableTypes</code> Steam community items apart from given <code>AppIDs</code> from given bot instances to target bot instance. This is the opposite of <code>transfer@</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer% [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer^ [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> of given bot instances to target bot instance.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer^ [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt; &lt;Rarities&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> matching given <strong><a href="#recognized-rarities"><code>Rarities</code></a></strong> of given bot instances to target bot instance.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt; &lt;Rarities&gt;">Use</button></td></tr>
<tr>
<td><code>unpack [Bots]</code></td>
<td><code>Master</code></td>
<td>Unpacks all booster packs stored in the inventory of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="unpack [Bots]">Use</button></td></tr>
<tr>
<td><code>update [Channel]</code></td>
<td><code>Owner</code></td>
<td>Checks GitHub for new ASF release and updates to it if available. This is normally done automatically every <code>UpdatePeriod</code>. Optional <code>Channel</code> argument specifies the <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#updatechannel"><code>UpdateChannel</code></a></strong>, if not provided defaults to the one set in global config. <code>Channel</code> can end with <code>!</code> character, which will force update available on given channel - including a possibility of e.g. downgrading.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="update [Channel]">Use</button></td></tr>
<tr>
<td><code>updateplugins [Channel] [Plugins]</code></td>
<td><code>Owner</code></td>
<td>Updates selected plugins. Optional <code>Channel</code> property allows you to pick a different <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#updatechannel"><code>UpdateChannel</code></a></strong> for plugin updates, if they support multiple ones. <code>Channel</code> can end with <code>!</code> character, which will force update available on given channel - including a possibility of e.g. downgrading, although exact functionality depends on a particular plugin. When <code>Plugins</code> are not provided, then all plugins considered for automatic updates through <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#pluginsupdatelist"><code>PluginsUpdateList</code></a></strong> and <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#pluginsupdatemode"><code>PluginsUpdateMode</code></a></strong> are updated. If you want to update selected ones, especially those disabled from automatic updates by default, you need to provide <code>Channel</code> as well as <code>Plugins</code> you want to update, then ASF will proceed with updating them regardless of their automatic updates setting.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="updateplugins [Channel] [Plugins]">Use</button></td></tr>
<tr>
<td><code>version</code></td>
<td><code>FamilySharing</code></td>
<td>Prints version of ASF.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="version">Use</button></td></tr>
</tbody>
</table>`;

  // src/modules/steam/asf.ts
  function getASFHeaders(setting = getSteamSettings()) {
    const origin = `${setting.asfProtocol}://${setting.asfHost}:${setting.asfPort}`;
    return {
      accept: "application/json",
      "Content-Type": "application/json",
      Authentication: setting.asfPassword,
      Host: `${setting.asfHost}:${setting.asfPort}`,
      Origin: origin,
      Referer: `${origin}/page/commands`
    };
  }
  function getASFUrl(setting = getSteamSettings()) {
    return `${setting.asfProtocol}://${setting.asfHost}:${setting.asfPort}/Api/Command`;
  }
  function htmlToElement2(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild ?? document.createElement("div");
  }
  function showASFRequired() {
    showModal({
      closeOnClickOutside: false,
      className: "swal-user",
      icon: "warning",
      title: "This feature requires configuring ASF IPC and enabling ASF in settings!",
      buttons: { confirm: "OK" }
    });
  }
  function normalizeASFCommandFromTable(rawCommand, asfBot) {
    const command = rawCommand.trim().replace(/^!/, "");
    if (!command) return "";
    if (asfBot.trim()) {
      return `!${command.replace(/\[Bots\]/g, asfBot.trim())}`;
    }
    return `!${command}`;
  }
  function asfSend(command = "") {
    const setting = getSteamSettings();
    if (!setting.asf) {
      showASFRequired();
      return;
    }
    const input = document.createElement("input");
    input.placeholder = "Enter ASF command";
    input.value = command ? `!${command.replace(/^!/, "")}` : "";
    const modalPromise = showModal({
      closeOnClickOutside: false,
      className: "swal-user",
      text: "Enter the ASF command to execute below:",
      content: input,
      buttons: {
        test: "Test Connection",
        redeem: "Redeem Keys",
        pause: "Pause Farming",
        resume: "Resume Farming",
        "2fa": "Get 2FA",
        "2faok": "2faok",
        more: "More Commands",
        confirm: "OK",
        cancel: "Cancel"
      }
    });
    requestAnimationFrame(() => input.focus());
    modalPromise.then((value) => {
      switch (value) {
        case "redeem":
          swalRedeem();
          break;
        case "pause":
        case "resume":
        case "2fa":
        case "2faok":
          asfRedeem(`!${value}`);
          break;
        case "test":
          asfTest();
          break;
        case "more":
          showASFCommands();
          break;
        case null:
        case void 0:
          break;
        default: {
          const inputValue2 = input.value.trim();
          if (!inputValue2) {
            showModal({ closeOnClickOutside: false, title: "ASF command cannot be empty!", icon: "warning", buttons: { confirm: "OK" } }).then(() => asfSend(command));
          } else {
            asfRedeem(inputValue2);
          }
        }
      }
    });
  }
  function showASFCommands() {
    const content = htmlToElement2(ASF_COMMANDS_HTML);
    content.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest("button.rh-asf-use[data-command]");
      if (!button) return;
      const setting = getSteamSettings();
      const normalizedCommand = normalizeASFCommandFromTable(button.dataset.command ?? "", setting.asfBot ?? "");
      if (!normalizedCommand) return;
      asfSend(normalizedCommand);
    });
    showModal({
      closeOnClickOutside: false,
      className: "swal-user",
      text: "ASF Commands",
      content,
      buttons: { confirm: "Back", cancel: "Close" }
    }).then((value) => {
      if (value) asfSend();
    });
  }
  function swalRedeem() {
    const textarea = document.createElement("textarea");
    textarea.id = "keyText";
    textarea.className = "asf-output";
    showModal({
      closeOnClickOutside: false,
      className: "swal-user",
      title: "Enter Steam keys to redeem:",
      content: textarea,
      buttons: { confirm: "Redeem", cancel: "Back" }
    }).then((value) => {
      if (value) {
        const keys = extractSteamKeys(textarea.value.trim());
        if (keys.length > 0) {
          const setting = getSteamSettings();
          const asfBot = setting.asfBot ? `${setting.asfBot} ` : "";
          asfRedeem(`!redeem ${asfBot}${keys.join(",")}`);
        } else {
          showModal({ closeOnClickOutside: false, title: "Steam keys cannot be empty!", icon: "error", buttons: { confirm: "Back", cancel: "Close" } }).then((v) => {
            if (v) swalRedeem();
          });
        }
      } else {
        asfSend();
      }
    });
  }
  function asfTest() {
    const setting = getSteamSettings();
    if (!setting.asf) {
      showModal({ closeOnClickOutside: false, title: "Please enable ASF in settings first.", icon: "warning", buttons: { confirm: "OK" } });
      return;
    }
    const apiUrl = getASFUrl(setting);
    showModal({ closeOnClickOutside: false, title: "ASF Connection Test", text: `Attempting to connect to "${apiUrl}"`, buttons: { confirm: "OK" } });
    void request({
      method: "POST",
      url: apiUrl,
      data: '{"Command":"!stats"}',
      responseType: "json",
      headers: getASFHeaders(setting)
    }).then(({ status, data, text }) => {
      if (status === 200) {
        if (data?.Success === true && data.Message === "OK" && data.Result) {
          showModal({ closeOnClickOutside: false, title: "ASF connected successfully!", icon: "success", text: `Endpoint: "${apiUrl}"
Response: "${data.Result.trim()}"`, buttons: { confirm: "OK" } });
        } else if (data?.Message) {
          showModal({ closeOnClickOutside: false, title: "ASF connected?", icon: "info", text: `Endpoint: "${apiUrl}"
Response: "${data.Message.trim()}"`, buttons: { confirm: "OK" } });
        } else {
          showModal({ closeOnClickOutside: false, title: "ASF connection failed!", icon: "error", text: `Endpoint: "${apiUrl}"
Response: "${text ?? ""}"`, buttons: { confirm: "OK" } });
        }
      } else {
        showModal({ closeOnClickOutside: false, title: `ASF connection failed: ${status}`, icon: "error", text: `Endpoint: "${apiUrl}"`, buttons: { confirm: "OK" } });
      }
    });
  }
  function asfRedeem(command) {
    const setting = getSteamSettings();
    const apiUrl = getASFUrl(setting);
    const textarea = document.createElement("textarea");
    textarea.className = "asf-output";
    textarea.readOnly = true;
    const isRedeemCommand = /!redeem/gim.test(command);
    showModal({
      closeOnClickOutside: false,
      className: "swal-user",
      text: `Running ASF command: ${command}`,
      content: textarea,
      buttons: isRedeemCommand ? { confirm: "Copy Unused Keys", cancel: "Close" } : { confirm: "OK" }
    }).then((value) => {
      if (!isRedeemCommand) return;
      GM_setValue("history", [document.querySelector(".rh-modal-content")?.innerHTML ?? "", textarea.value]);
      if (value) {
        const unusedKeys = textarea.value.split(/[(\r\n)\r\n]+/).filter((line) => /未使用|Unused/i.test(line)).join(",");
        if (unusedKeys) {
          GM_setClipboard(extractSteamKeys(unusedKeys).join(","));
          showModal({ title: "Copied!", icon: "success" });
        }
      }
    });
    void request({
      method: "POST",
      url: apiUrl,
      data: JSON.stringify({ Command: command }),
      responseType: "json",
      headers: getASFHeaders(setting)
    }).then(({ status, data, text, error }) => {
      if (status === 200) {
        if (data?.Success && data.Message === "OK" && data.Result) {
          textarea.value += `${data.Result.trim()} 
`;
        } else if (data?.Message) {
          textarea.value += `${data.Message.trim()} 
`;
        } else {
          textarea.value += text ?? "";
        }
        return;
      }
      showModal({
        closeOnClickOutside: false,
        className: "swal-user",
        title: `Failed to execute ASF command (${command})! Please check your ASF settings.`,
        text: text || String(error ?? status),
        icon: "error",
        buttons: { confirm: "Close" }
      });
    });
  }
  function openASFDialog() {
    asfSend();
  }

  // src/modules/steam/steamWeb.ts
  var STEAM_HOSTS = {
    STORE: "store.steampowered.com",
    LOGIN: "login.steampowered.com"
  };
  function showSwalMessage(options) {
    return showModal({ className: "swal-user", closeOnClickOutside: false, ...options });
  }
  function showCountryError(title) {
    void showSwalMessage({ title, icon: "error", closeOnClickOutside: true, buttons: { confirm: "Close" } });
  }
  function htmlToElement3(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild ?? document.createElement("div");
  }
  async function refreshToken() {
    const formData = new FormData();
    formData.append("redir", `https://${STEAM_HOSTS.STORE}/`);
    const response = await request({
      url: `https://${STEAM_HOSTS.LOGIN}/jwt/ajaxrefresh`,
      method: "POST",
      responseType: "json",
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
  async function setStoreToken(param) {
    const formData = new FormData();
    formData.append("steamID", param.steamID);
    formData.append("nonce", param.nonce);
    formData.append("redir", param.redir);
    formData.append("auth", param.auth);
    const response = await request({
      url: `https://${STEAM_HOSTS.STORE}/login/settoken`,
      method: "POST",
      headers: {
        Accept: "application/json, text/plain, */*",
        Host: STEAM_HOSTS.STORE,
        Origin: `https://${STEAM_HOSTS.STORE}`
      },
      data: formData
    });
    return response.status === 200;
  }
  async function updateStoreAuth(retry = false) {
    const response = await request({
      url: `https://${STEAM_HOSTS.STORE}/`,
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
        "Cache-Control": "max-age=0",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Upgrade-Insecure-Requests": "1"
      },
      fetch: false,
      redirect: "manual"
    });
    const html = response.text ?? "";
    if (response.status === 200) {
      if (!html.includes("data-miniprofile=")) {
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
  function createRedeemContent() {
    return htmlToElement3(`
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
  function webRedeem(keysCsv) {
    const redeemContent = createRedeemContent();
    showSwalMessage({ title: "Fetching sessionID...", buttons: { confirm: "Close" } });
    if (!getSteamSessionID()) {
      handleNoSession(keysCsv, redeemContent);
      return;
    }
    showRedeemDialog(keysCsv, redeemContent);
  }
  function handleNoSession(keysCsv, redeemContent) {
    void request({
      method: "GET",
      url: "https://store.steampowered.com/account/registerkey"
    }).then(async (response) => {
      if ((response.response?.finalUrl ?? "").includes("login") && !await updateStoreAuth()) {
        showSwalMessage({
          title: "Please log in to Steam first!",
          icon: "warning",
          buttons: { confirm: "Log In", cancel: "Close" }
        }).then((value) => {
          if (value) window.open("https://store.steampowered.com/login/", "_blank");
        });
      } else if (response.status === 200) {
        setSteamSessionID(response.text?.match(/g_sessionID = "(.+?)";/)?.[1] || "");
        showRedeemDialog(keysCsv, redeemContent);
      } else {
        showSwalMessage({ title: "Failed to get sessionID!", icon: "error", buttons: { confirm: "Close" } });
      }
    });
  }
  function showRedeemDialog(keysCsv, redeemContent) {
    setRedeemRenderRoot(redeemContent);
    showSwalMessage({
      title: "Redeeming Steam keys...",
      content: redeemContent,
      buttons: { confirm: "Copy Unused Keys", cancel: "Close" }
    }).then((value) => {
      const modalContent = document.querySelector(".rh-modal-content");
      const textareaValue = modalContent?.querySelector("textarea")?.value || "";
      GM_setValue("history", [modalContent?.innerHTML || "", textareaValue]);
      if (value) {
        GM_setClipboard(extractSteamKeys(redeemContent.querySelector("#unusedKeys")?.textContent || "").join(","));
        showSwalMessage({ title: "Copied!", icon: "success" });
      }
      clearRedeemRenderRoot(redeemContent);
    });
    redeemKeys(keysCsv);
  }
  function redeemSub(raw) {
    const subText = raw || document.querySelector("#gameSub")?.value;
    if (!subText) return;
    const ownedPackages = {};
    document.querySelectorAll(".account_table a").forEach((link) => {
      const match = link.href.match(/javascript:RemoveFreeLicense\( ([0-9]+), '/);
      if (match) ownedPackages[Number(match[1])] = true;
    });
    const freePackages = subText.match(/[\d]{2,}/g) || [];
    let loaded = 0;
    const total = freePackages.length;
    if (total === 0) return;
    const showCompletion = () => {
      if (window.location.href.includes("licenses")) {
        window.open("https://store.steampowered.com/account/licenses/", "_self");
      } else {
        showModal({
          title: "All SUBs activated! Open your account licenses page to view results?",
          buttons: { cancel: "Cancel", confirm: "OK" }
        }).then((value) => {
          if (value) window.open("https://store.steampowered.com/account/licenses/", "_blank");
        });
      }
    };
    const markLoaded = () => {
      loaded++;
      if (loaded >= total) {
        showCompletion();
      } else {
        showModal("Activating…", `Progress: ${loaded}/${total}.`);
      }
    };
    showModal("Running…", "Please wait for all requests to finish. Ignore any errors until completion.");
    freePackages.forEach((packageText) => {
      const packageId = Number.parseInt(packageText, 10);
      if (ownedPackages[packageId]) {
        markLoaded();
        return;
      }
      void request({
        url: "https://store.steampowered.com/checkout/addfreelicense",
        method: "POST",
        data: new URLSearchParams({ action: "add_to_cart", sessionid: getSteamSessionID() || safeGlobalSessionID(), subid: String(packageId) }),
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" }
      }).then(markLoaded);
    });
  }
  function redeemSubs() {
    const key = document.querySelector("#inputKey")?.value.trim();
    if (key) redeemSub(key);
  }
  function safeGlobalSessionID() {
    try {
      return typeof g_sessionID === "string" ? g_sessionID : "";
    } catch {
      return "";
    }
  }
  function changeStoreCountryFlow() {
    void fetchCartData().then((cartData) => {
      const { currentArea, areas } = parseCartData(cartData);
      if (!currentArea || !areas || areas.length < 2) {
        showSwalMessage({ title: "A VPN/proxy for the target region is required!", icon: "warning" });
        return;
      }
      showCountryChangeDialog(currentArea, areas);
    }).catch(() => showCountryError("Failed to get current country/region!"));
    showSwalMessage({ title: "Fetching current country/region...", icon: "info" });
  }
  function fetchCartData() {
    return request({ url: "https://store.steampowered.com/cart/", method: "GET" }).then((response) => {
      if (!response.ok && !response.text) throw new Error("Failed to fetch cart");
      return response.text ?? "";
    });
  }
  function decodeHtml(value) {
    const temp = document.createElement("div");
    temp.innerHTML = value;
    return temp.textContent || temp.innerText || "";
  }
  function parseCartData(data) {
    const config = JSON.parse(decodeHtml(data.match(/id="valve-ssr-data".+?>([\w\W]+?)<\/script>/)?.[1] || ""));
    const areasInfo = JSON.parse(config.loaderData?.find((LD) => {
      return LD.includes("countryOptions");
    }));
    if (!areasInfo.countryOptions || typeof config.UserConfig?.country_code !== "string") {
      return {};
    }
    const areas = Object.values(areasInfo.countryOptions).filter((area) => {
      return typeof area === "string" && /^[A-Z]{2}$/.test(area);
    });
    return {
      currentArea: config.UserConfig.country_code,
      areas
    };
  }
  function showCountryChangeDialog(currentArea, areas) {
    const content = document.createElement("div");
    content.className = "rh-country-picker";
    const hint = document.createElement("p");
    hint.className = "rh-country-picker-hint";
    hint.textContent = "Select a target country/region to switch immediately.";
    const options = document.createElement("div");
    options.className = "rh-country-options";
    options.setAttribute("role", "radiogroup");
    options.setAttribute("aria-label", "Target country/region (switches immediately on selection)");
    content.append(hint, options);
    areas.forEach((area) => {
      const label = document.createElement("label");
      label.className = "rh-country-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "steam-country";
      radio.value = area;
      radio.checked = area.toUpperCase() === currentArea.toUpperCase();
      radio.addEventListener("change", () => {
        if (radio.checked) void changeCountry(radio.value);
      });
      const name = document.createElement("span");
      name.className = "rh-country-code";
      name.textContent = area;
      label.append(radio, name);
      if (radio.checked) {
        const badge = document.createElement("span");
        badge.className = "rh-country-badge";
        badge.textContent = "Current";
        label.appendChild(badge);
      }
      options.appendChild(label);
    });
    showSwalMessage({
      closeOnClickOutside: false,
      title: `Current Country/Region: ${currentArea}`,
      content,
      buttons: { confirm: "Close" }
    });
  }
  async function changeCountry(country) {
    void showSwalMessage({ icon: "info", title: "Changing country/region...", buttons: { confirm: "Close" } });
    const response = await request({
      url: "https://store.steampowered.com/country/setcountry",
      method: "POST",
      data: new URLSearchParams({ sessionid: getSteamSessionID() || safeGlobalSessionID(), cc: country }),
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" }
    });
    if (!response.ok) {
      showCountryError("Failed to change country/region!");
      return;
    }
    const cart = await fetchCartData().then(parseCartData).catch(() => null);
    if (!cart?.currentArea) {
      showCountryError("Failed to get current country/region!");
      return;
    }
    const { currentArea, areas } = cart;
    if (currentArea !== country) {
      showCountryError("Failed to change country/region!");
      return;
    }
    await showSwalMessage({ title: "Country/region changed successfully!", icon: "success" });
    showCountryChangeDialog(currentArea, areas ?? []);
  }

  // src/modules/steam/redeem.ts
  var FAILURE_DETAILS = {
    14: "Invalid key",
    15: "Duplicate key",
    53: "Rate limited",
    13: "Region locked",
    9: "Already owned",
    24: "Missing base game",
    36: "Requires PS3?",
    50: "Steam Wallet code"
  };
  var UNUSED_KEY_REASONS = ["Rate limited", "Region locked", "Already owned", "Missing base game", "Other error", "Unknown error", "Network error or timeout"];
  var AUTO_DIVIDE_NUM = 9;
  var WAITING_SECONDS = 20;
  var state = {
    allUnusedKeys: [],
    keyCount: 0,
    recvCount: 0,
    renderRoot: null,
    popupFlow: false,
    sessionID: ""
  };
  var texts = {
    fail: "Failed",
    success: "Success",
    network: "Network error or timeout",
    line: "—",
    nothing: "",
    others: "Other error",
    redeeming: "Redeeming",
    waiting: "Waiting"
  };
  function getSessionID() {
    if (state.sessionID) return state.sessionID;
    try {
      state.sessionID = typeof g_sessionID === "string" ? g_sessionID : "";
    } catch {
      state.sessionID = "";
    }
    return state.sessionID;
  }
  function setSteamSessionID(sessionID) {
    state.sessionID = sessionID;
  }
  function getSteamSessionID() {
    return getSessionID();
  }
  function setRedeemRenderRoot(root, popupFlow = true) {
    state.renderRoot = root;
    state.popupFlow = popupFlow;
    state.keyCount = 0;
    state.recvCount = 0;
    state.allUnusedKeys = [];
  }
  function clearRedeemRenderRoot(root) {
    if ((!root || state.renderRoot === root) && state.recvCount >= state.keyCount) {
      state.renderRoot = null;
      state.popupFlow = false;
    }
  }
  function queryRedeemRoot(selector) {
    return (state.renderRoot ?? document).querySelector(selector);
  }
  function queryRedeemRootAll(selector) {
    return (state.renderRoot ?? document).querySelectorAll(selector);
  }
  function table() {
    return queryRedeemRoot("table");
  }
  function tbody() {
    return queryRedeemRoot("tbody");
  }
  function createCell(tag, html, className) {
    const cell = document.createElement(tag);
    if (className) cell.className = className;
    cell.innerHTML = html;
    return cell;
  }
  function createSubCell(subId, subName) {
    const cell = document.createElement("td");
    if (subId === 0) {
      cell.textContent = "—";
      return cell;
    }
    const code = document.createElement("code");
    code.textContent = String(subId);
    const link = document.createElement("a");
    link.href = `https://steamdb.info/sub/${subId}/`;
    link.target = "_blank";
    link.textContent = subName;
    cell.append(code, " ", link);
    return cell;
  }
  function setUnusedKeys(key, success, reason, subId, subName) {
    const unusedKeys = queryRedeemRoot("#unusedKeys");
    if (!unusedKeys) return;
    if (success && state.allUnusedKeys.includes(key)) {
      state.allUnusedKeys = state.allUnusedKeys.filter((keyItem) => keyItem !== key);
      unusedKeys.querySelectorAll("li").forEach((li) => {
        if (li.textContent?.includes(key)) li.remove();
      });
    } else if (!success && !state.allUnusedKeys.includes(key) && UNUSED_KEY_REASONS.includes(reason)) {
      const li = document.createElement("li");
      li.append(`${key} (${reason}`);
      if (subId !== 0) {
        li.append(": ");
        const code = document.createElement("code");
        code.textContent = String(subId);
        li.append(code, ` ${subName}`);
      }
      li.append(")");
      unusedKeys.append(li);
      state.allUnusedKeys.push(key);
    }
  }
  function tableInsertKey(key) {
    state.keyCount++;
    const row = document.createElement("tr");
    row.append(createCell("td", String(state.keyCount), "nobr"));
    row.append(createCell("td", `<code>${key}</code>`, "nobr"));
    const waitCell = createCell("td", `${texts.redeeming}...`);
    waitCell.colSpan = 3;
    row.append(waitCell);
    tbody()?.prepend(row);
  }
  function tableWaitKey(key) {
    state.keyCount++;
    const row = document.createElement("tr");
    row.append(createCell("td", String(state.keyCount), "nobr"));
    row.append(createCell("td", `<code>${key}</code>`, "nobr"));
    const waitCell = createCell("td", `${texts.waiting} (${WAITING_SECONDS}s)...`);
    waitCell.colSpan = 3;
    row.append(waitCell);
    tbody()?.prepend(row);
  }
  function tableUpdateKey(key, result, detail, subId, subName) {
    setUnusedKeys(key, result === texts.success, detail, subId, subName);
    state.recvCount++;
    if (!state.popupFlow && state.recvCount === state.keyCount) {
      document.querySelector("#buttonRedeem, #redeemKey")?.style.removeProperty("display");
      document.querySelector("#inputKey")?.removeAttribute("disabled");
    }
    const rows = Array.from(queryRedeemRootAll("table tr")).slice(1);
    for (const row of rows) {
      const cells = row.children;
      if (cells[1]?.innerHTML.includes(key) && cells[2]?.innerHTML.includes(texts.redeeming)) {
        cells[2].remove();
        const resultCell = createCell("td", result, "nobr");
        resultCell.style.color = result === texts.fail ? "red" : "green";
        row.append(resultCell);
        row.append(createCell("td", detail, "nobr"));
        row.append(createSubCell(subId, subName));
        break;
      }
    }
  }
  function redeemKey(key) {
    void request({
      url: "https://store.steampowered.com/account/ajaxregisterkey/",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        Origin: "https://store.steampowered.com",
        Referer: "https://store.steampowered.com/account/registerkey"
      },
      data: `product_key=${encodeURIComponent(key)}&sessionid=${encodeURIComponent(getSessionID())}`,
      method: "POST",
      responseType: "json",
      onloadstart: () => {
        const currentTable = table();
        if (currentTable && currentTable.style.display === "none") currentTable.style.display = "";
      }
    }).then((response) => {
      if (response.status === 200 && response.data) {
        const data = response.data;
        if (data.success === 1 && data.purchase_receipt_info?.line_items[0]) {
          const item = data.purchase_receipt_info.line_items[0];
          tableUpdateKey(key, texts.success, texts.line, item.packageid, item.line_item_description);
          return;
        }
        if (data.purchase_result_details !== void 0 && data.purchase_receipt_info) {
          const item = data.purchase_receipt_info.line_items[0];
          const failureReason = FAILURE_DETAILS[data.purchase_result_details] || texts.others;
          tableUpdateKey(key, texts.fail, failureReason, item?.packageid ?? 0, item?.line_item_description ?? texts.nothing);
          return;
        }
        tableUpdateKey(key, texts.fail, texts.nothing, 0, texts.nothing);
      } else {
        tableUpdateKey(key, texts.fail, texts.network, 0, texts.nothing);
      }
    });
  }
  function startTimer() {
    const timer = window.setInterval(() => {
      let hasWaiting = false;
      let nowKey = 0;
      const rows = Array.from(queryRedeemRootAll("table tr")).slice(1).reverse();
      for (const row of rows) {
        const cell = row.children[2];
        if (cell?.innerHTML.includes(texts.waiting)) {
          nowKey++;
          if (nowKey <= AUTO_DIVIDE_NUM) {
            const key = row.children[1]?.textContent?.trim() ?? "";
            cell.innerHTML = `${texts.redeeming}...`;
            redeemKey(key);
          } else {
            hasWaiting = true;
            break;
          }
        }
      }
      if (!hasWaiting) window.clearInterval(timer);
    }, 1e3 * WAITING_SECONDS);
  }
  function redeem(keys) {
    if (keys.length <= 0) return;
    if (!state.popupFlow) {
      document.querySelector("#buttonRedeem, #redeemKey")?.style.setProperty("display", "none");
      document.querySelector("#inputKey")?.setAttribute("disabled", "disabled");
    }
    let nowKey = 0;
    keys.forEach((key) => {
      nowKey++;
      if (nowKey <= AUTO_DIVIDE_NUM) {
        tableInsertKey(key);
        redeemKey(key);
      } else {
        tableWaitKey(key);
      }
    });
    if (nowKey > AUTO_DIVIDE_NUM) startTimer();
  }
  function redeemKeys(key) {
    const keys = key ? key.split(",").map((item) => item.trim()).filter(Boolean) : extractSteamKeys(document.querySelector("#inputKey")?.value.trim() || "");
    redeem(keys);
  }
  function registerSteamKeys(raw) {
    const setting = getSteamSettings();
    const keys = extractSteamKeys(raw);
    if (keys.length === 0) return;
    if (setting.asf) {
      const asfCommand = `!redeem ${setting.asfBot ? `${setting.asfBot} ` : ""}${keys.join(",")}`;
      asfRedeem(asfCommand);
    } else if (setting.newTab) {
      window.open(`https://store.steampowered.com/account/registerkey?key=${keys.join(",")}`, "_blank");
    } else {
      webRedeem(keys.join(","));
    }
  }
  function copyUnusedKeys() {
    GM_setClipboard(extractSteamKeys(queryRedeemRoot("#unusedKeys")?.textContent || "").join(","));
    showModal({ title: "Copied!", icon: "success" });
  }
  function toggleUnusedKeyArea() {
    if (!state.popupFlow) {
      const unusedKeyArea = queryRedeemRoot("#unusedKeyArea");
      if (unusedKeyArea) unusedKeyArea.style.display = unusedKeyArea.style.display === "none" ? "" : "none";
    }
  }
  function initSteamRedeemPage() {
    state.renderRoot = null;
    state.popupFlow = false;
    state.keyCount = 0;
    state.recvCount = 0;
    state.allUnusedKeys = [];
    getSessionID();
    const examples = document.querySelector("#registerkey_examples_text");
    if (examples) {
      examples.innerHTML = `
      <div class="notice_box_content" id="unusedKeyArea" style="display: none">
        <b>Unused Keys:</b>
        <a tabindex="300" class="btnv6_blue_hoverfade btn_medium" id="copyUnuseKey"><span>Copy Unused Keys</span></a><br>
        <div><ol id="unusedKeys"></ol></div>
      </div>
      <div class="table-responsive table-condensed">
        <table class="table table-hover" style="display: none">
          <caption><h2>Redemption Log</h2></caption>
          <thead><tr><th>No.</th><th>Key</th><th>Result</th><th>Details</th><th>Sub</th></tr></thead>
          <tbody></tbody>
        </table>
      </div><br>`;
      setRedeemRenderRoot(examples, false);
    }
    const inputBox = document.querySelector(".registerkey_input_box_text")?.parentElement;
    inputBox?.style.setProperty("float", "none");
    inputBox?.insertAdjacentHTML("beforeend", '<textarea class="form-control" rows="3" id="inputKey" placeholder="Supports batch redemption — you can paste text from an entire page&#10;More than 9 keys will be redeemed in batches automatically (20s delay)&#10;Separate multiple SUBs with commas" style="margin: 3px 0px 0px; width: 525px; height: 102px;"></textarea><br>');
    const keyFromUrl = new URL(window.location.href).searchParams.get("key");
    if (keyFromUrl) {
      const input = document.querySelector("#inputKey");
      if (input) input.value = keyFromUrl;
    }
    document.querySelectorAll(".registerkey_input_box_text,#purchase_confirm_ssa").forEach((el) => {
      el.style.display = "none";
    });
    const registerButton = document.querySelector("#register_btn");
    registerButton?.parentElement?.style.setProperty("margin", "10px 0");
    registerButton?.parentElement?.insertAdjacentHTML("beforeend", `
    <a tabindex="300" class="btnv6_blue_hoverfade btn_medium" style="margin-left:0" id="redeemKey"><span>Redeem Keys</span></a> &nbsp;&nbsp;
    <a tabindex="300" class="btnv6_blue_hoverfade btn_medium" style="margin-left:0" id="redeemSub"><span>Redeem SUBs</span></a> &nbsp;&nbsp;
    <a tabindex="300" class="btnv6_blue_hoverfade btn_medium" style="margin-left:0" id="changeCountry"><span>Change Country/Region</span></a> &nbsp;&nbsp;`);
    registerButton?.remove();
    document.querySelector("#copyUnuseKey")?.addEventListener("click", copyUnusedKeys);
    document.querySelector("#redeemKey")?.addEventListener("click", () => redeemKeys());
    if (keyFromUrl) redeem(extractSteamKeys(keyFromUrl));
    toggleUnusedKeyArea();
  }
  function bindCopySelectClickListeners() {
    const setting = getSteamSettings();
    if (setting.selectListen) {
      bindSelectListener();
    }
    if (!/https?:\/\/store\.steampowered\.com\/account\/registerkey/.test(window.location.href) && setting.copyListen) {
      window.addEventListener("copy", activateCopiedProduct, false);
    }
    if (setting.clickListen) {
      bindClickListener();
    }
  }
  function activateCopiedProduct(event) {
    const setting = getSteamSettings();
    const productKey = window.getSelection()?.toString()?.trim() || event.target?.value || "";
    void navigator.clipboard?.writeText(productKey).catch(() => void 0);
    if (/^([\w\W]*)?([\d\w]{5}(-[\d\w]{5}){2}(\r|,|，)?){1,}/.test(productKey)) {
      if (!document.querySelector("div.rh-modal-overlay")) {
        showModal({ title: "Steam key detected. Redeem now?", icon: "success", buttons: { confirm: "Redeem", cancel: "Cancel" } }).then((value) => {
          if (value) registerSteamKeys(productKey);
        });
      }
    } else if ((/^![\w\d]+\s+asf\s+.+/gi.test(productKey) || /^!ALA\s+.+/gi.test(productKey)) && setting.asf) {
      if (!document.querySelector("div.rh-modal-overlay")) {
        showModal({ closeOnClickOutside: false, className: "swal-user", title: "Detected copied ASF command. Execute it?", text: productKey, buttons: { confirm: "Execute", cancel: "Cancel" } }).then((value) => {
          if (value) asfRedeem(productKey);
        });
      }
    }
  }
  function bindSelectListener() {
    const icon = document.createElement("div");
    icon.className = "icon-div";
    icon.title = "Redeem";
    icon.innerHTML = '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABsFBMVEVHcEz9/f3+/v8Tdaf///8LGTP+/v4NPWX+/v8GGDj8/f4OGzX///////////8ZJ1ALJ0oNGzf+/v4mOGXX2+T8/f3z9vkPH0UjMFj5+fr///8NGzMJG0ERHS8SKEgXW40Ubp8WY5Ula5ePnrb3+PlnhKUfQ3Q3R3C2vMvt8PRcZH7///8TgrMTgbITfa4YNmcPHDT///8JGj0HGT2rucxGWYJ0g6H///9aZYbGy9jFyNQhL1TO0dp5lbOTma39/f7///+Sl6br7O6SlqT///////8UY5UUY5UJGTgTc6QThLUTfa8VToETdKYQK1sRK1sUWowUY5X///+mq7tlc5MzWX7Mztl5gZuytcJPV3AjL08iLlEUTYAUPXATK10Tfa4FO3IVToHEz9wAL2fj5+5GUG4JFz1mbIC8wMsFFzYFGDwHGkILGTIJG0cLHUoFGD8RJFMUU4YUN2kOIE4TSHsUYJMUbqAUQnUVTYAQLWEUWowUPG8SKFoTZ5kRHDATfq8Tdqf///8IIFQUaJkeWYrA0N4JMmgHQndAc5wJTYIIVooGXpNllrdchanT3ui2xtaZV9eJAAAAaXRSTlMAj/j97/vmAtD8xzncwJvwJay59uHd/ObqgnBtlpgLPfz8Femx+/7s0vitXqVLf53k3VmE9fDr59vaxLSY/qmGRnxeXjI/lGy5MLbr+8A/cPuiqLzgfLHJhJfN17bjr6z8xfmu9cH4cHitMXlOAAACjUlEQVQ4y2XTh1faQBgA8IMGQqCiGPaQAgUE3OLeFTfurR120SYkAQSrQUABUSyOf7l3kQC+/i7JfXff9/Ly4DsAXuA4AG0qi02jsVlUbS/rRnCpsvXkqnpsKmGrnsZBy2KOyTGyHBrooWlpeAkMLAzDyBiRDIayvloFnKwMJSOoKgJGsghD9YsVOLASBEE3pKtz/8t34MBCEXQddbQ7O/trjKAiVB96BY630I2ow1BobjoUmjXQdAR+KRyL0Ug0VhWlD+c+jBkMxzNzM3BXgwrWog1oYyBgODr47adnpv2xSBT+HkDDRlgxz9H+wM/jgNkc8BvNBzGWtQLgNLAcy8JbGLFJs3HSZDJNmQzjpmaWM7SBviRXk2SbxyXGSQkCI1jAqUB/Mp6sYbfV6mGvWq2W7JOSPQ7urIPuJBsXccNbkNG7t7cf397aQQkrMLUPZLh4JoMushV5P0yS3vatUbSV+QwkytaRQbJQ4DOFwqiySQnBR1PTKAnTPCyY0ikUSoVrgPcOjihE2vYdPnPK8yTfDczytwKtbsQVhHOvTqcd4Hn+VMCvg2lM3itHMK3LMyiXD/UGPbeXkFBwuQacrh8Yhg1hiM8TxHxu/vT8UvQJtud3j/ubVKCXTrix8O15Xaob/hf21MlJOZiX5qXSvHvi+Tacqgmn7Kgfvl6E7+58ped8vpTyTdwlLkThi49CP9gTiZv7R/1juXxTerpPNEINA6/d9Eb6/kH/VNKXbtJ1G+kFsSk3zxyOv46Hh3KlclbjOJsHYleDzWKxmK1UskUkixSzxfnGc9f1DvkjQvHCq6OHL61eX1+/qYLR6tKrw4lKOr+sXFWtdNj/O99wiTs7uzqWlzu6Op14Pf0P2PD9NrHDeWsAAAAASUVORK5CYII=" class="icon-img" alt="Redeem icon">';
    document.documentElement.append(icon);
    document.addEventListener("selectionchange", () => {
      if (!window.getSelection()?.toString()?.trim()) icon.style.display = "none";
    });
    document.addEventListener("mouseup", (event) => {
      if (event.target === icon || icon.contains(event.target)) {
        event.preventDefault();
        return;
      }
      const text = window.getSelection()?.toString()?.trim() || "";
      const productKey = text || event.target?.value || "";
      if (/[\d\w]{5}(-[\d\w]{5}){2}/.test(productKey) && text && icon.style.display === "none") {
        icon.style.top = `${event.pageY + 12}px`;
        icon.style.left = `${event.pageX + 18}px`;
        icon.style.display = "block";
      } else if (!text) {
        icon.style.display = "none";
      }
    });
    icon.addEventListener("mousedown", (event) => event.preventDefault());
    icon.addEventListener("click", (event) => {
      const productKey = window.getSelection()?.toString()?.trim() || event.target?.value || "";
      registerSteamKeys(productKey);
    });
  }
  function bindClickListener() {
    document.body?.addEventListener("click", (event) => {
      const htmlEl = event.target;
      if (!htmlEl || htmlEl.closest(".rh-modal-overlay") || ["A", "BUTTON", "TEXTAREA"].includes(htmlEl.tagName) || ["button", "text"].includes(htmlEl.getAttribute("type") || "")) return;
      if (htmlEl.children.length > 0 && extractSteamKeys(Array.from(htmlEl.children).map((child) => child.textContent ?? "").join("")).length > 0) return;
      const keys = extractSteamKeys(htmlEl.textContent ?? "");
      if (keys.length === 0) return;
      mouseClick(event);
      let html = htmlEl.innerHTML;
      keys.forEach((key) => {
        html = html.replace(new RegExp(key, "gi"), `<span class="redee-key" data-key="${key}" style="cursor:pointer;color:#1a9e3d;text-decoration:underline">${key}</span>`);
      });
      htmlEl.innerHTML = html;
      htmlEl.querySelectorAll(".redee-key").forEach((link) => {
        link.addEventListener("click", () => registerSteamKeys(link.dataset.key || ""));
      });
    });
  }
  function mouseClick(event) {
    const span = document.createElement("span");
    span.textContent = "Steam Key";
    span.style.cssText = `z-index:2147483647;top:${event.pageY - 20}px;left:${event.pageX}px;position:absolute;font-weight:bold;color:#ff6651;transition:all 1.5s ease;`;
    document.body.append(span);
    requestAnimationFrame(() => {
      span.style.top = `${event.pageY - 180}px`;
      span.style.opacity = "0";
    });
    window.setTimeout(() => span.remove(), 1500);
  }

  // src/modules/steam/index.ts
  var STEAM_CSS = `
table.hclonely { font-family: verdana,arial,sans-serif; font-size: 11px; color: #333333; border-width: 1px; border-color: #999999; border-collapse: collapse; }
table.hclonely th { background-color: #c3dde0; border-width: 1px; padding: 8px; border-style: solid; border-color: #a9c6c9; }
table.hclonely tr { background-color: #d4e3e5; }
table.hclonely td { border-width: 1px; padding: 8px; border-style: solid; border-color: #a9c6c9; }
table.hclonely caption { padding-top: 8px; color: #808294; text-align: center; caption-side: top; background-color: #94d7df; }
table.hclonely h2 { margin: 0; font-size: 25px; }
.rh-modal.swal-user { width: 80%; max-width: 1000px; }
table.hclonely a { color: #2196F3; }
table.hclonely .rh-modal-button { padding: 5px; }
#unusedKeyArea code { padding: 2px 4px; font-size: 90%; color: #c7254e; background-color: #f9f2f4; border-radius: 3px; }
.notice_box_content { border: 1px solid #a25024; border-radius: 3px; color: #acb2b8; font-size: 14px; font-family: "Motiva Sans", Sans-serif; font-weight: normal; padding: 15px 15px; margin-bottom: 15px; }
.notice_box_content b { font-weight: normal; color: #f47b20; float: left; }
#unusedKeys { margin:0 15px; }
#copyUnuseKey span { font-size: 15px; line-height: 20px; }
#unusedKeyArea li { white-space: nowrap; color: #007fff; }
.currency_change_option_ctn { vertical-align: top; margin: 0 6%; }
.currency_change_option_ctn:first-child { margin-bottom: 12px; }
.currency_change_option_ctn > p { font-size: 12px; margin: 8px 8px 0 8px; }
.currency_change_option { font-family: "Motiva Sans", Sans-serif; font-weight: 300; display: block; }
.currency_change_option > span { display: block; padding: 9px 19px; }
.currency_change_option .country { font-size: 20px; }
.currency_change_option .notes { font-size: 13px; line-height: 18px; }
.asf-class input[type="text"] { border: 1px solid #c2e9ee; width:180px; }
.asf-output { width:90%; min-height:150px; }
.switch-key { margin:0 15%; height:100px; }
.switch-key-left { float:left; }
.switch-key-right { float:right; }
.switch-key div { width: 50%; position: relative; cursor:default; }
.switch-key input { margin:10px 0; }
.switch-key p { font-size:25px; height:25px; color:black; margin:0; }
.rh-modal-content * { color:#000; }
.rh-modal-content textarea { background: #fff; }
#allKey { display: inline-block; padding: 6px 12px; margin-bottom: 0; font-size: 14px; font-weight: 400; line-height: 1.42857143; text-align: center; white-space: nowrap; vertical-align: middle; cursor: pointer; user-select: none; background-image: none; border: 1px solid #ccc; border-radius: 4px; color: #333; background-color: #fff; }
#allKey:hover, #allKey:focus { color: #333; background-color: #e6e6e6; border-color: #adadad; text-decoration: none; }
.icon-img { position: absolute; width: 32px; height: 32px; margin: 0!important; }
.icon-div { width: 32px!important; height: 32px!important; display: none; background: #fff!important; border-radius: 16px!important; box-shadow: 4px 4px 8px #888!important; position: absolute!important; z-index: 2147483647!important; cursor: pointer; }
`;
  var initialized4 = false;
  function initSteam() {
    if (initialized4) return;
    initialized4 = true;
    try {
      GM_addStyle(STEAM_CSS);
      const url = window.location.href;
      if (/^https?:\/\/store\.steampowered\.com\/account\/registerkey/.test(url)) {
        initSteamRedeemPage();
        document.querySelector("#redeemSub")?.addEventListener("click", redeemSubs);
        document.querySelector("#changeCountry")?.addEventListener("click", changeStoreCountryFlow);
        return;
      }
      if (/https?:\/\/steamdb\.info\/freepackages\//.test(url)) {
        bindSteamDBFreePackages();
        return;
      }
      if (/https?:\/\/store\.steampowered\.com\/account\/licenses\/(\?sub=[\w\W]{0,})?/.test(url)) {
        initSteamLicensesPage();
        return;
      }
      bindCopySelectClickListeners();
      bindStoreCountryShortcut();
      if (getSteamSettings().allKeyListen) {
        redeemAllPageKeys();
      }
    } catch (error) {
      console.error(error);
      if (error.message?.includes("TrustedHTML")) {
        return;
      }
      showModal("RedeemHelper Steam module encountered an error. Check the console for details!", error.stack, "error");
    }
  }
  function openSteamSettings() {
    openSteamSettingsDialog();
  }
  function runSteamASF() {
    openASFDialog();
  }
  function bindSteamDBFreePackages() {
    const interval = window.setInterval(() => {
      const freePackages = document.querySelector("#freepackages");
      if (!freePackages) return;
      freePackages.addEventListener("click", () => {
        const subs = Array.from(document.querySelectorAll("#freepackages span")).filter((span) => span.offsetParent !== null).map((span) => span.dataset.subid || span.getAttribute("data-subid") || "").filter(Boolean);
        window.open(`https://store.steampowered.com/account/licenses/?sub=${subs.join(",")}`, "_self");
      });
      window.clearInterval(interval);
    }, 1e3);
  }
  function initSteamLicensesPage() {
    document.querySelector("h2.pageheader")?.parentElement?.insertAdjacentHTML("beforeend", `
    <div style="float: left;">
      <textarea class="registerkey_input_box_text" rows="1" name="product_key" id="gameSub" placeholder="Enter SUBs (comma-separated for multiple)" style="margin: 3px 0px 0px; width: 400px; height: 15px;background-color:#102634; padding: 6px 18px 6px 18px; font-weight:bold; color:#fff;"></textarea> &nbsp;
    </div>
    <a tabindex="300" class="btnv6_blue_hoverfade btn_medium" style="min-width: 95px; height: 30px;" id="buttonSUB"><span>Redeem SUBs</span></a>
    <a tabindex="300" class="btnv6_blue_hoverfade btn_medium" style="min-width: 125px; height: 30px;margin-left:5px" id="changeCountry-account"><span>Change Country/Region</span></a>`);
    document.querySelector("#buttonSUB")?.addEventListener("click", () => redeemSub());
    document.querySelector("#changeCountry-account")?.addEventListener("click", changeStoreCountryFlow);
    if (/https?:\/\/store\.steampowered\.com\/account\/licenses\/\?sub=([\d]+,)+/.test(window.location.href)) {
      window.setTimeout(() => redeemSub(window.location.href), 2e3);
    }
  }
  function bindStoreCountryShortcut() {
    if (!/https?:\/\/store\.steampowered\.com\//.test(window.location.href)) return;
    const accountPulldown = document.querySelector("#account_pulldown");
    if (!accountPulldown || document.querySelector("#changeCountry")) return;
    accountPulldown.insertAdjacentHTML("beforebegin", '<span id="changeCountry" style="cursor:pointer;display:inline-block;padding-left:4px;line-height:25px" class="global_action_link persona_name_text_content">Change Country/Region |</span>');
    document.querySelector("#changeCountry")?.addEventListener("click", changeStoreCountryFlow);
  }
  function redeemAllPageKeys() {
    const div = document.createElement("div");
    div.id = "keyDiv";
    div.style.cssText = "position:fixed;left:5px;bottom:5px";
    const button = document.createElement("button");
    button.id = "allKey";
    button.className = "btn btn-default";
    button.style.display = "none";
    button.style.zIndex = "9999";
    button.textContent = "Redeem all keys on this page (0)";
    div.append(button);
    document.body.append(div);
    let previousKeyList = "";
    window.setInterval(() => {
      const keys = extractSteamKeys(document.body.textContent || "");
      if (keys.length > 0) {
        const keyList = keys.join(",");
        if (previousKeyList !== keyList) {
          previousKeyList = keyList;
          button.dataset.key = keyList;
          button.textContent = `Redeem all keys on this page (${keys.length})`;
          button.style.display = "block";
        }
      } else if (button.style.display === "block") {
        previousKeyList = "";
        button.style.display = "none";
        button.textContent = "Redeem all keys on this page (0)";
      }
    }, 1e3);
    button.addEventListener("click", () => registerSteamKeys(button.dataset.key || ""));
  }

  // src/shared/menu.ts
  function registerMenus(handlers) {
    const wrapMenuHandler = (handler) => () => {
      if (window.self !== window.top) {
        return;
      }
      handler();
    };
    if (handlers.onOpenSettings) {
      GM_registerMenuCommand("⚙ Steam Settings", wrapMenuHandler(handlers.onOpenSettings));
    }
    if (handlers.onSteamASF) {
      GM_registerMenuCommand("Run ASF Command", wrapMenuHandler(handlers.onSteamASF));
    }
    if (handlers.onIGBatch) {
      GM_registerMenuCommand("Add All IndieGala Links", wrapMenuHandler(handlers.onIGBatch));
    }
    if (handlers.onItchExtract) {
      GM_registerMenuCommand("Claim All itch.io Links", wrapMenuHandler(handlers.onItchExtract));
    }
    if (handlers.onSetItchLinkageCode) {
      GM_registerMenuCommand("Enter itch.io Linkage Code", wrapMenuHandler(handlers.onSetItchLinkageCode));
    }
    if (handlers.onGOGBatch) {
      GM_registerMenuCommand("Claim All GOG Links", wrapMenuHandler(handlers.onGOGBatch));
    }
  }

  // src/main.ts
  function bootstrap() {
    initSteam();
    initIG();
    initItch();
    initGOG();
    registerMenus({
      onOpenSettings: openSteamSettings,
      onSteamASF: runSteamASF,
      onIGBatch: runIGBatch,
      onItchExtract: runItchExtract,
      onSetItchLinkageCode: () => {
        void setItchLinkageCode();
      },
      onGOGBatch: runGOGBatch
    });
  }
  bootstrap();
})();
