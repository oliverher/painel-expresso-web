// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// @cloudflare/vite-plugin builds from this — wrangler.jsonc main alone is insufficient.
export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  // Os scripts ficam em /static (e não em /assets) para que navegadores que guardaram
  // um "404" antigo de /assets busquem tudo de novo.
  vite: { build: { assetsDir: "static" } },
  // Sem cache "immutable": a regra valia também para respostas 404, e um arquivo pedido
  // durante uma publicação ficava quebrado no navegador por um ano.
  nitro: {
    // @ts-expect-error o tipo do Lovable não lista routeRules, mas o Nitro recebe a opção
    routeRules: {
      "/static/**": { headers: { "cache-control": "public, max-age=0, must-revalidate" } },
    },
  },
});
