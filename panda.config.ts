import { defineConfig, defineGlobalStyles } from "@pandacss/dev";

const globalCss = defineGlobalStyles({
  ":root": {
    backgroundColor: "white",
    fontFamily: '"Inter", "Noto Sans JP", "Noto Color Emoji", serif',
    fontOpticalSizing: "auto",
    fontSize: "16px",
    fontStyle: "normal",
    fontWeight: 400,
    overscrollBehavior: "none",
  },
  body: {
    background: "#f4f7fa",
    color: "#18243b",
    fontFamily: "system-ui, sans-serif",
    margin: 0,
    padding: "clamp(1.25rem, 8vw, 6rem) 1rem",
  },
  input: {
    // 日付入力等のカレンダーアイコンの色を黒色にするために指定している。
    colorScheme: "light",
  },

  '[data-display-none="true"]': { display: "none !important" },
  '[data-hide-below="sm"]': { display: { smDown: "none !important" } },
});

export default defineConfig({
  exclude: [],
  globalCss,
  hash: true,
  importMap: "~/styled-system",
  include: ["./src/**/*.{js,jsx,ts,tsx}"],
  jsxFramework: "solid",
  minify: true,
  outdir: "./src/styled-system",
  preflight: true,
  presets: ["@pandacss/preset-base"],
});
