// Copia só os arquivos públicos do jogo para dist/ (pasta publicada pela Vercel).
import { rmSync, mkdirSync, cpSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const f of ["index.html", "style.css", "game.js", "img"]) cpSync(f, `dist/${f}`, { recursive: true });
console.log("dist/ pronto");
