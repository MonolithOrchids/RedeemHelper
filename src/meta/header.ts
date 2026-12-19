export const USER_SCRIPT_HEADER = `// ==UserScript==
// @name            RedeemHelper
// @namespace       https://github.com/MonolithOrchids/RedeemHelper
// @author          HCLonely (English fork by MonolithOrchids)
// @description     Unified game key extraction and redemption helper for Steam, IndieGala, itch.io, and GOG.
// @version         4.1.0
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
// ==/UserScript==`;
