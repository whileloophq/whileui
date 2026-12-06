import { Text } from '../../components/text';
import { render, screen } from '../../test/render';
import { AppShell } from './app-shell';

describe('AppShell', () => {
  it('paints the custom shell around the inset content', async () => {
    await render(
      <AppShell testID="shell" className="bg-card" header={<Text>Header</Text>}>
        <Text>Content</Text>
      </AppShell>
    );

    const shell = screen.getByTestId('shell');
    expect(shell).toHaveProp('className', 'flex-1 bg-card');
    const inset = screen.getByText('Header').parent;
    expect(inset).toHaveProp('edges', {
      top: 'additive',
      right: 'additive',
      bottom: 'additive',
      left: 'additive',
    });
    expect(inset?.parent).toBe(shell);
  });

  it('can render the shell without an inset wrapper', async () => {
    await render(
      <AppShell testID="shell" safeArea={false} header={<Text>Header</Text>}>
        <Text>Content</Text>
      </AppShell>
    );

    const shell = screen.getByTestId('shell');
    expect(screen.getByText('Header').parent).toBe(shell);
  });
});
