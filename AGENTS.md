<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game (GHOST PROTOCOL)

- The engine is plain JavaScript ES modules with vanilla three.js in `src/game/` (not React Three Fiber, not TypeScript); keep it that way — the owner maintains these modules by hand and their file names are in Portuguese.
- `src/routes/index.tsx` mounts it with `ssr: false` and a dynamic `import("@/game/jogo.js")`; `iniciarJogo(root, opts)` returns the disposer. Why: the engine touches WebGL, audio and PointerLock at start.
- Rules (`mapa`, `simulacao`, `combate`, `interpolacao`, `desempenho`, `depuracao`) import no three.js and are covered by `src/game/testes/*.test.js`; run with `bunx vitest run`.
- Debug hooks: `?dev=1` exposes `window.__ghost` (`m`, `sim(seconds, input)`, `tp(x, y, a)`, `comecar`, `acao(key)`); the root element gets `data-scene-ready`.
- Game UI styles live in `src/game/ghost.css`, scoped under `.gp`; do not move them into Tailwind tokens.
- `CHECKLIST.md` at the root tracks done/pending work by version, pending ordered easiest to hardest; update it with every game change.

- Keep contextual tutorial rules in a browser-safe pure JavaScript module, separate from HUD rendering; this permits deterministic tests without WebGL.
