import type { Plugin, ViteDevServer } from "vite";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

export interface ViteJekyllHmrManagerOptions {
  /** Verzeichnis für den Jekyll-Output. Standard: /var/www/html. */
  watchDir?: string;
  /** Nur Dateien mit diesen Endungen werden berücksichtigt. Standard: *.html. */
  extensions?: string[];
  /** Ausführliche Ausgaben im Vite-Terminal aktivieren. */
  debug?: boolean;
}

function isInside(file: string, directory: string): boolean {
  return file === directory || file.startsWith(directory + path.sep);
}

async function fileSize(file: string): Promise<number> {
  return (await stat(file)).size;
}

async function findHtmlFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return findHtmlFiles(file);
    return entry.isFile() && entry.name.endsWith(".html") ? [file] : [];
  }));
  return files.flat();
}

export function viteJekyllHmrManager(options: ViteJekyllHmrManagerOptions = {}): Plugin {
  const watchDir = path.resolve(options.watchDir ?? "/var/www/html");
  const extensions = options.extensions ?? [".html"];
  const debug = options.debug ?? false;
  const fileSizes = new Map<string, number>();
  const pendingChanges = new Map<string, ReturnType<typeof setTimeout>>();

  return {
    name: "vite-jekyll-hmr-manager",
    async configureServer(server: ViteDevServer) {
      try {
        const initialFiles = await findHtmlFiles(watchDir);
        await Promise.all(initialFiles.map(async (file) => {
          fileSizes.set(file, await fileSize(file));
        }));
        if (debug) console.log("[vite-jekyll-hmr-manager] initialized HTML fingerprints", { count: initialFiles.length });
      } catch (error) {
        if (debug) console.log("[vite-jekyll-hmr-manager] unable to initialize HTML fingerprints", { directory: watchDir, error });
      }

      server.watcher.add(watchDir);
      server.watcher.on("all", (event, file) => {
        const absoluteFile = path.resolve(file);
        if (debug) console.log("[vite-jekyll-hmr-manager] watcher event", { event, file: absoluteFile });
        if (!isInside(absoluteFile, watchDir)) return;
        if (!["add", "change", "unlink"].includes(event)) return;

        const relativeFile = path.relative(watchDir, absoluteFile);
        if (!relativeFile.endsWith(".html")) {
          if (debug) console.log("[vite-jekyll-hmr-manager] ignoring non-HTML change", { event, file: relativeFile });
          return;
        }
        if (!extensions.some((extension) => relativeFile.endsWith(extension))) return;

        const reload = () => {
          if (debug) console.log("[vite-jekyll-hmr-manager] sending full reload", { file: relativeFile });
          server.ws.send({ type: "full-reload", path: "*" });
        };

        const previousTimer = pendingChanges.get(absoluteFile);
        if (previousTimer) clearTimeout(previousTimer);

        if (event === "unlink") {
          fileSizes.delete(absoluteFile);
          pendingChanges.delete(absoluteFile);
          reload();
          return;
        }

        const timer = setTimeout(async () => {
          pendingChanges.delete(absoluteFile);
          try {
            const size = await fileSize(absoluteFile);
            if (fileSizes.get(absoluteFile) === size) {
              if (debug) console.log("[vite-jekyll-hmr-manager] ignoring unchanged file", { file: relativeFile, size });
              return;
            }
            fileSizes.set(absoluteFile, size);
            reload();
          } catch (error) {
            if (debug) console.log("[vite-jekyll-hmr-manager] unable to fingerprint file", { file: relativeFile, error });
          }
        }, 50);
        pendingChanges.set(absoluteFile, timer);
      });
    },
  };
}

export default viteJekyllHmrManager;
