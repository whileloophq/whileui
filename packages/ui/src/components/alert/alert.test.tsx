import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { render, screen } from '../../test/render';
import { Alert, AlertDescription, AlertTitle } from './alert';

describe('Alert', () => {
  it('is an alert region without the caller adding a role', async () => {
    await render(
      <Alert variant="destructive" testID="alert">
        <AlertDescription>Could not save.</AlertDescription>
      </Alert>
    );

    // A role query needs an accessibility element, and the container must stay
    // non-accessible so buttons inside it remain reachable on iOS; read the props.
    const alert = screen.getByTestId('alert');
    expect(alert.props.accessibilityRole).toBe('alert');
    expect(alert.props.accessibilityLiveRegion).toBe('polite');
  });

  it('lets the caller choose a different role', async () => {
    await render(
      <Alert accessibilityRole="none" testID="note">
        <AlertDescription>Tip</AlertDescription>
      </Alert>
    );

    expect(screen.getByTestId('note').props.accessibilityRole).toBe('none');
  });

  it('provides a semantic border colour without forcing a border or filled status card', async () => {
    await render(
      <Alert variant="warning" testID="warning">
        <AlertTitle>Payment needs attention</AlertTitle>
        <AlertDescription>Update the card before the next renewal.</AlertDescription>
      </Alert>
    );

    const alert = screen.getByTestId('warning');
    expect(alert.props.className).toContain('bg-transparent');
    expect(alert.props.className).toContain('border-warning-soft-border');
    expect(alert.props.className).not.toContain('border-b');
    expect(alert.props.className).not.toContain('bg-warning-soft');
  });

  it('uses boxed spacing and radius only for a full outline', async () => {
    await render(
      <>
        <Alert testID="box" className="border bg-info-soft" />
        <Alert testID="divider" className="border-b" />
        <Alert testID="square" className="border rounded-none px-0" />
        <Alert testID="inline-box" style={{ borderWidth: 1 }} />
      </>
    );
    const style = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);

    expect(style('box').padding).toBeGreaterThan(0);
    expect(style('box').borderRadius).toBeGreaterThan(0);
    expect(style('divider').padding).toBeUndefined();
    expect(style('divider').borderRadius).toBeUndefined();
    expect(style('square').padding).toBeUndefined();
    expect(style('square').borderRadius).toBeUndefined();
    expect(style('inline-box').borderRadius).toBeGreaterThan(0);
  });

  describe('on iOS, which has no live regions', () => {
    const original = Platform.OS;
    let announce: jest.SpyInstance;
    beforeEach(() => {
      Platform.OS = 'ios';
      announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    });
    afterEach(() => {
      Platform.OS = original;
      announce.mockRestore();
    });

    it('speaks an announced alert once, title then description', async () => {
      const view = await render(
        <Alert variant="destructive" announce>
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>Check your connection.</AlertDescription>
        </Alert>
      );
      await view.rerender(
        <Alert variant="destructive" announce>
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>Check your connection.</AlertDescription>
        </Alert>
      );

      expect(announce).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith('Could not save. Check your connection.');
    });

    it('stays quiet by default, so alerts in a screen are not read on every visit', async () => {
      await render(
        <Alert>
          <AlertDescription>Your plan renews tomorrow.</AlertDescription>
        </Alert>
      );

      expect(announce).not.toHaveBeenCalled();
    });

    it('draws an icon beside the text, and speaks only the text', async () => {
      await render(
        <Alert announce icon={<View testID="icon" />} testID="alert">
          <AlertTitle>Could not save</AlertTitle>
        </Alert>
      );

      expect(screen.getByTestId('alert').props.className).toContain('flex-row');
      expect(screen.getByTestId('icon')).toBeTruthy();
      expect(announce).toHaveBeenCalledWith('Could not save');
    });
  });
});
