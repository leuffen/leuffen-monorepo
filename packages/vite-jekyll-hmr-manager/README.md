# @leuffen/vite-jekyll-hmr-manager

Vite-Plugin für Jekyll-Entwicklungsumgebungen. Das Paket verbindet Vite-HMR für JavaScript, TypeScript, CSS und SCSS mit dem von Jekyll erzeugten HTML-Output.

## Funktionen

- Vite-HMR bleibt für importierte JavaScript-, TypeScript-, CSS- und SCSS-Module aktiv.
- Das konfigurierte `watchDir` wird auf Änderungen überwacht.
- Neue, gelöschte oder in der Dateigröße geänderte HTML-Dateien lösen einen Reload aus.
- Der Dateigrößenvergleich verhindert unnötige Reloads, wenn sich bei jedem Jekyll-Build nur dynamische Datumsangaben oder Cache-Update-IDs ändern, die resultierende HTML-Datei aber gleich groß bleibt.
- Jeder verbundene Browser-Tab lädt seine aktuelle URL neu, ohne Dialog oder Seitenwechsel.
- Mit `debug: true` werden Watcher- und Seitenänderungen im Vite-Terminal protokolliert.

## Einbindung

```ts
// Vite-Konfiguration
import { defineConfig } from "vite";
import jekyllHmrManager from "@leuffen/vite-jekyll-hmr-manager";

export default defineConfig({
  plugins: [
    jekyllHmrManager({
      watchDir: "/var/www/html",
      debug: true,
    }),
  ],
  server: {
    hmr: true,
  },
});
```

Das Paket kann direkt aus npm oder über einen Workspace installiert werden:

```bash
npm install -D @leuffen/vite-jekyll-hmr-manager
```

### Verwendung als Workspace-Paket

Das Paket wird im Monorepo mit Nx gebaut:

```bash
npm run build -w @leuffen/vite-jekyll-hmr-manager
```

Der veröffentlichbare Paketordner ist `dist/packages/vite-jekyll-hmr-manager` relativ zur Monorepo-Wurzel. Für lokale Tests diesen gebauten Ordner verlinken oder daraus mit `npm pack` ein Tarball erstellen und im verbrauchenden Projekt installieren. Der Quellordner unter `packages/` ist kein gebautes npm-Paket.

Bei einer normalen Installation aus der npm-Registry ist kein Build erforderlich; das Paket enthält ESM-, CommonJS- und Typdateien direkt in seiner Wurzel.

## Jekyll-Proxy-Setup

Wenn die HTML-Seiten von einem separaten Jekyll-Server über Vite proxied werden, kann Vite `transformIndexHtml` nicht auf die Jekyll-Antwort anwenden. In diesem Fall muss im Jekyll-Layout der Vite-Client eingebunden werden:

```html
<script src="/@vite/client" type="module"></script>
```

Der Jekyll-Proxy sollte keinen eigenen LiveReload-Server starten. Für die Proxy-Variante genügt:

```bash
jekyll serve --watch
```

Das Paket überwacht den Jekyll-Output selbst.

## Optionen

### `watchDir`

```ts
watchDir?: string
```

Verzeichnis, in dem Jekyll die erzeugten Dateien ablegt. Standard:

```text
/var/www/html
```

### `extensions`

```ts
extensions?: string[]
```

Dateiendungen, die eine Seitenänderung auslösen. Standard:

```ts
[".html"]
```

### Vergleich der Dateigröße

Das Plugin verwendet bewusst die Dateigröße statt eines Inhalts-Hashes. Bei Jekyll ändern sich durch vollständige Builds häufig dynamische Datumsangaben wie `site.time` oder Cache-Update-IDs in Asset-URLs. Wenn dadurch nur der Inhalt ausgetauscht wird, die HTML-Datei aber gleich groß bleibt, soll kein unnötiges Update ausgelöst werden.

Diese Heuristik erkennt keine Inhaltsänderungen, bei denen die Dateigröße unverändert bleibt.

### `debug`

```ts
debug?: boolean
```

Aktiviert ausführliche Logs im Vite-Terminal. Standard ist `false`.

Beispiel für eine Debug-Ausgabe:

```text
[vite-jekyll-hmr-manager] watcher event
[vite-jekyll-hmr-manager] sending full reload
```

## Verhalten bei Änderungen

| Änderung | Verhalten |
|---|---|
| Importierte TS-/JS-Datei | Vite-HMR |
| Importierte CSS-/SCSS-Datei | Vite-HMR |
| Neue, gelöschte oder in der Dateigröße geänderte HTML-Datei | Reload der aktuell geöffneten URL |
| Watcher-Event ohne geänderte Dateigröße | Kein Reload |
| Andere Datei im Jekyll-Output | Keine Seitenänderung |

## Paket bauen und veröffentlichen

Aus der Monorepo-Wurzel:

```bash
npx nx build @leuffen/vite-jekyll-hmr-manager
cd dist/packages/vite-jekyll-hmr-manager
npm pack --dry-run
```

Der Build-Ordner enthält `package.json`, `README.md`, `index.js` (ESM), `index.cjs` (CommonJS) und `index.d.ts` einschließlich weiterer Typdeklarationen. Nx Release veröffentlicht diesen Ordner direkt; im npm-Paket gibt es keinen zusätzlichen `dist/`-Unterordner.

Eine neue Version aus der Monorepo-Wurzel erstellen und samt Release-Tag pushen:

```bash
npx nx release patch --skip-publish -p @leuffen/vite-jekyll-hmr-manager
git push --follow-tags
```

Der bestehende GitHub-Workflow `.github/workflows/publish.yml` reagiert auf den Release-Tag, baut das Paket und veröffentlicht es mit `nx release publish --provenance`. Die npm-Berechtigung für Trusted Publishing muss für dieses Paket auf `leuffen/leuffen-monorepo` und `publish.yml` eingerichtet sein. Auch beim direkten Aufruf des Nx-Publish-Targets wird zuerst das Build-Target ausgeführt.
