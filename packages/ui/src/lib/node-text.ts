import React from 'react';

/**
 * The visible text of a React node: its strings and numbers in order, through elements'
 * children. Booleans, null, empty parts and elements marked `aria-hidden` add nothing, as
 * a screen reader skips them.
 *
 * Children that hold a string or a number are one run of text, as React Native draws
 * them, so they join with nothing: JSX splits `Delete {n} photos?` into three parts, and a
 * space between them would read "Delete  3  photos?". Children that are all elements are
 * separate parts, such as a title and a description, and join with `separator`.
 */
export function textOfNode(node: React.ReactNode, separator = ' '): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    const inline = node.some((child) => typeof child === 'string' || typeof child === 'number');
    return node
      .map((child: React.ReactNode) => textOfNode(child, separator))
      .filter(Boolean)
      .join(inline ? '' : separator);
  }
  if (React.isValidElement<{ children?: React.ReactNode; 'aria-hidden'?: boolean }>(node)) {
    if (node.props['aria-hidden'] === true) return '';
    return textOfNode(node.props.children, separator);
  }
  return '';
}

function readPlainText(node: React.ReactNode): { found: boolean; text: string } | null {
  if (node == null || typeof node === 'boolean') return { found: false, text: '' };
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') {
    return { found: true, text: String(node) };
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === React.Fragment) {
    return readPlainText(node.props.children);
  }
  if (!Array.isArray(node)) return null;
  let found = false;
  let text = '';
  for (const child of node) {
    const part = readPlainText(child);
    if (!part) return null;
    if (part.found) found = true;
    text += part.text;
  }
  return { found, text };
}

/** Read a JSX text label without flattening custom elements. */
export function plainTextChildren(node: React.ReactNode): string | undefined {
  const result = readPlainText(node);
  return result?.found ? result.text : undefined;
}
