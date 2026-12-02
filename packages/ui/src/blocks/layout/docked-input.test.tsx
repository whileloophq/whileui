import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { DockedInput } from './docked-input';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('DockedInput', () => {
  it("lets a class set the dock's padding over the theme's, and keeps the inset", async () => {
    await render(<DockedInput testID="dock" className="px-[13px]" />);
    const style = flat(screen.getByTestId('dock').props.style);
    expect(style.paddingHorizontal).toBeUndefined();
    expect(style.paddingTop).toBeDefined();
    // The home indicator's inset: no padding class can stand in for it.
    expect(style.paddingBottom).toBe(34);
  });

  it('lets a class set the bottom padding when there is no inset to keep', async () => {
    await render(<DockedInput testID="dock" safeArea={false} className="py-[13px]" />);
    const style = flat(screen.getByTestId('dock').props.style);
    expect(style.paddingBottom).toBeUndefined();
    expect(style.paddingHorizontal).toBeDefined();
  });
});
