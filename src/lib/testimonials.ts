/**
 * Real customer quotes for the landing page. Leave empty until there are real ones:
 * the section renders only when this list has entries, so nothing invented is ever shown.
 * Add a quote only with the person's permission (name or first name plus an initial is enough).
 */
export interface Testimonial {
  quote: string;
  name: string;
  detail?: string;
}

export const TESTIMONIALS: Testimonial[] = [];
