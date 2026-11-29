/// <reference types="vite/client" />
/// <reference types="vite-plugin-solid-svg/types-component-solid" />

/**
 * バージョン(`package.json` `version`)
 *
 * @requires vite.config.ts
 * ```
 * export default defineConfig({
 *   define: {
 *     __version: `'${process.env.npm_package_version}'`,
 *   },
 * });
 * ```
 */
declare const NPM_PACKAGE_VERSION:
  | `${string}.${string}.${string}`
  | `${string}.${string}.${string}+${string}`
  | `${string}.${string}.${string}-${string}`
  | `${string}.${string}.${string}-${string}+${string}`;
