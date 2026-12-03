import { useState } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { AgentHidden } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { useRating, type UseRatingProps } from '../../behavior/rating';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Pressable } from '../pressable';
import { Text } from '../text';

// class-overrides: none -- a star's size comes from `size` and the preset; `className` places the row

export interface RatingProps extends UseRatingProps {
  /** `sm` for a rating beside text, `default` for one a person gives. @default 'default' */
  size?: 'sm' | 'default';
  className?: string;
}

const STAR = '★';

/**
 * Stars: a person gives a rating, or reads an average. Giving, it is one adjustable control:
 * a tap on a star, a swipe up or down for a screen reader, the arrow keys on the web, `set`
 * for agents. Read-only, it shows a fractional rating such as 4.5 and is named by it.
 */
export function Rating({ size = 'default', className, ...behavior }: RatingProps) {
  const rating = useRating(behavior);
  const visual = useVisualTokens();
  const colors = useThemeColors();
  // A star you tap is a full touch target; one beside text matches the text.
  const glyph = size === 'sm' ? 16 : Math.round(visual.controlHeightDefault * 0.55);
  const cell = size === 'sm' ? glyph : Math.max(44, visual.touchTargetMinSize);
  const [focused, setFocused] = useState(false);
  const max = behavior.max ?? 5;

  return (
    <View
      {...(rating.getGroupProps() as ViewProps)}
      {...(Platform.OS === 'web' && !behavior.readOnly
        ? { onFocus: () => setFocused(true), onBlur: () => setFocused(false) }
        : null)}
      className={cn('flex-row self-start rounded-md', className)}
      style={
        focused
          ? { outlineColor: colors.ring, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2 }
          : null
      }
    >
      {/* The row is the control; the stars only take taps, so agents see one rating. */}
      <AgentHidden>
        {Array.from({ length: max }, (_, index) => {
          const star = index + 1;
          const fill = rating.fillOf(star);
          return (
            <Pressable
              key={star}
              {...rating.getStarProps(star)}
              className="items-center justify-center"
              style={{ width: cell, height: cell }}
            >
              <View style={{ width: glyph, height: glyph * 1.25 }}>
                <Text
                  className="text-muted-foreground/40"
                  style={{ fontSize: glyph, lineHeight: glyph * 1.25 }}
                >
                  {STAR}
                </Text>
                {fill > 0 ? (
                  <View
                    className="absolute bottom-0 left-0 top-0 overflow-hidden"
                    style={{ width: glyph * fill }}
                  >
                    <Text
                      className="text-warning"
                      style={{ fontSize: glyph, lineHeight: glyph * 1.25 }}
                    >
                      {STAR}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </AgentHidden>
    </View>
  );
}
