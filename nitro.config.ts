import { defineNitroConfig } from "nitro/config";

export default defineNitroConfig({
  rollupConfig: {
    plugins: [{
      name: "store-worker-import-meta-fallback",
      renderChunk(code) {
        // Workerd does not provide import.meta.url. Guard before minification,
        // including aliased createRequire calls and bundler-generated helpers.
        if (!code.includes("import.meta.url")) return null;
        return {
          code: code.replace(/import\.meta\.url/g, '(import.meta.url || "file:///")'),
          map: null,
        };
      },
      generateBundle(_options, bundle) {
        // Also cover the bundler's own _runtime chunk, emitted after renderChunk.
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== "chunk") continue;
          chunk.code = chunk.code.replace(/import\.meta\.url(?!\s*\|\|)/g, '(import.meta.url || "file:///")');
        }
      },
    }],
  },
});