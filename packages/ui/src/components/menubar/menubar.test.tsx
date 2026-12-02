import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { Menubar, MenubarMenu, MenubarTrigger } from './menubar';

describe('MenubarTrigger', () => {
  it('renders a plain string label, which crashed on native before', async () => {
    await render(
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>File</MenubarTrigger>
        </MenubarMenu>
      </Menubar>
    );
    expect(screen.getByRole('button', { name: 'File' })).toBeTruthy();
  });
});

describe('a class on Menubar and MenubarTrigger', () => {
  it("beats the theme's radius and height", async () => {
    await render(
      <Menubar testID="bar" className="rounded-[3px]">
        <MenubarMenu>
          <MenubarTrigger className="h-[60px]">File</MenubarTrigger>
        </MenubarMenu>
      </Menubar>
    );
    const bar = StyleSheet.flatten(screen.getByTestId('bar').props.style);
    expect(bar.borderRadius).toBeUndefined();
    expect(bar.borderWidth).toBeGreaterThan(0);
    const trigger = StyleSheet.flatten(screen.getByRole('button', { name: 'File' }).props.style);
    expect(trigger.minHeight).toBeUndefined();
    expect(trigger.height).toBeUndefined();
    expect(trigger.paddingHorizontal).toBeGreaterThan(0);
  });
});
