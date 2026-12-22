export type AnnouncementType = 'vacation' | 'info' | 'popup';
export type AnnouncementVariant = string;
export type AnnouncementMockMode = 'close' | 'no-msg' | 'single-msg' | 'multi-msg';

export interface LeuOpenHour {
  dayOfWeek?: string | number;
  from?: string | number;
  till?: string | number;
  /** Legacy name; new openhours.yml files use till. */
  to?: string | number;
  status?: string | null;
}

export interface LeuVacation {
  from?: string;
  till?: string;
  title?: string;
  text?: string;
  short_text?: string;
  type?: AnnouncementType;
  popup?: boolean;
  popup_from?: string;
  closed_from?: string;
  closed_till?: string;
  is_closed?: boolean;
  variant?: AnnouncementVariant;
}

export class LeuOpenHours {
  public _editor?: string;
  /** Optionale Freigaben für den Page-Builder-Editor und explizite Typfilter. */
  public _features?: Partial<Record<AnnouncementType | 'appointments', boolean>> & {
    variants?: Array<{ value: string; label: string; description: string }>;
  };
  public table?: Array<{ day: string; time: string }>;
  public _status_values?: string[];
  public json?: LeuOpenHour[];
  public vacation?: LeuVacation[];
}

declare global {
  interface Window {
    openhours?: LeuOpenHours;
  }
}
