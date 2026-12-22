import type {
  AnnouncementMockMode,
  AnnouncementType,
  AnnouncementVariant,
  LeuOpenHours,
  LeuVacation,
} from './types.js';

export interface OpenHour {
  from: string;
  till: string;
}

export interface Vacation {
  fromDate: Date;
  tillDate: Date;
  title: string;
  text: string;
}

export interface Announcement extends Vacation {
  type: AnnouncementType;
  popup: boolean;
  popupFrom?: Date;
  is_closed: boolean;
  variant: AnnouncementVariant;
}

export interface TimeInterval {
  days?: number;
  months?: number;
}

const DAY_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export class OfficeHours {
  private openHours: Map<string, OpenHour[]> = new Map();
  private announcements: Announcement[] = [];

  private closures: Vacation[] = [];

  private static calendarDate(value: string | Date): Date {
    // Reine Kalendertage beginnen um lokale Mitternacht.
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(value + 'T00:00:00')
      : new Date(value);
  }

  private static convertToDateTime(input: Date | string | null): Date | null {
    if (input === null || input === undefined) return null;
    if (input instanceof Date) return input;
    if (typeof input === 'string') return OfficeHours.calendarDate(input);
    return new Date();
  }

  addOpenHour(dayOfWeek: string, from: string, till: string): void {
    const dayHours = this.openHours.get(dayOfWeek) || [];
    dayHours.push({ from: from.padStart(5, '0'), till: till.padStart(5, '0') });
    this.openHours.set(dayOfWeek, dayHours);
  }

  addVacation(
    fromDate: Date | string,
    tillDate: Date | string,
    title: string,
    text: string,
  ): void {
    this.addAnnouncement(fromDate, tillDate, title, text, {});
  }

  private addAnnouncement(
    from: Date | string,
    till: Date | string,
    title: string,
    text: string,
    options: LeuVacation,
  ): void {
    const type = options.type ?? 'vacation';
    const isClosed = type === 'vacation' && (options.is_closed ?? options.type === undefined);
    // Alte Schließungen verwenden weiterhin den Anzeigezeitraum.
    if (isClosed) {
      const start = options.closed_from || from;
      const end = options.closed_till || till;
      if (end) {
        const fromDate = start ? OfficeHours.calendarDate(start) : new Date(-8640000000000000);
        const tillDate = OfficeHours.calendarDate(end);
        tillDate.setHours(23, 59, 59, 999);
        this.closures.push({ fromDate, tillDate, title, text });
      }
    }

    if (type === 'vacation' && !till) return;
    const fromDate = from === '' ? new Date(-8640000000000000) : OfficeHours.calendarDate(from);
    const tillDate = till === '' ? new Date(8640000000000000) : OfficeHours.calendarDate(till);
    if (!Number.isFinite(fromDate.getTime()) || !Number.isFinite(tillDate.getTime())) return;
    if (till !== '') tillDate.setHours(23, 59, 59, 999);

    const popupStart = options.popup_from || from;
    // Altdaten ohne Typ waren immer Urlaub mit Popup und Schließung.
    this.announcements.push({
      fromDate,
      tillDate,
      title,
      text,
      type,
      popup: options.popup ?? (type === 'vacation'),
      popupFrom: type === 'vacation' && popupStart ? OfficeHours.calendarDate(popupStart) : undefined,
      is_closed: isClosed,
      variant: options.variant ?? 'info',
    });
  }

  private activeAt(announcement: Vacation, date: Date): boolean {
    return date >= announcement.fromDate && date <= announcement.tillDate;
  }

  private getClosedVacation(date: Date): Vacation | undefined {
    return this.closures.find((closure) => this.activeAt(closure, date));
  }

  isVacation(date: Date | string | null = null): boolean {
    const dateTime = OfficeHours.convertToDateTime(date ?? new Date());
    return dateTime !== null && this.announcements.some(
      (announcement) =>
        announcement.type === 'vacation' && this.activeAt(announcement, dateTime),
    );
  }

  getVacation(
    date: Date | string | null = null,
  ): { title: string; text: string } | null {
    const dateTime = OfficeHours.convertToDateTime(date ?? new Date());
    if (dateTime === null) return null;

    const vacation = this.announcements.find(
      (current) => current.type === 'vacation' && this.activeAt(current, dateTime),
    );
    return vacation ? { title: vacation.title, text: vacation.text } : null;
  }

  /**
   * Meldungen im aktiven Anzeigezeitraum. Ohne Typ werden alle Typen berücksichtigt.
   * Beispiel: officeHours.getAnnouncements('info').
   */
  getAnnouncements(type: string | null = null, date = new Date()): Announcement[] {
    return this.announcements.filter(
      (announcement) =>
        (!type || announcement.type === type) &&
        this.activeAt(announcement, date),
    );
  }

  /** Alle aktiven Popups mit ihren Darstellungsvarianten in Dateireihenfolge. */
  getActivePopups(date = new Date()): Announcement[] {
    return this.announcements.filter(
      (announcement) =>
        (announcement.type === 'popup' ||
          (announcement.type === 'vacation' && announcement.popup &&
            announcement.popupFrom !== undefined && date >= announcement.popupFrom)) &&
        this.activeAt(announcement, date),
    );
  }

  /** Erster aktiver Popup-Hinweis; bisheriges Rückgabeformat bleibt erhalten. */
  getActivePopup(date = new Date()): { title: string; text: string } | null {
    const popup = this.getActivePopups(date)[0];
    return popup ? { title: popup.title, text: popup.text } : null;
  }

  /**
   * Erstellt Testdaten mit dauerhaft aktivem Urlaubszeitraum.
   * Beispiel: officeHours.loadStruct(OfficeHours.getMockData('multi-msg') ?? {}).
   */
  static getMockData(
    mode: AnnouncementMockMode | null,
    type: string | null = null,
  ): LeuOpenHours | undefined {
    const lorem = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';
    const period = { from: '2000-01-01', till: '9999-12-31' };
    if (mode === 'no-msg') return { vacation: [] };
    if (mode === 'close') {
      return {
        vacation: [{
          ...period,
          title: 'Announcement 1',
          text: lorem,
          type: 'vacation',
          popup: true,
          is_closed: true,
          variant: 'warning',
        }],
      };
    }
    if (mode !== 'single-msg' && mode !== 'multi-msg') return undefined;

    const types: AnnouncementType[] = ['info', 'popup', 'vacation'];
    const variants: AnnouncementVariant[] = ['info', 'warning', 'danger', 'success'];
    const selectedType = types.find((value) => value === type);
    return {
      vacation: Array.from({ length: mode === 'multi-msg' ? 10 : 1 }, (_, index) => {
        const announcementType = selectedType ??
          (mode === 'single-msg' ? 'popup' : types[index % types.length]);
        return {
          ...(announcementType === 'vacation' ? period : {}),
          title: `Announcement ${index + 1}`,
          text: index % 2 === 0 ? lorem : '',
          type: announcementType,
          popup: announcementType === 'vacation',
          is_closed: false,
          variant: variants[index % variants.length],
        };
      }),
    };
  }

  getUpcomingVacation(interval: TimeInterval | null = null): Vacation[] {
    const currentDate = new Date();
    const endDate = new Date(currentDate);

    const vacations = this.announcements
      .filter((announcement) => announcement.type === 'vacation')
      .map(({ fromDate, tillDate, title, text }) => ({ fromDate, tillDate, title, text }));
    if (interval === null) {
      return vacations.filter(
        (vacation) => vacation.tillDate >= currentDate,
      );
    }
    if (interval.days) endDate.setDate(endDate.getDate() + interval.days);
    if (interval.months) endDate.setMonth(endDate.getMonth() + interval.months);

    return vacations.filter(
      (vacation) =>
        (vacation.fromDate >= currentDate && vacation.fromDate <= endDate) ||
        (vacation.tillDate >= currentDate && vacation.tillDate <= endDate) ||
        (vacation.fromDate <= currentDate && vacation.tillDate >= endDate),
    );
  }

  isOpen(dateTime: Date | string | null = null): boolean {
    const dateObject = OfficeHours.convertToDateTime(dateTime);
    if (dateObject === null) return false;

    return (
      !this.getClosedVacation(dateObject) &&
      this.getTodayOpenDates(dateObject).some((hour) => {
        const currentTime = `${String(dateObject.getHours()).padStart(2, '0')}:${String(dateObject.getMinutes()).padStart(2, '0')}`;
        return currentTime >= hour.from && currentTime <= hour.till;
      })
    );
  }

  getNextOpenDate(dateTime: Date | string | null = null): Date {
    const nextDate = OfficeHours.convertToDateTime(dateTime) as Date;
    while (!this.isOpen(nextDate)) {
      nextDate.setHours(0, 0, 0, 0);
      nextDate.setDate(nextDate.getDate() + 1);
    }
    return nextDate;
  }

  getTodayOpenDates(dateTime: Date | string | null = null): OpenHour[] {
    const dateObject = OfficeHours.convertToDateTime(dateTime) as Date;
    const dayOfWeek = DAY_OF_WEEK[dateObject.getDay()];
    return this.openHours.get(dayOfWeek) || [];
  }

  getHumanReadableOpenDates(dateTime: Date | string | null = null): string {
    const dateObject = OfficeHours.convertToDateTime(dateTime) as Date;
    const vacation = this.getClosedVacation(dateObject);
    if (vacation) {
      return `Closed due to vacation: ${vacation.title}. Next open date: ${DAY_OF_WEEK[this.getNextOpenDate(dateObject).getDay()]} ${this.getNextOpenDate(dateObject).toLocaleDateString()} at 9:00.`;
    }
    if (this.isOpen(dateObject)) {
      const openHours = this.getTodayOpenDates(dateObject);
      const currentOpenHour = openHours.find(
        (hour) =>
          `${String(dateObject.getHours()).padStart(2, '0')}:${String(dateObject.getMinutes()).padStart(2, '0')}` <=
          hour.till,
      );
      return `Currently open till ${currentOpenHour?.till}. Next open date: ${DAY_OF_WEEK[this.getNextOpenDate(dateObject).getDay()]} at 9:00.`;
    }

    const nextOpenDate = this.getNextOpenDate(dateObject);
    const nextOpenHours = this.getTodayOpenDates(nextOpenDate);
    const nextOpenDay = DAY_OF_WEEK[nextOpenDate.getDay()];
    const nextOpenDateString = nextOpenHours
      .map((hour) => `${hour.from} - ${hour.till}`)
      .join(' and ');
    return `Closed now. Open next: ${nextOpenDay} ${nextOpenDateString}.`;
  }

  loadStruct(inputData: LeuOpenHours): void {
    this.openHours.clear();
    this.announcements = [];
    this.closures = [];

    for (const hour of inputData.json ?? []) {
      if (hour.status !== 'open' && hour.status !== 'Offen') continue;
      const weekday = String(hour.dayOfWeek ?? '');
      const day = /^[0-6]$/.test(weekday) ? DAY_OF_WEEK[Number(weekday)] : weekday;
      const from = String(hour.from ?? '');
      const till = String(hour.till ?? hour.to ?? '');
      if (!day || !from || !till) continue;
      this.addOpenHour(day, from, till);
    }

    for (const vacation of inputData.vacation ?? []) {
      if (inputData._features?.[vacation.type ?? 'vacation'] === false) continue;
      this.addAnnouncement(
        vacation.from ?? '',
        vacation.till ?? '',
        vacation.title ?? '',
        vacation.text ?? '',
        inputData._features?.appointments === false ? { ...vacation, is_closed: false } : vacation,
      );
    }
  }
}
