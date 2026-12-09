import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import fundoMenu from "@/assets/ghost-menu-fundo.jpg.asset.json";
import "@/game/ghost.css";

const titulo = "GHOST PROTOCOL · v1.7.9";
const descricao = "Jogo de furtividade cyberpunk em 3D: infiltre, hackeie, escape.";

// O jogo só existe no navegador (WebGL, áudio, PointerLock), então a rota não é renderizada no servidor.
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: titulo },
      { name: "description", content: descricao },
      { property: "og:title", content: titulo },
      { property: "og:description", content: descricao },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Jogo,
});

function Jogo() {
  const raiz = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    let encerrar: (() => void) | undefined;
    let cancelado = false;
    void import("@/game/jogo.js").then(({ iniciarJogo }) => {
      if (cancelado) return;
      encerrar = iniciarJogo(el, { fundoMenu: fundoMenu.url });
    });
    return () => {
      cancelado = true;
      encerrar?.();
    };
  }, []);

  return <main id="jogo" ref={raiz} style={{ background: "#02060b" }} />;
}
