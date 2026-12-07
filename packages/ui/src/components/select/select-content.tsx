import * as React from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SelectPrimitive from '@rn-primitives/select';
import { FullWindowOverlay as RNFullWindowOverlay } from 'react-native-screens';
import { Text } from '../text';
import { SearchField } from '../search-field';
import { AgentLayer } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { getFrostedSurface } from '../../parts/frosted-surface';
import { OverlayBackdrop } from '../../parts/overlay-backdrop';
import { OverlayHost, useNestedOverlay, useOverlayPortalTarget } from '../../parts/overlay-host';
import { useOverlayInsets } from '../../lib/overlay-insets';
import {
  SheetDragArea,
  SheetDragRoot,
  SheetDragScrollView,
  SheetGrabber,
  useSheetDrag,
} from '../../parts/sheet-drag';
import { useOverlayPresence } from '../../lib/overlay-presence';
import { liftedPanelFrame, useKeyboardLift } from '../../lib/keyboard-lift';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import { shadowStyle, surfaceRadius, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { SelectItem } from './select-item';
import {
  SEARCH_THRESHOLD,
  SelectLabel,
  SelectPresentationContext,
  SelectSeparator,
  type SelectContentProps,
} from './select-shared';

// The native options. `select-content.web.tsx` is the browser one; the parity test holds
// the two to one signature. A phone gets a sheet from the bottom edge, since a list
// anchored to the trigger crowds a small screen; a tablet gets a popover.

// iOS needs FullWindowOverlay to render above everything
const FullWindowOverlay = Platform.OS === 'ios' ? RNFullWindowOverlay : React.Fragment;

export const SelectContent: ForwardRefComponent<SelectPrimitive.ContentRef, SelectContentProps> =
  React.forwardRef((props, ref) => {
    const { width } = useWindowDimensions();
    const visual = useVisualTokens();
    if (width < visual.sheetTabletBreakpoint) {
      return <SelectSheet {...props} />;
    }
    return <SelectPopover ref={ref} {...props} />;
  });
SelectContent.displayName = 'SelectContent';

/** How many options a list holds, inside groups and fragments too. */
function countOptions(children: React.ReactNode): number {
  let count = 0;
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return;
    if (child.type === SelectItem) count += 1;
    else count += countOptions(child.props.children);
  });
  return count;
}

/**
 * The options whose label contains the query. Groups keep only their matching options and
 * drop out when none match; labels and separators drop out while a query is set, since
 * they describe a list that is no longer on screen.
 */
function filterOptions(children: React.ReactNode, query: string): React.ReactNode {
  const needle = query.trim().toLocaleLowerCase();
  return React.Children.map(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode; label?: string }>(child)) {
      return null;
    }
    if (child.type === SelectItem) {
      return String(child.props.label ?? '')
        .toLocaleLowerCase()
        .includes(needle)
        ? child
        : null;
    }
    if (child.type === SelectLabel || child.type === SelectSeparator) return null;
    const inner = filterOptions(child.props.children, query);
    return countOptions(inner) > 0 ? React.cloneElement(child, undefined, inner) : null;
  });
}

function SelectSheet({
  className,
  children,
  style: styleProp,
  frosted = false,
  blurIntensity,
  blurTintToken,
  searchable,
  searchPlaceholder = 'Search',
  emptyText = 'No results',
  label,
}: SelectContentProps) {
  const { open, onOpenChange } = SelectPrimitive.useRootContext();
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const interaction = useInteractionTokens();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'popover',
    defaultBlurPreset: 'medium',
  });
  const close = () => onOpenChange(false);
  // The host Modal does not animate: the backdrop fades in place while the sheet rises,
  // and both run backwards on close, as Sheet does.
  const { mounted, progress } = useOverlayPresence({
    visible: open,
    openDuration: interaction.motionSlow,
    closeDuration: interaction.motionNormal,
  });
  const drag = useSheetDrag({ open, onDismiss: close });
  // Only the shared values go into the animated styles: a worklet copies what it
  // captures to the UI thread, and the gestures in `drag` cannot be copied.
  const { offset: dragOffset, height: dragHeight } = drag;
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * (1 - Math.min(1, dragOffset.value / Math.max(1, dragHeight.value))),
  }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(progress.value, [0, 1], [screenHeight * 0.6, 0]) + dragOffset.value,
      },
    ],
  }));

  // The sheet rises above the keyboard while its search field has focus, and stops below
  // the status bar, so the field stays on screen and the list gives up height instead.
  const lift = useKeyboardLift({ enabled: mounted });
  const bottomPadding = Math.max(insets.bottom, 16);
  const ceiling = screenHeight * 0.72;
  const topLimit = screenHeight - insets.top;
  const keyboardStyle = useAnimatedStyle(() =>
    liftedPanelFrame({ lift: lift.value, bottomPadding, ceiling, floor: 0, topLimit })
  );

  const [query, setQuery] = React.useState('');
  // Each opening starts from the whole list: clear the query in the render that closes.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setQuery('');
  }
  const sheetRadius = surfaceRadius(visual, 'xl');
  const sheetTokens = withoutClassOverrides<ViewStyle>(
    {
      // The grabber, where there is one, takes the place of most of the top padding.
      paddingTop: drag.enabled ? 4 : visual.surfacePaddingSm,
      borderTopLeftRadius: sheetRadius,
      borderTopRightRadius: sheetRadius,
      borderWidth: visual.borderWidthHairline,
    },
    className
  );
  const showSearch = searchable ?? countOptions(children) > SEARCH_THRESHOLD;
  const options = query ? filterOptions(children, query) : children;
  const empty = query !== '' && countOptions(options) === 0;

  return (
    <OverlayHost
      open={mounted}
      closing={!open}
      label={label}
      animationType="none"
      onRequestClose={open ? close : undefined}
    >
      <SheetDragRoot>
        <View className="flex-1 justify-end">
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, backdropStyle]}
          />
          {/* In the layout, above the sheet: it is what holds the sheet at the bottom. */}
          <OverlayBackdrop onDismiss={close} className="relative flex-1" />
          <SheetDragArea drag={drag}>
            <Animated.View
              testID="select-sheet"
              className={cn(
                'border-border overflow-hidden relative',
                frosted ? 'bg-transparent' : 'bg-popover',
                className
              )}
              style={[
                {
                  maxHeight: ceiling,
                  paddingBottom: bottomPadding,
                  ...sheetTokens,
                },
                shadowStyle(visual, colors, 'lg'),
                frostedSurface.surfaceStyle,
                styleProp,
                keyboardStyle,
                panelStyle,
              ]}
              onLayout={drag.onPanelLayout}
            >
              {frostedSurface.overlay}
              {drag.enabled ? <SheetGrabber /> : null}
              {showSearch ? (
                <View style={{ paddingHorizontal: visual.surfacePaddingSm, paddingBottom: 8 }}>
                  <SearchField
                    value={query}
                    onChangeText={setQuery}
                    placeholder={searchPlaceholder}
                    returnKeyType="search"
                  />
                </View>
              ) : null}
              <SelectPresentationContext.Provider value="sheet">
                <SheetDragScrollView
                  drag={drag}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingHorizontal: 8 }}
                >
                  {options}
                  {empty ? (
                    <Text
                      className="py-6 text-center text-muted-foreground"
                      style={typographyStyle(visual, 'body')}
                    >
                      {emptyText}
                    </Text>
                  ) : null}
                </SheetDragScrollView>
              </SelectPresentationContext.Provider>
            </Animated.View>
          </SheetDragArea>
        </View>
      </SheetDragRoot>
    </OverlayHost>
  );
}

const SelectPopover: ForwardRefComponent<SelectPrimitive.ContentRef, SelectContentProps> =
  React.forwardRef(
    (
      {
        className,
        children,
        portalHost,
        insets,
        style: styleProp,
        frosted = false,
        blurIntensity,
        blurTintToken,
        // Sheet-only props: the popover has no room for a search field on a tablet.
        searchable: _searchable,
        searchPlaceholder: _searchPlaceholder,
        emptyText: _emptyText,
        label,
        ...props
      },
      ref
    ) => {
      const visual = useVisualTokens();
      const colors = useThemeColors();
      const frostedSurface = getFrostedSurface(visual, colors, {
        frosted,
        blurIntensity,
        blurTintToken,
        defaultTintToken: 'popover',
        defaultBlurPreset: 'subtle',
      });
      const { open, onOpenChange } = SelectPrimitive.useRootContext();
      const portalTarget = useOverlayPortalTarget(portalHost);
      useNestedOverlay(open, () => onOpenChange(false));
      // Keeps the listbox off the screen edge and clear of the notch and home indicator
      // without every caller reading the safe area itself.
      const defaultInsets = useOverlayInsets(visual);
      const resolvedInsets = { ...defaultInsets, ...insets };
      // The options scroll within the insets, so a list longer than the screen stays clear
      // of the status bar.
      const { height: windowHeight } = useWindowDimensions();
      const maxHeight = windowHeight - resolvedInsets.top - resolvedInsets.bottom;

      return (
        <SelectPrimitive.Portal {...portalTarget}>
          <FullWindowOverlay>
            <SelectPrimitive.Overlay style={StyleSheet.absoluteFill}>
              <AgentLayer open={open} label={label} onDismiss={() => onOpenChange(false)}>
                <SelectPrimitive.Content
                  ref={ref}
                  insets={resolvedInsets}
                  style={
                    StyleSheet.flatten([
                      withoutClassOverrides(
                        {
                          borderRadius: surfaceRadius(visual, 'lg'),
                          borderWidth: visual.borderWidthHairline,
                        },
                        className
                      ),
                      shadowStyle(visual, colors, 'md'),
                      frostedSurface.surfaceStyle,
                      styleProp,
                    ]) as NonNullable<SelectContentProps['style']>
                  }
                  className={cn(
                    'border-border relative z-50 overflow-hidden p-1',
                    frosted ? 'bg-transparent' : 'bg-popover',
                    className
                  )}
                  {...props}
                >
                  {frostedSurface.overlay}
                  <SelectPrimitive.Viewport className="p-1">
                    <ScrollView
                      style={{ maxHeight }}
                      bounces={false}
                      keyboardShouldPersistTaps="handled"
                    >
                      {children}
                    </ScrollView>
                  </SelectPrimitive.Viewport>
                </SelectPrimitive.Content>
              </AgentLayer>
            </SelectPrimitive.Overlay>
          </FullWindowOverlay>
        </SelectPrimitive.Portal>
      );
    }
  );
SelectPopover.displayName = 'SelectPopover';
