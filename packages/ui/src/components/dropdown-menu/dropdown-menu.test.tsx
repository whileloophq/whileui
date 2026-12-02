import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, type RenderResult } from '../../test/render';
import { Button, ButtonText } from '../button';
import { Text } from '../text';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';

function modalProps(result: RenderResult) {
  const [modal] = result.root!.queryAll((instance) => instance.type === 'Modal');
  return modal!.props as { 'aria-label'?: string; 'aria-labelledby'?: string };
}

function Menu({ onSettings }: { onSettings: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <ButtonText>Menu</ButtonText>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onPress={onSettings}>
          <Text>Settings</Text>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

describe('DropdownMenu', () => {
  it('runs the item and closes, also when the item has its own onPress', async () => {
    const onSettings = jest.fn();
    await render(<Menu onSettings={onSettings} />);

    const trigger = screen.getByRole('button', { name: 'Menu' });
    expect(trigger).toBeCollapsed();
    await fireEvent.press(trigger);
    expect(trigger).toBeExpanded();

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Settings' }));
    expect(onSettings).toHaveBeenCalledTimes(1);
    // Every menu once spread the caller's props after its own onPress, so an item with a
    // handler — every real one — left the menu open.
    expect(screen.queryByRole('menuitem', { name: 'Settings' })).toBeNull();
    expect(trigger).toBeCollapsed();
  });

  it('is named by its trigger, or by its own label', async () => {
    const result = await render(<Menu onSettings={() => {}} />);
    const trigger = screen.getByRole('button', { name: 'Menu' });
    await fireEvent.press(trigger);
    // The web dialog points at the trigger, so it is announced as "Menu", not as a
    // nameless dialog.
    expect(trigger.props.nativeID).toEqual(expect.any(String));
    expect(modalProps(result)['aria-labelledby']).toBe(trigger.props.nativeID);

    const labelled = await render(
      <DropdownMenu>
        <DropdownMenuTrigger accessibilityLabel="More">
          <Text>…</Text>
        </DropdownMenuTrigger>
        <DropdownMenuContent label="Workspace actions">
          <DropdownMenuItem>
            <Text>Rename</Text>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'More' }));
    expect(modalProps(labelled)).toMatchObject({ 'aria-label': 'Workspace actions' });
  });
});

describe('a class on the menu sheet', () => {
  it("beats the theme's radius, padding and height on the panel, item and separator", async () => {
    await render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>
            <ButtonText>Menu</ButtonText>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent testID="panel" className="rounded-[3px]">
          <DropdownMenuItem className="p-[13px]">
            <Text>Settings</Text>
          </DropdownMenuItem>
          <DropdownMenuSeparator testID="separator" className="h-[3px]" />
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Menu' }));
    const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

    // The panel rounds only its top corners, so `rounded-*` has to clear those too.
    const panel = flat(screen.getByTestId('panel').props.style);
    expect(panel.borderTopLeftRadius).toBeUndefined();
    expect(panel.borderTopRightRadius).toBeUndefined();
    expect(panel.borderTopWidth).toBeGreaterThan(0);

    const item = flat(screen.getByRole('menuitem', { name: 'Settings' }).props.style);
    expect(item.paddingHorizontal).toBeUndefined();
    expect(item.paddingVertical).toBeUndefined();
    expect(item.borderRadius).toBeGreaterThan(0);

    expect(flat(screen.getByTestId('separator').props.style).height).toBeUndefined();
  });
});
