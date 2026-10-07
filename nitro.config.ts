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
    }],
  },
});