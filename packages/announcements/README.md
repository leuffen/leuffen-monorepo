# @leuffen/announcements

Das Package registriert `<leuffen-announcements>` und
`<leuffen-vacation-modal>` und exportiert `OfficeHours`. Die Daten kommen
weiterhin aus `window.openhours` (beispielsweise aus `_data/openhours.yml`).
Das vollständige aktuelle Dateiformat steht in
[openhours.schema.json](openhours.schema.json).

## Installation

```bash
npm install @leuffen/announcements @nextrap/nte-dialog-component
```

```ts
import '@leuffen/announcements';
```

## Input Data

Pflege alle Daten in `_data/openhours.yml`, entsprechend dem kommentierten
[openhours.example.yml](openhours.example.yml) und dem
[openhours.schema.json](openhours.schema.json). Alle drei Meldungstypen stehen
im bestehenden Array `vacation`.

Serialisiere die vollständigen Daten wie im
[ThemeJS2-Basislayout](https://github.com/leuffen/themejs2/blob/main/docs/_layouts/10_blanc.html)
mit der folgenden Zeile im vorhandenen `<script>`-Tag von
`docs/_layouts/10_blanc.html`, vor der Initialisierung der Komponenten.
`jsonify` erzeugt das JSON beim Build direkt aus `site.data.openhours`;
die Daten werden nicht zusätzlich im JavaScript gepflegt.

```liquid
window.openhours = {{ site.data.openhours | jsonify }};
```

## Verwendung in verschiedenen Seitenbereichen

```html
<!-- Alle Meldungen an einer Stelle -->
<leuffen-announcements>Keine aktuellen Hinweise</leuffen-announcements>

<!-- Urlaubsankündigungen im Header -->
<leuffen-announcements type="vacation" data-class="style-ribbon">
</leuffen-announcements>

<!-- Hinweise im Seiteninhalt -->
<leuffen-announcements type="info" data-class="practice-notices">
</leuffen-announcements>

<!-- Optional: Popup-Meldungen zusätzlich im Seiteninhalt -->
<leuffen-announcements type="popup"></leuffen-announcements>

<!-- Geschlossene Popups optional für die Tab-Sitzung ausblenden -->
<leuffen-vacation-modal remember-close="yes"></leuffen-vacation-modal>
```

Nur `remember-close="yes"` speichert geschlossene Popups im `sessionStorage`
des Tabs. Neue oder geänderte Meldungen erscheinen wieder. Standard ist
`remember-close="no"`. Bei fehlendem, leerem oder ungültigem Attribut oder
gesperrtem Storage erscheinen aktive Popups bei jedem Seitenaufruf.
Die Meldungsliste bleibt unverändert.

Ohne `type` zeigt die Liste alle relevanten Meldungstypen an. Mit
`type="vacation"`, `type="info"` oder `type="popup"` erscheinen nur
Meldungen dieses Typs. Mehrere Instanzen können dieselbe Datenquelle nutzen.
Mit `max-announcements="3"` wird die Liste nach dem Typfilter auf maximal
drei Meldungen begrenzt. Ohne gültige nichtnegative Ganzzahl gibt es kein
Limit. Der Wert `0` zeigt keine Meldungen. Die Fallback-Inhalte bleiben
als normale Slot-Inhalte erhalten, wenn keine passende Meldung vorliegt.

`display-mode="title"` zeigt unabhängig vom Typ nur den Titel;
`display-mode="full"` zeigt den Titel und den Text, sofern vorhanden.
Ohne gültigen Modus bleibt die bisherige typspezifische Darstellung erhalten.
Die Option beeinflusst nur die Liste, nicht die Popup-Dialoge.

```html
<leuffen-announcements type="info" display-mode="title"></leuffen-announcements>
<leuffen-announcements type="vacation" display-mode="full"></leuffen-announcements>
```

| Typ | Anzeige ohne Display Mode | Automatisches Popup |
| --- | --- | --- |
| `vacation` | Titel im Anzeigezeitraum | Bei `popup: true` im aktiven Zeitraum |
| `info` | Titel und Text im aktiven Zeitraum | Nein |
| `popup` | Titel und Text im aktiven Zeitraum | Im aktiven Zeitraum |

Bei Urlaub ist `till` erforderlich. Ohne `from` erscheint der Titel sofort.
Das Urlaubs-Pop-up beginnt innerhalb des Anzeigezeitraums ab `popup_from`
oder ersatzweise `from`. Ohne Startdatum bleibt es aus. `_features.popup`
betrifft nur eigenständige Pop-ups. Für die interne Terminbuchung
(`_features.appointments: true`) begrenzen `closed_from` und `closed_till`
die Schließung bei `is_closed: true`. Ohne eigene Daten gelten bei
Altdaten `from` und `till`. Alle Enddaten gelten einschließlich.

Der Modal-Controller zeigt alle
aktiven Popups in Dateireihenfolge nacheinander an, jeweils erst nach dem
Schließen des vorherigen Nextrap-Dialogs. Die Variante bestimmt Icon und
Farbe im Dialogtitel (Theme-Variablen `--nt-danger`, `--nt-warning`,
`--nt-info`, `--nt-success`).

## CSS-Klassen

`data-class` bleibt die Klasse des generierten Listencontainers. Jede
Meldung ist ein eigenes `div.leuffen-announcement[type][variant]` im
Light DOM, mit `data-owner="leuffen-announcement"`. Die Attribute `type`
und `variant` entsprechen der YAML-Datei. Die bisherigen Klassen
`announcement`, `announcement-<type>` und
`announcement-variant-<variant>` bleiben erhalten. Urlaub mit aktiviertem
Popup erhält zusätzlich `has-popup`, bei Schließung zusätzlich
`is-closed`. Titel und optionaler Text sind DIVs mit den Klassen
`leuffen-announcement-title` bzw. `leuffen-announcement-body` (zusätzlich
`announcement-title` und `announcement-text`).

Bei einer leeren Liste setzt der Host sowohl die bisherige Klasse
`no-announcements` als auch das gleichnamige Attribut. Der normale
Slot zeigt den authored Fallback; explizit deaktivierte Typen bleiben
wie bisher vollständig leer.

```css
leuffen-announcements.no-announcements {
  display: none;
}

.practice-notices {
  display: grid;
  gap: 1rem;
}

.announcement-variant-warning {
  border-inline-start: 4px solid currentColor;
  padding-inline-start: 1rem;
}
```

## Mock-Modus

Zum Testen des Layouts ohne echte Daten setzen beide Elemente das
Attribut `mock-mode`:

| Wert | Testdaten |
| --- | --- |
| `close` | Schließungsmeldung (Urlaub mit Popup) |
| `no-msg` | Keine Meldungen, Fallback sichtbar |
| `single-msg` | Eine Meldung mit Titel und Lorem-Ipsum-Text |
| `multi-msg` | Zehn Meldungen, mit und ohne Text, in allen Varianten |

```html
<leuffen-announcements type="info" mock-mode="multi-msg" max-announcements="3">
  Keine aktuellen Hinweise
</leuffen-announcements>

<leuffen-vacation-modal mock-mode="multi-msg"></leuffen-vacation-modal>
```

Der Mock-Modus ersetzt die Datenquelle nur für das jeweilige Element
und verändert `window.openhours` nicht. Ein gesetzter Typ bestimmt den
Mock-Typ (außer bei `close`); der Modal-Controller testet die Popup-Typen.
Ohne Mock-Modus gelten die normalen Daten.

## OfficeHours

```ts
import { OfficeHours } from '@leuffen/announcements';

const officeHours = new OfficeHours();
if (window.openhours) {
  officeHours.loadStruct(window.openhours);
  const notices = officeHours.getAnnouncements('info');
  const upcomingVacations = officeHours.getUpcomingVacation(null);
  const activePopup = officeHours.getActivePopup(); // Bisherige API: erstes Popup
  const activePopups = officeHours.getActivePopups(); // Alle aktiven Popups
}
```

## Kompatibilität

Alte Einträge ohne `type` bleiben Urlaubsmeldungen; fehlen dort `popup`
und `is_closed`, gilt wie bisher jeweils `true`. Bei einem expliziten
`type: 'vacation'` gilt für fehlendes `is_closed` der neue Standardwert
`false`. `short_text` bleibt zulässig, wird jedoch nicht angezeigt.
Strukturierte Zeiten unterstützen weiterhin `to`, englische Wochentage
und den Status `open`; neue Daten nutzen `till`, numerische Wochentage
(auch als String) und beispielsweise `Offen`. Andere Statuswerte werden
nicht automatisch als geöffnet interpretiert. Die vorhandenen
`getVacation`- und `getUpcomingVacation`-Methoden liefern weiterhin
Urlaubsdaten; `isOpen` berücksichtigt die Schließungsoption.

| Alt | Neu |
| --- | --- |
| `<liweco-news>` | `<leuffen-announcements>` |
| `<liweco-vacation-modal>` | `<leuffen-vacation-modal>` |
| `window.openhours` | `window.openhours` |
| `OfficeHours` | `OfficeHours` |

## Listenfilter

`_features.variants` definiert die Kategorien für Mitteilungen. Jeder
Eintrag enthält `value`, `label` und `description`. Standard sind `info`
und `warning`. Die Variante `warning` verwendet nur den Titel. Die
Beschreibung muss zur Platzierung im Template passen. Bestehende Werte
bleiben erhalten. `variants` am Element filtert kommagetrennt, leer
bedeutet alle Varianten.

`type`, `variants` und `exclude-variants` akzeptieren durch Komma oder
Leerzeichen getrennte Werte. Ohne Filter sind alle aktiven Meldungen
zugelassen. Ausschlüsse haben Vorrang. Erst danach greift `max-announcements`.
Die Filter wirken nur auf diese Liste, nicht auf den Dialog.

```html
<leuffen-announcements type="info" variants="warning" display-mode="title"></leuffen-announcements>
<leuffen-announcements type="info" variants="info,notdienst"></leuffen-announcements>
```
