export default {
  base: "./",
  build: {
    outDir: "../static/previews",
    emptyOutDir: true,
    rollupOptions: {
      input: "main.tsx",
      output: {
        entryFileNames: "site.js",
        assetFileNames: (a) =>
          a.names[0].endsWith(".css") ? "site.css" : "[name][extname]",
      },
    },
  },
};
