import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Junta o JS e o CSS dentro do HTML, para o arquivo abrir com dois cliques, sem servidor.
function singleHtmlFile(): Plugin {
  return {
    name: "single-html-file",
    enforce: "post",
    generateBundle(_options, bundle) {
      const html = bundle["index.html"];
      if (!html || html.type !== "asset") return;
      let page = String(html.source);

      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === "chunk") {
          // __VITE_PRELOAD__ é um marcador interno do Vite que sobraria sem substituição;
          // \x3C é "<" escrito de forma que o navegador não encerre a tag <script> antes da hora
          const code = item.code.replace(/__VITE_PRELOAD__/g, "void 0").replace(/<\/script/gi, "\\x3C/script");
          page = page.replace(new RegExp(`<script[^>]*src="[^"]*${fileName}"[^>]*></script>`), "");
          page = page.replace("</body>", () => `<script type="module">${code}</script>\n</body>`);
          delete bundle[fileName];
        } else if (fileName.endsWith(".css")) {
          const css = String(item.source);
          page = page.replace(new RegExp(`<link[^>]*href="[^"]*${fileName}"[^>]*>`), () => `<style>${css}</style>`);
          delete bundle[fileName];
        }
      }

      delete bundle["index.html"];
      this.emitFile({ type: "asset", fileName: "importador-reexecucoes.html", source: page });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === "offline" && singleHtmlFile()],
  // caminhos relativos: funciona no GitHub Pages com qualquer nome de repositório
  base: "./",
  build:
    mode === "offline"
      ? { outDir: "offline", modulePreload: false, rollupOptions: { output: { inlineDynamicImports: true } } }
      : {},
}));
