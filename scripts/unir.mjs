// Último paso de "npm run export": deja la app de socios dentro del sitio, en out/app/.
import { cpSync, rmSync } from "node:fs";
rmSync("out/app", { recursive: true, force: true });
cpSync("app-socios/out", "out/app", { recursive: true });
