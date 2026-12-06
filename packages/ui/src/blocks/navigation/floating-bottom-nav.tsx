import { View, type ViewProps } from 'react-native';
import { Pressable, type PressableProps } from '../../components/pressable';
import { Text } from '../../components/text';
import { cn } from '../../lib/cn';
import { useReportBottomChrome } from '../../lib/bottom-chrome';
import { navLandmark, useNavSelection } from './nav-selection';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import { renderNavIcon, type NavIcon } from './nav-icon';
import { getFrostedSurface, type FrostedSurfaceProps } from '../../parts/frosted-surface';
import { controlHitSlop, shadowStyle, surfaceRadius, typographyStyle } from '../../lib/recipes';

// class-overrides: none -- token styles sit only on the internal tab pills and the tablist track, which take no caller class

export interface FloatingBottomNavItem {
  key: string;
  label: string;
  /** A function receives the tab's colour; see `NavIcon`. */
  icon: NavIcon;
  /** Finds the tab in UI tests, such as a Maestro flow's `id`. */
  testID?: string;
}

/**
 * `frosted` makes the bar glass: the page shows through it, blurred, as it floats over
 * photographs and long lists. It blurs where a BlurView is registered and on the web, and
 * tints elsewhere.
 */
export interface FloatingBottomNavProps extends ViewProps, FrostedSurfaceProps {
  /** Names the navigation group for assistive technology and agent actions. */
  'aria-label'?: string;
  items: FloatingBottomNavItem[];
  /** Key of the selected item. */
  value: string;
  /** Called with the key of the item the user chose. */
  onValueChange: (key: string) => void;
}

interface FloatingBottomNavItemProps extends Omit<PressableProps, 'children'> {
  item: FloatingBottomNavItem;
  isActive: boolean;
}

function FloatingNavItem({
  item,
  isActive,
  className,
  style: styleProp,
  ...props
}: FloatingBottomNavItemProps) {
  const { label, icon } = item;
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const color = isActive ? colors.primaryForeground : colors.mutedForeground;
  const pillStyle = {
    // At least as tall as a small control, so the slop that reaches the touch minimum can be
    // worked out from the preset; an icon in its padding is taller already.
    minHeight: visual.controlHeightSm,
    borderRadius: visual.badgeRadius,
    paddingHorizontal: visual.controlPaddingXDefault,
    paddingVertical: visual.controlPaddingYSm,
  };

  return (
    <Pressable
      className={cn(
        'flex-row items-center gap-2 active:scale-95',
        isActive && 'bg-primary',
        className
      )}
      style={(state) => [pillStyle, typeof styleProp === 'function' ? styleProp(state) : styleProp]}
      hitSlop={controlHitSlop(visual, 'sm')}
      testID={item.testID}
      {...props}
      // Inactive tabs show only an icon, so the label must still name them.
      aria-label={label}
    >
      <View aria-hidden>{renderNavIcon(icon, { active: isActive, color })}</View>
      {isActive && (
        <Text
          className="font-semibold text-primary-foreground"
          style={typographyStyle(visual, 'label')}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function FloatingBottomNav({
  items,
  value,
  onValueChange,
  className,
  frosted = false,
  blurIntensity,
  blurTintToken,
  onLayout,
  // The tablist's name; the view around it takes it only as a landmark (`navLandmark`).
  'aria-label': ariaLabel,
  accessibilityLabel,
  ...props
}: FloatingBottomNavProps) {
  const visual = useVisualTokens();
  // Toasts sit above it, its own space under the pill included.
  const { ref: chromeRef, onLayout: onChromeLayout } = useReportBottomChrome(onLayout);
  const colors = useThemeColors();
  const glass = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'surfaceTranslucent',
    defaultBlurPreset: 'medium',
  });

  const selection = useNavSelection({
    items,
    value,
    onValueChange,
    label: ariaLabel ?? accessibilityLabel,
  });
  return (
    <View
      {...navLandmark(ariaLabel ?? accessibilityLabel)}
      className={cn('items-center pb-8', className)}
      {...props}
      ref={chromeRef}
      onLayout={onChromeLayout}
    >
      <View
        {...selection.getGroupProps()}
        className={cn(
          'flex-row items-center gap-1 p-1.5',
          glass.frosted ? 'overflow-hidden bg-transparent' : 'bg-card'
        )}
        style={[
          { borderRadius: surfaceRadius(visual, 'xl') },
          shadowStyle(visual, colors, 'md'),
          glass.surfaceStyle,
        ]}
      >
        {glass.overlay}
        {items.map((item) => (
          <FloatingNavItem
            key={item.key}
            {...selection.getItemProps(item.key)}
            item={item}
            isActive={value === item.key}
          />
        ))}
      </View>
    </View>
  );
}
