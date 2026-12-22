import { NteDialogComponent } from '@nextrap/nte-dialog-component';
import { html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

import { markdownToHtml } from './functions.js';
import type { AnnouncementType, AnnouncementVariant } from './types.js';

export interface VacationDialogInput {
  title: string;
  text: string;
  classes?: string;
  type?: AnnouncementType;
  variant?: AnnouncementVariant;
}

const variants = {
  danger: { icon: '!', color: '#b02a37', label: 'Kritisch' },
  warning: { icon: '⚠', color: '#946200', label: 'Warnung' },
  info: { icon: 'ℹ', color: '#087990', label: 'Information' },
  success: { icon: '✓', color: '#146c43', label: 'Erfolg' },
};

export class LeuffenVacationDialog extends NteDialogComponent<
  VacationDialogInput,
  void
> {
  protected override dialogOptions = {
    dismiss: {
      closeButton: true,
      escape: false,
      backdrop: 'shake' as const,
    },
  };

  protected override renderTitle() {
    const variant = this.input.variant ?? 'info';
    const marker = Object.prototype.hasOwnProperty.call(variants, variant)
      ? variants[variant as keyof typeof variants] : variants.info;
    return html`<span
      class="leuffen-announcement-title announcement-variant-${variant}"
      type=${this.input.type ?? 'vacation'}
      variant=${variant}
      style=${`color: var(--nt-${variant}, ${marker.color})`}
    ><span class="leuffen-announcement-icon" role="img" aria-label=${marker.label}>${marker.icon}</span>
      ${unsafeHTML(markdownToHtml(this.input.title))}
    </span>`;
  }

  protected override renderDialog() {
    const body = this.input.text.replace(/\n/g, '<br>');
    return html`<div class="p-3 leuffen-announcement-body">${unsafeHTML(markdownToHtml(body))}</div>`;
  }

  protected override renderFooter() {
    return html`<button
      type="button"
      class="btn btn-secondary"
      @click=${() => this.abort()}
    >
      Schließen
    </button>`;
  }
}

if (!customElements.get('leuffen-vacation-dialog')) {
  customElements.define('leuffen-vacation-dialog', LeuffenVacationDialog);
}
