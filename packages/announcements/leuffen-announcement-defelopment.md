---
name: leuffen-announcements-development
description: Leuffen Announcements dient zur Anzeige zeitgesteuerter Meldungen auf Webseiten, beispielsweise Urlaubszeiten, geänderten Öffnungszeiten, Terminankündigungen und sonstigen Hinweisen. Diesen Skill bei Integration, Anpassung und Styling von Leuffen Announcements laden.
---

# Leuffen Announcements Development Skill

## Integration

Installiere bei Bedarf `@leuffen/announcements` und
`@nextrap/nte-dialog-component` und importiere das Paket:

```ts
import '@leuffen/announcements';
```

Bei Jekyll die Daten aus `_data/openhours.yml` im vorhandenen Script-Tag
des Layouts vor der Initialisierung bereitstellen:

```liquid
window.openhours = {{ site.data.openhours | jsonify }};
```

## Elemente

```html
<leuffen-announcements type="vacation" display-mode="title">
  Reguläre Öffnungszeiten
</leuffen-announcements>

<leuffen-announcements type="info" display-mode="full" max-announcements="3">
</leuffen-announcements>

<leuffen-vacation-modal></leuffen-vacation-modal>
```

- `type`: `vacation`, `info`, `popup`. Ohne Angabe alle Typen. Urlaub wird
  auch vor Beginn angezeigt, Hinweise und Popups nur im aktiven Zeitraum.
- `display-mode`: `title` zeigt nur den Titel, `full` auch den Text, sofern
  vorhanden. Ohne Attribut bleibt Urlaub auf den Titel beschränkt;
  andere Typen zeigen auch den Text.
- `max-announcements`: Maximale Anzahl nach dem Typfilter; `0` zeigt keine
  Meldungen, ohne gültiges Limit werden alle angezeigt.
- `data-class`: CSS-Klasse des Listencontainers.
- `leuffen-vacation-modal`: Einmal pro Seite einbinden. Zeigt aktive
  Meldungen vom Typ `popup` und Urlaub mit `popup: true` nacheinander an.
  Die Variante bestimmt Icon und Farbe im Dialogtitel.

## Styling

Die Meldungen werden im Light DOM gerendert und lassen sich über normales
CSS gestalten:

```css
.leuffen-announcement {}
.leuffen-announcement[type="vacation"] {}
.leuffen-announcement[variant="warning"] {}
.leuffen-announcement-title {}
.leuffen-announcement-body {}

leuffen-announcements[no-announcements] {}
```

Varianten: `info`, `warning`, `danger`, `success`.
Ohne Meldungen wird der ursprüngliche Slot-Inhalt angezeigt. Die bisherige
Klasse `no-announcements` bleibt ebenfalls verfügbar. Ist ein explizit
gewählter Typ per `_features` deaktiviert, bleibt das Element leer.

## Mock-Modus

```html
<leuffen-announcements mock-mode="multi-msg"></leuffen-announcements>
```

- `close`: Dauerhafte Schließungsmeldung.
- `no-msg`: Keine Meldungen.
- `single-msg`: Eine Testmeldung.
- `multi-msg`: Zehn unterschiedliche Testmeldungen.

Beide Elemente unterstützen `mock-mode` unabhängig von `window.openhours`.
Mock-Modi ausschließlich zum Testen verwenden und vor der Veröffentlichung
entfernen.

## Referenzen

[Originalpaket und Datenspezifikation](https://github.com/leuffen/leuffen-monorepo/tree/main/packages/announcements)
