/**
 * The control audit lives in `scripts/control-audit.mjs` so `snap --audit` runs the same
 * checks an agent's app is later held to.
 */
export { INTERACTIVE, audit, focusWalk } from '../scripts/control-audit.mjs';
