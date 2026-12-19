# Development Guide

## Environment & Dependencies

Requires Node.js 20.19+ (20.x), 22.13+ (22.x), or 24+. Run `npm ci` in the repository root to install dependencies.

No environment variables are required to build. Steam login sessions and ASF IPC settings are configured by the user in the browser.

## Local Build

```bash
npm run build     # Refresh the ASF command snapshot and bundle the userscript
```

The entry point is `src/main.ts`, and the bundled output is written to `RedeemHelper.user.js` in the repository root. Install or update that file in your browser's userscript manager and refresh the target page to verify changes; there is no local dev server.

`npm run build` fetches the latest English ASF command table over the network via `scripts/update-asf-commands.mjs`. To bundle the existing source without fetching from the network, run `node esbuild.config.cjs`.

## Checks & Tests

```bash
npm run lint       # Lint TypeScript source and JavaScript build scripts
npm run lint:fix   # Auto-fix fixable ESLint issues
npm run typecheck  # Run TypeScript type checking
npm test           # Run ESLint, typecheck, and build in sequence
node tests/itch-linkage-source.test.mjs  # Run the itch.io linkage test
```

ESLint uses the recommended rules in `eslint.config.mjs` and ignores the built `RedeemHelper.user.js`, generated `*.generated.ts` files, and local ignored directories.

## Troubleshooting

- If dependency installation or ESLint fails to start, verify your Node.js version meets the requirement and re-run `npm ci`.
