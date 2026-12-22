import { domReady, sleep } from './functions.js';
import { LeuffenVacationDialog } from './leuffen-vacation-dialog.js';
import { OfficeHours } from './office-hours.js';
import type { AnnouncementMockMode } from './types.js';

/** <leuffen-vacation-modal remember-close="yes"> merkt geschlossene Popups pro Tab. */
export class LeuffenVacationModal extends HTMLElement {
  async connectedCallback(): Promise<void> {
    this.style.display = 'none';
    await domReady();
    await sleep(100);

    if (!this.isConnected) return;
    const mockMode = this.getAttribute('mock-mode') as AnnouncementMockMode | null;
    const data = OfficeHours.getMockData(mockMode, 'popup') ?? window.openhours;
    if (data === undefined) {
      console.error('[leuffen-vacation-modal] window.openhours not defined');
      return;
    }
    if (!Array.isArray(data.vacation)) return;

    const openhours = new OfficeHours();
    openhours.loadStruct(data);
    console.log('[leuffen-vacation-modal] openhours loaded', openhours);

    const rememberClose = this.getAttribute('remember-close') === 'yes';

    // show() löst erst nach dem Schließen auf; die nächste Meldung wartet darauf.
    for (const popup of openhours.getActivePopups()) {
      if (!this.isConnected) break;
      const key = rememberClose ? `leuffen:closed:${JSON.stringify(popup)}` : null;
      if (key) {
        try {
          if (window.sessionStorage.getItem(key) === '1') continue;
        } catch {
          // Bei gesperrtem Storage bleibt das Popup sichtbar.
        }
      }

      console.log('[leuffen-vacation-modal] showing announcement modal');
      await LeuffenVacationDialog.show({
        title: popup.title,
        text: popup.text,
        type: popup.type,
        variant: popup.variant,
      });

      if (key) {
        try {
          window.sessionStorage.setItem(key, '1');
        } catch {
          // Auch bei vollem oder gesperrtem Storage weitere Popups anzeigen.
        }
      }
    }
  }
}

if (!customElements.get('leuffen-vacation-modal')) {
  customElements.define('leuffen-vacation-modal', LeuffenVacationModal);
}
