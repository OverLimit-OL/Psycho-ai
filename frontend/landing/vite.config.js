import { readFileSync } from "node:fs";

// Stable entry names let Jinja and the standalone preview use the same build.
export default {
  plugins: [
    {
      name: "play-loader",
      transformIndexHtml(html) {
        const intro = readFileSync(
          new URL("../../templates/play_loader.html", import.meta.url),
          "utf8",
        );
        return html.replace('<div id="root">', intro + '<div id="root">');
      },
    },
  ],
  build: {
    license: { fileName: "software-licenses.json" },
    rollupOptions: {
      output: {
        entryFileNames: "site.js",
        assetFileNames: (asset) =>
          asset.names[0].endsWith(".css")
            ? "site.css"
            : "assets/[name]-[hash][extname]",
      },
    },
  },
};
