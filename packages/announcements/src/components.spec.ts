import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LeuffenAnnouncements } from './leuffen-announcements.js';
import { LeuffenVacationDialog } from './leuffen-vacation-dialog.js';
import { LeuffenVacationModal } from './leuffen-vacation-modal.js';

function setOpenHours(from = '2026-08-03', till = '2026-08-14'): void {
  window.openhours = {
    _editor: 'openhours',
    table: [],
    _status_values: [],
    json: [],
    vacation: [
      {
        from,
        till,
        title: '**Praxisurlaub**',
        text: 'Ab Montag\nsind wir wieder da.',
      },
    ],
  };
}

async function initializeComponents(): Promise<void> {
  document.dispatchEvent(new Event('DOMContentLoaded'));
  await vi.runAllTimersAsync();
}

describe('announcement components', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-05T12:00:00Z'));
    document.body.innerHTML = '';
    setOpenHours();
  });

  afterEach(() => {
    delete window.openhours;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders upcoming vacations like the original news component', async () => {
    const announcements = new LeuffenAnnouncements();
    announcements.innerHTML = 'Keine aktuellen Hinweise';
    document.body.append(announcements);

    await initializeComponents();

    expect(announcements.innerHTML).toContain('<strong>Praxisurlaub</strong>');
    expect(
      announcements.querySelector('[data-owner="leuffen-announcements"]'),
    ).not.toBeNull();
    expect(announcements.classList.contains('no-announcements')).toBe(false);
    expect(announcements.querySelector('.leuffen-announcement-body')).toBeNull();
  });

  it('shows only the title in title mode, even when text is available', async () => {
    window.openhours = {
      vacation: [{ type: 'info', title: 'Hinweis', text: 'Beschreibung' }],
    };
    const announcements = new LeuffenAnnouncements();
    announcements.setAttribute('display-mode', 'title');
    document.body.append(announcements);

    await initializeComponents();

    expect(announcements.querySelector('.leuffen-announcement-title')?.textContent).toBe('Hinweis');
    expect(announcements.querySelector('.leuffen-announcement-body')).toBeNull();
  });

  it('shows vacation text in full mode without creating an empty body', async () => {
    window.openhours = {
      vacation: [
        { type: 'vacation', till: '2026-08-14', title: 'Urlaub', text: 'Beschreibung' },
        { type: 'vacation', till: '2026-08-14', title: 'Nur Titel' },
      ],
    };
    const announcements = new LeuffenAnnouncements();
    announcements.setAttribute('display-mode', 'full');
    document.body.append(announcements);

    await initializeComponents();

    const items = announcements.querySelectorAll('.leuffen-announcement');
    expect(items).toHaveLength(2);
    expect(items[0].querySelector('.leuffen-announcement-body')?.textContent).toBe('Beschreibung');
    expect(items[1].querySelector('.leuffen-announcement-body')).toBeNull();
  });

  it('retains the authored fallback when no vacation is upcoming', async () => {
    setOpenHours('2026-07-01', '2026-07-02');
    const announcements = new LeuffenAnnouncements();
    announcements.innerHTML = 'Keine aktuellen Hinweise';
    document.body.append(announcements);

    await initializeComponents();

    expect(announcements.textContent).toBe('Keine aktuellen Hinweise');
    expect(announcements.classList.contains('no-announcements')).toBe(true);
    expect(announcements.hasAttribute('no-announcements')).toBe(true);
    expect(announcements.shadowRoot?.querySelector('slot')?.name).toBe('');
  });

  it('opens the programmatic dialog with the active legacy vacation', async () => {
    const show = vi
      .spyOn(LeuffenVacationDialog, 'show')
      .mockResolvedValue({ submitted: false });
    document.body.append(new LeuffenVacationModal());

    await initializeComponents();

    expect(show).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenCalledWith({
      title: '**Praxisurlaub**',
      text: 'Ab Montag\nsind wir wieder da.',
      type: 'vacation',
      variant: 'info',
    });
  });

  it('renders mock messages in the light DOM and limits the filtered list', async () => {
    delete window.openhours;
    const announcements = new LeuffenAnnouncements();
    announcements.setAttribute('mock-mode', 'multi-msg');
    announcements.setAttribute('type', 'info');
    announcements.setAttribute('max-announcements', '3');
    document.body.append(announcements);

    await initializeComponents();

    const items = announcements.querySelectorAll('div.leuffen-announcement[type="info"]');
    expect(items).toHaveLength(3);
    expect(items[0].querySelector('div.leuffen-announcement-title')?.textContent).toBe('Announcement 1');
    expect(items[0].querySelector('div.leuffen-announcement-body')?.textContent).toContain('Lorem ipsum');
    expect(items[1].querySelector('.leuffen-announcement-body')).toBeNull();
    expect(items[1].getAttribute('variant')).toBe('warning');
    expect(announcements.shadowRoot?.querySelector('.leuffen-announcement')).toBeNull();
    expect(announcements.hasAttribute('no-announcements')).toBe(false);
  });

  it('keeps the fallback slot in no-msg mock mode without real data', async () => {
    delete window.openhours;
    const announcements = new LeuffenAnnouncements();
    announcements.setAttribute('mock-mode', 'no-msg');
    announcements.innerHTML = '<strong>Fallback</strong>';
    document.body.append(announcements);

    await initializeComponents();

    expect(announcements.querySelector('strong')?.textContent).toBe('Fallback');
    expect(announcements.hasAttribute('no-announcements')).toBe(true);
    expect(announcements.shadowRoot?.querySelector('slot')?.name).toBe('');
  });

  it('marks a close mock as a closed vacation', async () => {
    delete window.openhours;
    const announcements = new LeuffenAnnouncements();
    announcements.setAttribute('mock-mode', 'close');
    document.body.append(announcements);

    await initializeComponents();

    expect(announcements.querySelector('.leuffen-announcement.is-closed[type="vacation"]')).not.toBeNull();
  });

  it('waits for each popup to close before showing the next variant', async () => {
    window.openhours = {
      vacation: [
        { type: 'popup', title: 'First', variant: 'danger' },
        { type: 'info', title: 'No popup' },
        {
          type: 'vacation', title: 'Second', popup: true, variant: 'warning',
          popup_from: '2026-08-05', till: '2026-08-14',
        },
        { type: 'popup', title: 'Third', variant: 'success' },
      ],
    };
    let closeFirst!: (result: { submitted: false }) => void;
    const first = new Promise<{ submitted: false }>((resolve) => {
      closeFirst = resolve;
    });
    const show = vi.spyOn(LeuffenVacationDialog, 'show')
      .mockReturnValueOnce(first)
      .mockResolvedValue({ submitted: false });
    document.body.append(new LeuffenVacationModal());

    await initializeComponents();
    expect(show).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenNthCalledWith(1, {
      title: 'First', text: '', type: 'popup', variant: 'danger',
    });

    closeFirst({ submitted: false });
    await vi.runAllTimersAsync();
    expect(show).toHaveBeenCalledTimes(3);
    expect(show).toHaveBeenNthCalledWith(2, {
      title: 'Second', text: '', type: 'vacation', variant: 'warning',
    });
    expect(show).toHaveBeenNthCalledWith(3, {
      title: 'Third', text: '', type: 'popup', variant: 'success',
    });
  });

  it('does not open the dialog outside the vacation period', async () => {
    setOpenHours('2026-08-06', '2026-08-14');
    const show = vi
      .spyOn(LeuffenVacationDialog, 'show')
      .mockResolvedValue({ submitted: false });
    document.body.append(new LeuffenVacationModal());

    await initializeComponents();

    expect(show).not.toHaveBeenCalled();
  });
});
