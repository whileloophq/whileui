import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import {
  type ScrollViewProps,
  type StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewInstance,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, type PressableProps } from '../../components/pressable';
import { Text } from '../../components/text';
import { CrossGlyph } from '../../parts/cross-glyph';
import { cn } from '../../lib/cn';
import { KeyboardAwareScrollView } from './keyboard-aware-scroll-view';
import { composeEventHandlers, type AsChildElement } from '../../lib/compose-event-handlers';
import { useThemeColors } from '../../lib/theme-colors';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { OverlayBackdrop } from '../../parts/overlay-backdrop';
import {
  OverlayHost,
  useOverlayDescription,
  useOverlayTitleId,
  type OverlayFocusProps,
} from '../../parts/overlay-host';
import { useOverlayPresence } from '../../lib/overlay-presence';
import {
  SheetDragArea,
  SheetDragProvider,
  SheetDragRoot,
  SheetDragScrollView,
  SheetGrabber,
  useSheetDrag,
  useSheetDragContext,
} from '../../parts/sheet-drag';
import { useVisualTokens } from '../../lib/visual-tokens';
import { surfacePadding, surfaceRadius, typographyStyle } from '../../lib/recipes';
import { withoutClassOverrides } from '../../lib/class-overrides';
import {
  getFrostedSurface,
  getFrostedBackdrop,
  type FrostedSurfaceProps,
} from '../../parts/frosted-surface';
import {
  KeyboardRevealContext,
  revealAboveKeyboard,
  type KeyboardReveal,
} from '../../lib/keyboard-reveal';
import {
  KeyboardAvoiderContext,
  liftedPanelFrame,
  useKeyboardAvoider,
  useKeyboardAvoidingSurface,
} from '../../lib/keyboard-lift';

interface SheetContextValue {
  onClose: () => void;
  /**
   * The panel has a height of its own to fill (`full`, `half`). With a number it has only a
   * ceiling, so the content sets the height: a scroll view told to fill would come out at
   * nothing.
   */
  fill: boolean;
}

const SheetContext = createContext<SheetContextValue>({ onClose: () => {}, fill: true });

/** Content as tall as it is, shrinking to scroll once it meets the sheet's ceiling. */
const CONTENT_SIZED = { flexGrow: 0, flexShrink: 1, flexBasis: 'auto' } as const;

export interface SheetProps extends FrostedSurfaceProps, OverlayFocusProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  /** The tallest the sheet grows: half the screen, the full screen, or a height in px. */
  maxHeight?: 'half' | 'full' | number;
  /** The widest the sheet grows, in px, on the web. Defaults to 360. */
  maxWidth?: number;
  /**
   * The sheet's accessible name when it has no `SheetHeader` title, such as a sheet led by
   * a picture. A `SheetHeader` title names the sheet itself and wins over this.
   */
  label?: string;
}

export interface SheetHeaderProps extends ViewProps {
  title?: string;
  description?: string;
}

export interface SheetContentProps extends ScrollViewProps {
  scrollEnabled?: boolean;
}

export interface SheetFooterProps extends ViewProps {}

export interface SheetCloseProps extends PressableProps {
  children: React.ReactNode;
  asChild?: boolean;
  className?: string;
}

export function Sheet({
  open,
  onOpenChange,
  children,
  maxHeight = 'full',
  maxWidth: maxWidthProp,
  label,
  frosted = false,
  blurIntensity,
  blurTintToken,
  returnFocus,
}: SheetProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const interaction = useInteractionTokens();
  const onClose = useCallback(() => onOpenChange(false), [onOpenChange]);
  const fill = typeof maxHeight !== 'number';
  const contextValue = useMemo(() => ({ onClose, fill }), [onClose, fill]);
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'surfaceTranslucent',
    defaultBlurPreset: 'medium',
  });
  const frostedBackdrop = getFrostedBackdrop(visual, colors, {
    frosted,
    blurIntensity:
      typeof blurIntensity === 'number' && Number.isFinite(blurIntensity)
        ? blurIntensity * visual.frostedBackdropBlurScale
        : undefined,
    tintColor: colors.overlay,
  });
  const { height: screenHeight, width: windowWidth } = useWindowDimensions();
  // The host Modal does not animate: the backdrop fades in place while the panel slides,
  // so the dim layer never rises with the sheet.
  const { mounted, progress } = useOverlayPresence({
    visible: open,
    openDuration: interaction.motionSlow,
    closeDuration: interaction.motionNormal,
  });
  const drag = useSheetDrag({ open, onDismiss: onClose });
  // Only the shared values go into the animated styles: a worklet copies what it
  // captures to the UI thread, and the gestures in `drag` cannot be copied.
  const { offset: dragOffset, height: dragHeight } = drag;
  // The dim lifts as the panel is pulled down, so a drag reads as the start of closing.
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * (1 - Math.min(1, dragOffset.value / Math.max(1, dragHeight.value))),
  }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [screenHeight, 0]) + dragOffset.value },
    ],
  }));

  // The panel rises above the keyboard, footer and all, and the scroll views inside it
  // leave the keyboard to it. Once it has arrived, the focused field is revealed in
  // whichever of them holds it.
  const { lift, avoider } = useKeyboardAvoidingSurface(mounted);

  const maxWidth = maxWidthProp ?? visual.sheetMaxWidth;

  const widthStyle =
    typeof maxWidth === 'number' && windowWidth >= visual.sheetTabletBreakpoint
      ? { maxWidth, alignSelf: 'center' as const, width: maxWidth }
      : {};

  const maxHeightStyle =
    maxHeight === 'full'
      ? { flex: 1 }
      : maxHeight === 'half'
        ? {
            maxHeight: screenHeight * visual.sheetHalfMaxHeightRatio,
            minHeight: Math.min(
              screenHeight * visual.sheetHalfMaxHeightRatio,
              visual.sheetHalfMinHeight
            ),
          }
        : { maxHeight };

  // A full-height sheet reaches the top of the screen, and the host Modal is
  // status-bar-translucent, so its header lands underneath the clock and battery. A
  // shorter sheet starts below the status bar and needs no inset of its own.
  const isFullHeight = maxHeight === 'full';
  const bottomPadding = Math.max(insets.bottom, 16);
  const ceiling =
    maxHeight === 'full'
      ? null
      : maxHeight === 'half'
        ? screenHeight * visual.sheetHalfMaxHeightRatio
        : maxHeight;
  const floor =
    maxHeight === 'half'
      ? Math.min(screenHeight * visual.sheetHalfMaxHeightRatio, visual.sheetHalfMinHeight)
      : 0;
  const topLimit = screenHeight - insets.top;
  const keyboardStyle = useAnimatedStyle(() =>
    liftedPanelFrame({ lift: lift.value, bottomPadding, ceiling, floor, topLimit })
  );

  const sheetStyle: StyleProp<ViewStyle> = [
    maxHeightStyle,
    {
      paddingTop: isFullHeight ? insets.top : 0,
      paddingBottom: bottomPadding,
      // Rounded top corners only read as "a sheet over something" when there is
      // something behind them. At full height they just fight the device's own corners.
      borderTopLeftRadius: isFullHeight ? 0 : surfaceRadius(visual, 'xl'),
      borderTopRightRadius: isFullHeight ? 0 : surfaceRadius(visual, 'xl'),
      borderWidth: visual.borderWidthHairline,
    },
    widthStyle,
    frostedSurface.surfaceStyle,
  ];

  return (
    <OverlayHost
      open={mounted}
      closing={!open}
      label={label}
      animationType="none"
      onRequestClose={open ? onClose : undefined}
      returnFocus={returnFocus}
    >
      <SheetDragRoot>
        <View className="flex-1 justify-end">
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: frosted ? 'transparent' : colors.overlay },
              backdropStyle,
            ]}
          >
            {frostedBackdrop}
          </Animated.View>
          {/* In the layout, above the panel: it is what holds the panel at the bottom. A
              full-height panel takes the whole column, so this takes none of it; as two
              `flex-1` siblings they split the screen and a "full" sheet opened at half. */}
          <OverlayBackdrop
            onDismiss={onClose}
            className={isFullHeight ? 'relative' : 'relative flex-1'}
          />
          <SheetDragArea drag={drag}>
            <Animated.View
              className={cn(
                'border-border overflow-hidden relative',
                frosted ? 'bg-transparent' : 'bg-background'
              )}
              style={[sheetStyle, keyboardStyle, panelStyle]}
              onLayout={drag.onPanelLayout}
            >
              {frostedSurface.overlay}
              {/* A full-height sheet has no top edge to pull, but drags all the same. */}
              {drag.enabled && !isFullHeight ? <SheetGrabber /> : null}
              <SheetDragProvider value={drag}>
                <KeyboardAvoiderContext.Provider value={avoider}>
                  <SheetContext.Provider value={contextValue}>{children}</SheetContext.Provider>
                </KeyboardAvoiderContext.Provider>
              </SheetDragProvider>
            </Animated.View>
          </SheetDragArea>
        </View>
      </SheetDragRoot>
    </OverlayHost>
  );
}

export function SheetHeader({
  title,
  description,
  className,
  children,
  style,
  ...props
}: SheetHeaderProps) {
  const titleId = useOverlayTitleId(title);
  useOverlayDescription(description);
  const { onClose } = useContext(SheetContext);
  const visual = useVisualTokens();

  return (
    <View
      className={cn('flex-row items-center justify-between gap-3 border-border', className)}
      style={[
        withoutClassOverrides(
          {
            borderBottomWidth: visual.borderWidthHairline,
            paddingHorizontal: surfacePadding(visual, 'sm'),
            paddingVertical: visual.controlPaddingYDefault,
          },
          className
        ),
        style,
      ]}
      {...props}
    >
      <View className="flex-1 min-w-0 gap-0.5 self-stretch justify-center">
        {title && (
          <Text
            nativeID={titleId}
            className="font-semibold text-foreground text-left"
            style={typographyStyle(visual, 'body')}
          >
            {title}
          </Text>
        )}
        {description && (
          <Text
            className="text-muted-foreground text-left"
            style={typographyStyle(visual, 'label')}
          >
            {description}
          </Text>
        )}
      </View>
      {children ?? (
        <Pressable
          onPress={onClose}
          // 44 px everywhere, since hitSlop does nothing on the web; the negative margin
          // keeps the header as compact as the old glyph button left it.
          hitSlop={2}
          className="-my-2 -mr-2 h-11 w-11 items-center justify-center rounded-full active:bg-state-pressed"
          accessibilityLabel="Close"
        >
          <CrossGlyph size={14} />
        </Pressable>
      )}
    </View>
  );
}

/** Reveals `node` in the list `list` holds, read when the reveal runs. */
function revealInList(list: { current: unknown } | undefined, node: ViewInstance) {
  revealAboveKeyboard(list?.current, node);
}

export function SheetContent({
  scrollEnabled = true,
  className,
  children,
  style,
  contentContainerStyle,
  keyboardShouldPersistTaps = 'handled',
  automaticallyAdjustKeyboardInsets,
  nestedScrollEnabled = true,
  ...props
}: SheetContentProps) {
  const visual = useVisualTokens();
  const drag = useSheetDragContext();
  const { fill } = useContext(SheetContext);
  const contentPadding = surfacePadding(visual, 'sm');

  // Read when the reveal runs, never during render: the list's ref is filled after mount.
  // One function for the sheet's life, so each field's keyboard listener subscribes once.
  const listRef = drag?.scroll.node;
  const revealDragList = useCallback<KeyboardReveal>(
    (node) => revealInList(listRef, node),
    [listRef]
  );
  const avoider = useKeyboardAvoider();
  const dragList = scrollEnabled && !!drag?.enabled;
  const register = dragList ? avoider?.register : undefined;
  useEffect(() => register?.(revealDragList), [register, revealDragList]);

  if (scrollEnabled && drag?.enabled) {
    // A scroll view made to hand a pull at the top of the list to the sheet. The sheet
    // lifts itself above the keyboard and then reveals the focused field in it.
    return (
      <KeyboardRevealContext.Provider value={revealDragList}>
        <SheetDragScrollView
          drag={drag}
          className={cn(fill && 'flex-1', 'bg-transparent', className)}
          style={[fill ? undefined : CONTENT_SIZED, style]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets ?? !avoider}
          nestedScrollEnabled={nestedScrollEnabled}
          contentContainerStyle={[{ padding: contentPadding }, contentContainerStyle]}
          {...props}
        >
          {children}
        </SheetDragScrollView>
      </KeyboardRevealContext.Provider>
    );
  }

  if (scrollEnabled) {
    return (
      <KeyboardAwareScrollView
        className={cn('bg-transparent', className)}
        style={[fill ? undefined : CONTENT_SIZED, style]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets}
        nestedScrollEnabled={nestedScrollEnabled}
        contentContainerStyle={[{ padding: contentPadding }, contentContainerStyle]}
        {...props}
      >
        {children}
      </KeyboardAwareScrollView>
    );
  }
  return (
    <View
      className={cn(fill ? 'flex-1' : 'shrink', className)}
      style={[
        withoutClassOverrides({ padding: contentPadding }, className),
        contentContainerStyle,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

export function SheetFooter({ className, style, ...props }: SheetFooterProps) {
  const visual = useVisualTokens();

  return (
    <View
      className={cn('flex-row gap-2 justify-end border-border', className)}
      style={[
        withoutClassOverrides(
          {
            borderTopWidth: visual.borderWidthHairline,
            paddingHorizontal: surfacePadding(visual, 'sm'),
            paddingVertical: visual.controlPaddingYDefault,
          },
          className
        ),
        style,
      ]}
      {...props}
    />
  );
}

export function SheetClose({ children, asChild, className, onPress, ...props }: SheetCloseProps) {
  const { onClose } = useContext(SheetContext);

  if (asChild && React.isValidElement(children)) {
    const child = children as AsChildElement;
    return React.cloneElement(child, {
      ...props,
      className: cn(child.props.className, className),
      onPress: composeEventHandlers(composeEventHandlers(child.props.onPress, onPress), () =>
        onClose()
      ),
    });
  }

  return (
    <Pressable
      {...props}
      className={cn(className)}
      onPress={composeEventHandlers(onPress, () => onClose())}
    >
      {children}
    </Pressable>
  );
}
