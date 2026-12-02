import { type ViewProps } from 'react-native';
import { PageSkeleton } from './page-skeleton';

export interface ContentSkeletonProps extends ViewProps {
  /**
   * Layout preset, drawn by `PageSkeleton` with small padding. `list` = a title bar and
   * avatar + lines rows, `card` = a card of text lines, `generic` = a heading and lines.
   */
  variant?: 'list' | 'card' | 'generic';
  /** Number of list rows (list variant only). Default 4. */
  rows?: number;
  className?: string;
}

/** A placeholder for a section of a page, where `PageSkeleton` stands in for a whole one. */
export function ContentSkeleton({ variant = 'list', rows = 4, ...props }: ContentSkeletonProps) {
  return (
    <PageSkeleton
      variant={variant}
      count={variant === 'list' ? rows : undefined}
      padding="sm"
      {...props}
    />
  );
}
