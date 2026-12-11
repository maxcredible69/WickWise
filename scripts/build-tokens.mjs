// Generates src/styles/tokens.css from design-system/tokens.json.
// tokens.json is the source of truth; never edit tokens.css by hand.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const t = JSON.parse(readFileSync(resolve(root, "design-system/tokens.json"), "utf8"));

const themeVars = (theme) => [
  ...t.color.tokens.map((c) => `  --${c.name}: ${c.value[theme]};`),
  ...t.shadow.tokens.map((s) => `  --${s.name}: ${s.value[theme]};`),
  `  color-scheme: ${theme};`,
].join("\n");

const staticVars = [
  ...Object.entries(t.type.families).map(([k, v]) => `  --font-${k}: ${v};`),
  ...t.spacing.tokens.map((s) => `  --${s.name}: ${s.value};`),
  ...t.radius.tokens.map((r) => `  --${r.name}: ${r.value};`),
].join("\n");

const typeClasses = t.type.groups
  .flatMap((g) => g.styles)
  .map((s) => {
    const decl = [
      `font-family: var(--font-sans)`,
      `font-size: ${s.fontSize}`,
      `line-height: ${s.lineHeight}`,
      `font-weight: ${s.fontWeight}`,
      s.letterSpacing ? `letter-spacing: ${s.letterSpacing}` : null,
    ].filter(Boolean).join("; ");
    return `.${s.name} { ${decl}; }`;
  })
  .join("\n");

const fonts = t.type.fonts
  .map((f) => `@font-face { font-family: "${f.family}"; src: url("/fonts/${f.file.split("/").pop()}") format("truetype"); font-weight: ${f.weight}; font-style: ${f.style}; font-display: swap; }`)
  .join("\n");

const css = `/* Generated from design-system/tokens.json by scripts/build-tokens.mjs. Do not edit. */
${fonts}

:root {
${staticVars}
}

:root, [data-theme="dark"] {
${themeVars("dark")}
}

[data-theme="light"] {
${themeVars("light")}
}

${typeClasses}
`;

const out = resolve(root, "src/styles/tokens.css");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, css);
console.log("tokens.css written");
