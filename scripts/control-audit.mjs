/**
 * The control audit behind the catalog sweep and `snap --audit`: every visible control
 * needs a role, a name, no interactive ancestor, a 24px target (WCAG 2.5.8 AA), and a
 * radio group or tab list is one Tab stop. `focusWalk` tabs through the page and lists
 * stops with no visible focus indicator (WCAG 2.4.7 AA). Plain JavaScript so the Node
 * screenshot script and the Playwright specs share one implementation.
 */
export const INTERACTIVE = [
  'button',
  'a[href]',
  'input:not([type=hidden])',
  'textarea',
  '[tabindex="0"]',
  ...[
    'button',
    'checkbox',
    'switch',
    'radio',
    'tab',
    'combobox',
    'link',
    'menuitem',
    'option',
    'slider',
  ].map((role) => `[role="${role}"]`),
].join(',');

/**
 * Runs in the page. Lists what each visible control lacks, inside the last element
 * matching `scope` when one is given (an open overlay), in the whole document otherwise.
 */
/** @param {{ selector: string, scope?: string }} options */
export function audit({ selector, scope }) {
  const roots = scope ? Array.from(document.querySelectorAll(scope)) : [];
  const root = roots.at(-1) ?? document;
  const visible = (el) => {
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return false;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      if (parseFloat(style.opacity) === 0) return false;
      if (node.getAttribute('aria-hidden') === 'true') return false;
    }
    return true;
  };
  const nameOf = (el) => {
    const label = el.getAttribute('aria-label');
    if (label?.trim()) return label.trim();
    const by = el.getAttribute('aria-labelledby');
    if (by) {
      const text = by
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ')
        .trim();
      if (text) return text;
    }
    const text = el.innerText?.trim();
    if (text) return text;
    return (el.getAttribute('placeholder') ?? el.getAttribute('title') ?? '').trim();
  };
  // A composite's container takes Tab and hands focus to its active item (a roving tab
  // stop), so it is focusable without being a control of its own.
  const composite = (el) =>
    !!el &&
    ['radiogroup', 'tablist', 'group', 'toolbar', 'menu', 'menubar', 'listbox'].includes(
      el.getAttribute('role') ?? ''
    );
  const out = [];
  const controls = Array.from(root.querySelectorAll(selector))
    .filter(visible)
    .filter((el) => !composite(el));
  for (const el of controls) {
    const role = el.getAttribute('role') ?? el.tagName.toLowerCase();
    const name = nameOf(el);
    const where = `${role} "${name.slice(0, 40)}"`;
    if (el.getAttribute('tabindex') === '0' && !el.getAttribute('role') && el.tagName === 'DIV') {
      out.push(`${where}: focusable with no role, so Enter and Space do nothing`);
    }
    if (!name) out.push(`${role}: no accessible name`);
    let parent = el.parentElement?.closest(selector) ?? null;
    while (parent && composite(parent)) parent = parent.parentElement?.closest(selector) ?? null;
    if (parent && visible(parent)) {
      out.push(
        `${where}: inside another control (${parent.getAttribute('role') ?? parent.tagName.toLowerCase()})`
      );
    }
    const box = el.getBoundingClientRect();
    const isField = ['input', 'textarea'].includes(el.tagName.toLowerCase());
    if (!isField && (box.width < 24 || box.height < 24)) {
      out.push(`${where}: target ${Math.round(box.width)}×${Math.round(box.height)}px, under 24px`);
    }
  }
  // A radio group or tab list is one Tab stop; the arrow keys move inside it.
  for (const group of Array.from(root.querySelectorAll('[role="radiogroup"], [role="tablist"]'))) {
    if (!visible(group)) continue;
    const stops = [group, ...Array.from(group.querySelectorAll('*'))].filter(
      (el) => el.tabIndex >= 0
    ).length;
    if (stops !== 1) {
      out.push(
        `${group.getAttribute('role')} "${nameOf(group).slice(0, 40)}": ${stops} Tab stops, not 1`
      );
    }
  }
  return out;
}

/** Tabs through whatever has focus scope and lists stops with no visible indicator. */
/** @param {import('@playwright/test').Page} page */
export async function focusWalk(page) {
  const missing = [];
  const seen = new Set();
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(async () => {
      const el = /** @type {HTMLElement | null} */ (document.activeElement);
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      if (parseFloat(style.opacity) === 0) return null;
      const box = el.getBoundingClientRect();
      const key = `${el.tagName}:${Math.round(box.x)}:${Math.round(box.y + window.scrollY)}`;
      const labelledBy = (el.getAttribute('aria-labelledby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.innerText ?? '')
        .join(' ');
      const placeholder = el.getAttribute('placeholder');
      const name = (
        el.getAttribute('aria-label') ||
        labelledBy ||
        el.innerText ||
        placeholder ||
        el.tagName
      )
        .trim()
        .slice(0, 40);
      const ring = /0px 0px 0px [1-9]\d*px/.test(style.boxShadow);
      const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      if (!['INPUT', 'TEXTAREA'].includes(el.tagName))
        return { key, name, indicated: ring || outline };
      // A text field shows focus on its own border, a wrapper's (`focusField`), the box a
      // `LabeledField` draws around it, or a cell beside it, as a code input does, not a
      // ring: it passes when any of those looks different at rest.
      const ancestors = [];
      for (let node = el; node && ancestors.length < 6; node = node.parentElement) {
        ancestors.push(node);
      }
      const near = el.parentElement?.parentElement ?? el;
      const boxes = [...new Set([...ancestors, ...Array.from(near.querySelectorAll('*'))])].slice(
        0,
        200
      );
      // After a render and any transition on those boxes; never a spinner's endless one.
      const settled = async () => {
        await new Promise((resolve) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(resolve))
        );
        const finite = boxes
          .flatMap((node) => node.getAnimations())
          .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
        await Promise.all(finite.map((animation) => animation.finished.catch(() => {})));
      };
      // What shows: an outline counts only while it is drawn.
      const look = () =>
        boxes
          .map((node) => {
            const s = getComputedStyle(node);
            const outline =
              s.outlineStyle === 'none'
                ? 'none'
                : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`;
            return [
              s.borderTopColor,
              s.borderTopWidth,
              s.boxShadow,
              outline,
              s.backgroundColor,
            ].join(' ');
          })
          .join(' | ');
      await settled();
      const focused = look();
      el.blur();
      await settled();
      const rest = look();
      el.focus();
      await settled();
      return { key, name, indicated: focused !== rest };
    });
    if (!stop) continue;
    if (seen.has(stop.key)) break;
    seen.add(stop.key);
    if (!stop.indicated) missing.push(`"${stop.name}": no focus indicator`);
  }
  return missing;
}

/**
 * Runs in the page. Lists text partly cut by an ancestor that clips. Not counted: text that
 * ends in an ellipsis, text wholly outside, a vertical scroller's top and bottom, and a
 * horizontal scroller's side that its `data-edge-fade` lists (`left`, `right`).
 */
/** @param {{ scope?: string }} [options] */
export function clippedText({ scope } = {}) {
  const roots = scope ? Array.from(document.querySelectorAll(scope)) : [];
  const root = roots.at(-1) ?? document.body;
  const SLACK = 1;
  const shown = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      if (Number(style.opacity) === 0) return false;
      if (node.getAttribute('aria-hidden') === 'true' && node !== el) return false;
    }
    return true;
  };
  const truncatesItself = (el) => {
    for (let node = el; node && node !== root; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.textOverflow === 'ellipsis' || style.webkitLineClamp !== 'none') return true;
      if (node.tagName !== 'SPAN' && node.getAttribute('dir') === null) break;
    }
    return false;
  };
  const describe = (el) => {
    const id = el.getAttribute('data-testid');
    const label = el.getAttribute('aria-label');
    return id
      ? `[data-testid=${id}]`
      : label
        ? `[aria-label="${label}"]`
        : el.tagName.toLowerCase();
  };
  const found = new Set();
  // 4 is NodeFilter.SHOW_TEXT; this file is linted as Node code, which has no NodeFilter.
  const walker = document.createTreeWalker(root, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.replace(/\s+/g, ' ').trim();
    // Icon fonts draw private-use glyphs; they are pictures, not words.
    if (!text || /^[\uE000-\uF8FF\s]+$/.test(text)) continue;
    const el = node.parentElement;
    if (!el || !shown(el) || truncatesItself(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    if (rects.length === 0) continue;
    for (let box = el; box && box !== document.documentElement; box = box.parentElement) {
      const style = getComputedStyle(box);
      const clipsX = style.overflowX !== 'visible';
      const clipsY = style.overflowY !== 'visible';
      if (!clipsX && !clipsY) continue;
      const outer = box.getBoundingClientRect();
      const left = outer.left + box.clientLeft;
      const top = outer.top + box.clientTop;
      const right = left + box.clientWidth;
      const bottom = top + box.clientHeight;
      const scrolls = (overflow) => overflow === 'auto' || overflow === 'scroll';
      const fades = scrolls(style.overflowX)
        ? (box.getAttribute('data-edge-fade') ?? '').split(' ')
        : [];
      const cutsLeft = clipsX && !fades.includes('left');
      const cutsRight = clipsX && !fades.includes('right');
      // The window's own top and bottom are a page scrolling too, whatever `body` declares.
      const page = box === document.body;
      const cutsY = clipsY && !scrolls(style.overflowY) && !page;
      const sides = [];
      let shownHere = false;
      let faded = false;
      for (const r of rects) {
        const visible = r.right > left && r.left < right && r.bottom > top && r.top < bottom;
        if (!visible) continue;
        shownHere = true;
        if (clipsX && r.left < left - SLACK) {
          if (cutsLeft) sides.push(`left by ${Math.round(left - r.left)}px`);
          else faded = true;
        }
        if (clipsX && r.right > right + SLACK) {
          if (cutsRight) sides.push(`right by ${Math.round(r.right - right)}px`);
          else faded = true;
        }
        if (cutsY && r.top < top - SLACK) sides.push(`top by ${Math.round(top - r.top)}px`);
        if (cutsY && r.bottom > bottom + SLACK)
          sides.push(`bottom by ${Math.round(r.bottom - bottom)}px`);
      }
      // Wholly outside a box that clips, the text is not drawn at all, such as a carousel's
      // next slide: what an ancestor further out would show of it is never on screen.
      if (!shownHere) break;
      // A fade accounts for the cut, and for the same cut by a frame further out.
      if (sides.length === 0 && faded) break;
      if (sides.length === 0) continue;
      found.add(`"${text.slice(0, 48)}" cut at the ${sides[0]} by ${describe(box)}`);
      break;
    }
  }
  return [...found];
}
