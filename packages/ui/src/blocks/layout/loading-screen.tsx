import { LoadingState, type LoadingStateProps } from './loading-state';
import { cn } from '../../lib/cn';

export interface LoadingScreenProps extends Omit<LoadingStateProps, 'label'> {
  /** Read by assistive technology as the spinner's name; shown under it when given. */
  message?: string;
}

/** `LoadingState` filling the screen on the background colour, for a screen with no data yet. */
export function LoadingScreen({ message, className, ...props }: LoadingScreenProps) {
  return (
    <LoadingState label={message} className={cn('flex-1 bg-background', className)} {...props} />
  );
}
