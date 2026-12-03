import React, { useState } from 'react';
import { Platform, View, type ViewInstance, type ViewProps } from 'react-native';
import { Image, type ImageProps } from 'expo-image';
import { Skeleton } from '../../components/skeleton';
import { cn } from '../../lib/cn';
import { tv, type VariantProps } from '../../lib/tv';
import { useVisualTokens, type VisualTokens } from '../../lib/visual-tokens';
import { withoutClassOverrides } from '../../lib/class-overrides';
import type { ForwardRefComponent } from '../../lib/ref-types';

/**
 * The image's own style never changes. On iOS expo-image starts a load again when its
 * style changes, so fading it in by its own opacity looped: loaded, shown, reloading,
 * hidden, hundreds of times a second, and it never stayed visible. The skeleton covers it
 * instead. It is sized here rather than by a class because Uniwind styles React Native's
 * own components only, and a class on expo-image's Image is dropped.
 */
const IMAGE_FILL = { width: '100%', height: '100%' } as const;

const smartImageVariants = tv({
  base: 'overflow-hidden',
  variants: {
    radius: {
      none: '',
      sm: '',
      md: '',
      lg: '',
      xl: '',
      full: 'rounded-full',
    },
    objectFit: {
      cover: 'object-cover',
      contain: 'object-contain',
      fill: 'object-fill',
      'scale-down': 'object-scale-down',
    },
  },
  defaultVariants: {
    radius: 'md',
    objectFit: 'cover',
  },
});

type SmartImageRadius = NonNullable<VariantProps<typeof smartImageVariants>['radius']>;
type SmartImagePhase = 'loading' | 'loaded' | 'fallback' | 'error';

const FULL_RADIUS = 9999;

/** What picture a source names, so a new object for the same picture is not a new source. */
function sourceKey(source: ImageProps['source']): string {
  if (source == null) return '';
  if (typeof source === 'string' || typeof source === 'number') return String(source);
  if (Array.isArray(source)) return source.map((entry) => sourceKey(entry)).join('|');
  return 'uri' in source ? (source.uri ?? '') : '';
}

function resolveRadius(visual: VisualTokens, radius: SmartImageRadius): number {
  if (radius === 'none') return 0;
  if (radius === 'sm') return visual.radiusSm;
  if (radius === 'lg') return visual.radiusLg;
  if (radius === 'xl') return visual.radiusXl;
  if (radius === 'full') return FULL_RADIUS;
  return visual.radiusMd;
}

export interface SmartImageProps
  extends Omit<ViewProps, 'className'>, VariantProps<typeof smartImageVariants> {
  className?: string;
  source: ImageProps['source'];
  alt: string;
  skeleton?: boolean;
  skeletonClassName?: string;
  transition?: number;
  onLoad?: () => void;
  onError?: () => void;
  fallbackSource?: ImageProps['source'];
  /**
   * Which part of the picture a crop keeps, as CSS `object-position` takes it: `'right'`,
   * `'top'`, `'70% 40%'` or `{ right: 0, top: '20%' }`. Centre by default.
   */
  objectPosition?: ImageProps['contentPosition'];
  /**
   * `'high'` for the picture a screen opens on: it is fetched first and, on the web, at
   * once rather than when it nears the viewport, so the first screen does not wait on it.
   * `'low'` for pictures that can wait. Normal by default, and lazy on the web.
   */
  priority?: 'low' | 'normal' | 'high';
}

const SmartImage: ForwardRefComponent<ViewInstance, SmartImageProps> = React.forwardRef(
  (
    {
      className,
      source,
      alt,
      skeleton = true,
      skeletonClassName,
      transition = 200,
      radius,
      objectFit,
      objectPosition,
      priority,
      onLoad,
      onError,
      fallbackSource,
      style,
      ...props
    },
    ref
  ) => {
    const [phase, setPhase] = useState<SmartImagePhase>('loading');
    // A new source starts over, even after an earlier one fell back: the fallback is for
    // the picture that failed, not every later one.
    const key = sourceKey(source);
    const [shownKey, setShownKey] = useState(key);
    if (shownKey !== key) {
      setShownKey(key);
      setPhase('loading');
    }
    const visual = useVisualTokens();
    const borderRadius = resolveRadius(visual, radius ?? 'md');

    const handleLoad = () => {
      setPhase((current) => (current === 'fallback' ? 'fallback' : 'loaded'));
      onLoad?.();
    };

    const handleError = () => {
      setPhase((current) =>
        current === 'fallback' ? 'fallback' : fallbackSource ? 'fallback' : 'error'
      );
      onError?.();
    };

    const imageSource = phase === 'fallback' ? fallbackSource : source;

    return (
      <View
        ref={ref}
        className={cn(smartImageVariants({ radius, objectFit }), className)}
        style={[withoutClassOverrides({ borderRadius }, className), style]}
        {...props}
      >
        <Image
          source={imageSource}
          // expo-image's web renderer reads only `accessibilityLabel` (its `alt` alias is
          // dropped there). On iOS and Android an image is skipped unless `accessible`; on
          // the web a role would wrap the <img> in a second, unnamed image.
          {...(Platform.OS === 'web'
            ? null
            : { accessible: Boolean(alt), accessibilityRole: 'image' as const })}
          accessibilityLabel={alt}
          transition={transition}
          onLoadStart={() => setPhase((current) => (current === 'fallback' ? current : 'loading'))}
          onLoad={handleLoad}
          onError={handleError}
          contentFit={objectFit ?? 'cover'}
          contentPosition={objectPosition}
          priority={priority}
          loading={priority === 'high' ? 'eager' : undefined}
          style={IMAGE_FILL}
        />
        {skeleton && phase === 'loading' && (
          // Over the image until it loads. Corner radius comes from the clipping container.
          <Skeleton className={cn('absolute inset-0', skeletonClassName)} />
        )}
      </View>
    );
  }
);

SmartImage.displayName = 'SmartImage';

export { SmartImage, smartImageVariants };
