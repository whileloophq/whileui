/**
 * One focus treatment for every interactive component, on the web only: the native
 * platforms draw their own focus for hardware keyboards and TV remotes, so the classes are
 * scoped with Uniwind's `web:` and compile to nothing elsewhere.
 *
 * `focus-visible`, not `focus`, which also fires on a mouse press. WCAG 2.4.7 requires an
 * indicator, so `outline-none` is safe only where this ring takes over. The offset keeps
 * the ring off the control's own border, and `ring-offset-background` fills the gap with
 * the surface colour.
 */
export const focusRing =
  'web:outline-none web:focus-visible:ring-2 web:focus-visible:ring-ring web:focus-visible:ring-offset-2 web:focus-visible:ring-offset-background';

/**
 * For controls drawn flush against an edge or inside a dense row, where an offset ring
 * would be clipped by the parent or collide with a neighbour.
 */
export const focusRingInset =
  'web:outline-none web:focus-visible:ring-2 web:focus-visible:ring-ring';

/**
 * For text fields. Browsers treat every focus on a text field as keyboard focus, so a
 * `:focus-visible` ring fires on a tap too, and an offset ring around a rounded field reads
 * as a second border. The field's own border takes the ring colour instead; a field whose
 * border lives on a wrapper (`Input`, `NumericInput`) applies it there from focus state.
 */
export const focusField = 'web:outline-none web:focus-visible:border-ring';

/** The wrapper half of `focusField`: the border colour while the inner field has focus. */
export const focusFieldWrapper = 'border-ring';

/**
 * For a box that is the border of a field drawn inside it, `LabeledField`'s: the border
 * colour while anything inside has focus, on web.
 */
export const focusFieldWithin = 'web:focus-within:border-ring';

/** For a field drawn without a border, `Input`'s `plain`: a ring while it has focus, on web. */
export const focusPlainField = 'web:ring-2 web:ring-ring';
