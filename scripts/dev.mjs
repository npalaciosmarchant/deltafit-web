// "npm run dev": inicia la página y la app de socios juntas. Se ven en http://localhost:3000 y http://localhost:3000/app/
import { spawn } from "node:child_process";
const next = "node_modules/next/dist/bin/next";
const procesos = [["dev", "-p", "3000"], ["dev", "app-socios", "-p", "3001"]].map((a) => spawn(process.execPath, [next, ...a], { stdio: "inherit" }));
const cerrar = () => procesos.forEach((p) => p.kill());
procesos.forEach((p) => p.on("exit", (codigo) => { cerrar(); process.exitCode ||= codigo ?? 0; }));
process.on("SIGINT", cerrar).on("SIGTERM", cerrar);
