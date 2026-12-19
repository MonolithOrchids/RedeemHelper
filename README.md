# RedeemHelper (English Fork)

A unified game key extraction and redemption userscript for **Steam**, **IndieGala**, **itch.io**, and **GOG**.

> English fork of [HCLonely/RedeemHelper](https://github.com/HCLonely/RedeemHelper).

## Features

- **Steam Key Detection & Redemption**
  - Quick redemption when copying, selecting, or clicking a Steam key
  - Batch extraction and redemption of all Steam keys on a page
  - Quick Steam Store country/region switcher
  - Batch SUB activation on the Steam Licenses page
- **ASF IPC Integration**
  - Send ASF commands or run `!redeem` directly from the script
  - Built-in English ASF command reference table
- **IndieGala**
  - Injects an **Add to Library** button next to IndieGala game links on external sites
  - Batch processing via the **Add All IndieGala Links** menu command
- **itch.io**
  - Injects a **Claim** button next to itch.io links on supported external sites
  - Adds a **Background Claim** button on itch.io game and bundle pages
  - Batch extraction and claiming via the **Claim All itch.io Links** menu command
  - Built-in **Auto-Claim Console** on free-list sites with configurable interval, concurrent source fetching, sequential claiming, and page keep-alive options
  - Optional integration with [Game-Library-check](https://github.com/HCLonely/Game-library-check) to skip already-owned games and refresh the itch.io library cache after claiming
- **GOG**
  - Injects a **Claim** button next to GOG giveaway claim links (`gog.com/giveaway/claim`)
  - Batch claiming via the **Claim All GOG Links** menu command

## Installation

### Direct Install (Recommended)

1. Install and enable [Tampermonkey](https://www.tampermonkey.net/) (or a compatible userscript manager).
2. Click to install the built userscript:
   - [RedeemHelper.user.js](./RedeemHelper.user.js?raw=true)

*(Looking for the original Chinese version? See [HCLonely/RedeemHelper](https://github.com/HCLonely/RedeemHelper) or [GreasyFork](https://greasyfork.org/zh-CN/scripts/36666-redeemhelper).)*

## Usage

### 1. Userscript Menu Commands

Once loaded, the following commands are available in your userscript manager menu:

- `⚙ Steam Settings`
- `Run ASF Command`
- `Add All IndieGala Links`
- `Claim All itch.io Links`
- `Enter itch.io Linkage Code` (for use with Game-Library-check)
- `Claim All GOG Links`

### 2. Steam

- On any page containing Steam keys:
  - Copy, select, or click a key (depending on your settings) to trigger redemption.
- On `store.steampowered.com/account/registerkey`:
  - Paste keys (or even raw page text) to redeem in batches. More than 9 keys are automatically split into batches with a 20-second wait.
- On `store.steampowered.com/account/licenses`:
  - Enter a comma-separated list of SUB IDs to activate free licenses.

### 3. ASF Setup & Usage

Open `⚙ Steam Settings` from the script menu to configure:

- **ASF IPC Protocol** (default: `http`)
- **ASF IPC Host** (default: `127.0.0.1`)
- **ASF IPC Port** (default: `1242`)
- **ASF IPC Password**
- **ASF Bot Name** (optional)
- **Enable ASF redemption**

After configuring, use `Run ASF Command` from the menu to test the connection, redeem keys, or run any ASF command.

### 4. IndieGala

- When an external page contains `*.indiegala.com` game links, an **Add to Library** button is injected next to each link.
- Click a button to add a single game, or choose `Add All IndieGala Links` in the menu to process all links on the page.

### 5. itch.io

- On supported external sites (such as keylol, steamgifts, reddit, isthereanydeal, freegames.codes, and built-in free-list sites), a **Claim** button is injected next to itch.io links.
- On itch.io game and bundle pages, a **Background Claim** button is added.
- Use `Claim All itch.io Links` in the menu to extract and claim all itch.io links on the current page.
- On built-in free-list sites, click **Auto-Claim Console** to choose source sites, cycle interval, and keep-alive options.

### 6. itch.io Linkage Code (Game-Library-check)

With [Game-Library-check](https://github.com/HCLonely/Game-library-check) installed and enabled, RedeemHelper can query your itch.io library to skip owned games and update the cache after claiming:

1. Log in to itch.io and update your itch.io library in the Game-Library-check menu.
2. Generate an itch.io linkage code in Game-Library-check and copy it.
3. Open `Enter itch.io Linkage Code` in the RedeemHelper menu, paste the code, and save.
4. Keep both userscripts enabled. If the code reports as unavailable, refresh the page and ensure both scripts are up to date.

If you regenerate the linkage code in Game-Library-check, re-enter the new code in RedeemHelper.

### 7. GOG

- On pages containing `https://www.gog.com/giveaway/claim` links, a **Claim** button is injected next to the link.
- Use `Claim All GOG Links` in the menu to claim all detected GOG giveaway links on the page.

## Local Development

See [Development.md](./Development.md) for environment setup, building, linting, and troubleshooting.

## Troubleshooting

### 1. Menu commands do not appear

- Make sure the userscript is enabled and refresh the page.
- Confirm your userscript manager has granted the required permissions.

### 2. Steam redemption fails

- Confirm you are logged in to Steam in your browser.
- Keys may already be redeemed, region-locked, rate-limited, or expired.

### 3. ASF connection fails

- Confirm ASF IPC is enabled.
- Double-check the protocol, host, port, and password in `⚙ Steam Settings`.
- Confirm your browser can reach the ASF IPC endpoint.

## Disclaimer

- This project is intended solely to streamline legitimate game claiming and key activation workflows.
- Please comply with each platform's terms of service and applicable laws.
- The script cannot bypass expired promotions, regional restrictions, or account limitations.
