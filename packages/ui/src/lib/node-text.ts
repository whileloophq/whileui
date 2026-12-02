import React from 'react';

/**
 * The visible text of a React node: its strings and numbers in order, through elements'
 * children, joined by `separator`. Booleans, null and empty parts add nothing.
 */
export function textOfNode(node: React.ReactNode, separator = ' '): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    return node
      .map((child: React.ReactNode) => textOfNode(child, separator))
      .filter(Boolean)
      .join(separator);
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return textOfNode(node.props.children, separator);
  }
  return '';
}
