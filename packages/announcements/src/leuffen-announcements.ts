import { domReady, markdownToHtml, sleep } from './functions.js';
import { OfficeHours } from './office-hours.js';
import type { AnnouncementMockMode, AnnouncementType } from './types.js';

export class LeuffenAnnouncements extends HTMLElement {
  private generatedContainer: HTMLDivElement | null = null;

  async connectedCallback(): Promise<void> {
    await domReady();
    await sleep(100);
    if (!this.isConnected) return;

    const list = (name: string) =>
      (this.getAttribute(name) ?? '').split(/[\s,]+/).filter(Boolean);
    const types = list('type');
    const type = types.length === 1 ? types[0] : null;
    const variants = list('variants');
    const excluded = list('exclude-variants');
    const displayMode = this.getAttribute('display-mode');
    const mockMode = this.getAttribute('mock-mode') as AnnouncementMockMode | null;
    const data = OfficeHours.getMockData(mockMode, type) ?? window.openhours;
    if (data === undefined) {
      console.error('[leuffen-announcements] window.openhours not defined');
      return;
    }

    // Nur der Slot liegt im Shadow DOM; Meldungen und Fallback bleiben im Light DOM.
    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    this.generatedContainer?.remove();
    this.generatedContainer = null;
    root.replaceChildren();

    // Ein explizit deaktivierter Typ darf auch keinen Fallback anzeigen.
    if (types.length && types.every(value => data._features?.[value as AnnouncementType] === false)) {
      console.warn(`[leuffen-announcements] Disabled announcement types: ${types.join(', ')}. Nothing will be displayed.`);
      this.classList.add('no-announcements');
      this.setAttribute('no-announcements', '');
      return;
    }

    const openhours = new OfficeHours();
    openhours.loadStruct(data);

    // Das Limit gilt erst nach der Auswahl des Meldungstyps.
    const max = this.getAttribute('max-announcements');
    const limit = max === null || max.trim() === '' ? NaN : Number(max);
    const matching = openhours.getAnnouncements(type).filter(message =>
      (types.length < 2 || types.includes(message.type)) &&
      (!variants.length || variants.includes(message.variant)) &&
      !excluded.includes(message.variant),
    );
    const messages = Number.isSafeInteger(limit) && limit >= 0
      ? matching.slice(0, limit)
      : matching;
    this.classList.toggle('no-announcements', messages.length === 0);
    this.toggleAttribute('no-announcements', messages.length === 0);

    const slot = document.createElement('slot');
    root.append(slot);
    if (messages.length === 0) return;

    const announcements = document.createElement('div');
    announcements.dataset['owner'] = 'leuffen-announcements';
    announcements.slot = 'announcements';
    slot.name = 'announcements';
    const dataClass = this.getAttribute('data-class');
    if (dataClass !== null) announcements.className = dataClass;

    for (const message of messages) {
      const item = document.createElement('div');
      item.dataset['owner'] = 'leuffen-announcement';
      item.classList.add(
        'leuffen-announcement',
        'announcement',
        `announcement-${message.type}`,
        `announcement-variant-${message.variant}`,
      );
      item.setAttribute('type', message.type);
      item.setAttribute('variant', message.variant);
      if (message.type === 'vacation' && message.popup) item.classList.add('has-popup');
      if (message.is_closed) item.classList.add('is-closed');

      // Ohne expliziten Modus bleibt die bisherige Darstellung je Typ erhalten.
      const title = document.createElement('div');
      title.className = 'leuffen-announcement-title announcement-title';
      title.innerHTML = markdownToHtml(message.title);
      item.append(title);
      const showBody = displayMode === 'full' ||
        (displayMode !== 'title' && message.type !== 'vacation');
      if (showBody && message.text) {
        const body = document.createElement('div');
        body.className = 'leuffen-announcement-body announcement-text';
        body.innerHTML = markdownToHtml(message.text.replace(/\n/g, '<br>'));
        item.append(body);
      }
      announcements.append(item);
    }

    this.generatedContainer = announcements;
    this.append(announcements);
  }
}

if (!customElements.get('leuffen-announcements')) {
  customElements.define('leuffen-announcements', LeuffenAnnouncements);
}
