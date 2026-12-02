import type React from 'react';

// The app registers its own masked view (the Expo SDK ships
// @react-native-masked-view/masked-view), and its props are its own.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- props are contravariant, so only `any` accepts every component a caller could hand us
type MaskViewComponent = React.ComponentType<any>;
// The masked-view package types its class as a mix of constructors that TypeScript does not
// read as a component, though it renders as one; any class is taken as given.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a constructor's arguments are the class's own
type RegisteredMaskView = MaskViewComponent | (abstract new (...args: any[]) => unknown);

let registeredMaskView: MaskViewComponent | null = null;

/**
 * Registers the app's masked view, such as `@react-native-masked-view/masked-view`, so a
 * `ScrollFade` fades the row itself on iOS and Android, over any background: a picture,
 * glass, a texture. Without one the row scrolls unfaded. The web needs none.
 */
export function registerEdgeFadeMask(maskView: RegisteredMaskView | null | undefined): void {
  registeredMaskView = (maskView as MaskViewComponent | null | undefined) ?? null;
}

export function edgeFadeMask(): MaskViewComponent | null {
  return registeredMaskView;
}
