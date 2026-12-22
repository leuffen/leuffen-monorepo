# Architektur: Vite Jekyll HMR Manager

## Zweck

Vite-HMR verarbeitet importierte JavaScript-, TypeScript-, CSS- und SCSS-Module unverändert. Für den von Jekyll erzeugten HTML-Output übernimmt das Plugin den Reload.

Jekyll läuft mit `--watch` ohne `--incremental`, damit Änderungen an Includes und globalen Abhängigkeiten zuverlässig gebaut werden. Es startet keinen eigenen LiveReload-Server.

## Ablauf einer Jekyll-Änderung

1. Der Vite-Watcher beobachtet `watchDir`. Das Plugin berücksichtigt `add`, `change` und `unlink` für HTML-Dateien mit einer konfigurierten Endung.
2. Bei `add` und `change` wartet das Plugin kurz und vergleicht die Dateigröße mit dem letzten Stand. Gleich große Dateien lösen keinen Reload aus. `unlink` entfernt den gespeicherten Stand und löst sofort einen Reload aus.
3. Das Plugin sendet Vites `full-reload` mit `path: "*"`. Jeder verbundene Tab lädt seine aktuelle URL neu. Es gibt keinen eigenen HMR-Client, keinen Dialog und keinen Seitenwechsel.

Im Jekyll-Proxy-Setup bindet das Layout `/@vite/client` ein. Für direkt von Vite ausgeliefertes HTML übernimmt Vite diese Einbindung.

Mit `debug: true` protokolliert das Plugin Watcher-Ereignisse und Reloads im Vite-Terminal.

## Paketaufbau

`index.ts` enthält das Vite-Plugin und die Watcher-Logik. Nx baut das veröffentlichbare Dual-Paket (ESM und CommonJS) nach `dist/packages/vite-jekyll-hmr-manager/`. Das Target `nx-release-publish` baut zuerst und veröffentlicht anschließend diesen Ordner; der GitHub-Workflow startet nach dem Push eines Nx-Release-Tags.

## Bekannte Einschränkung

Der Dateigrößenvergleich verhindert Reloads durch gleich lange dynamische Datumsangaben oder Cache-IDs, erkennt aber auch andere gleich große Inhaltsänderungen nicht. Schreibt Jekyll mehrere HTML-Dateien mit geänderter Größe, kann das Plugin mehrere Reloads auslösen.
