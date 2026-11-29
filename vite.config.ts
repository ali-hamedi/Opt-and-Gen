import { defineConfig } from "vite";
import { SITE_BASE } from "./scripts/site-base.mjs";
// Production and development inputs are staged by scripts/site.mjs; this file
// only serves `npm run preview` of dist/ under the same base path.
export default defineConfig({ base: SITE_BASE, publicDir: false });
