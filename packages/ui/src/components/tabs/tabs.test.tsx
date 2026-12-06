import { StyleSheet } from 'react-native';
import { agentQuery } from '../../core/agent-registry';
import { fireEvent, render, screen } from '../../test/render';
import { Text } from '../text';
import { Tabs, TabsContent, TabsList, TabsTrigger, TabsTriggerText } from './tabs';
import { TAB_GROUP_ROLE } from '../../behavior/single-selection';

describe('Tabs', () => {
  it('selects a tab, shows its panel and reports the change once', async () => {
    const onValueChange = jest.fn();
    await render(
      <Tabs defaultValue="preview" onValueChange={onValueChange}>
        <TabsList>
          <TabsTrigger value="preview">
            <Text>Preview</Text>
          </TabsTrigger>
          <TabsTrigger value="code">
            <Text>Code</Text>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="preview">
          <Text>Rendered card</Text>
        </TabsContent>
        <TabsContent value="code">
          <Text>Source</Text>
        </TabsContent>
      </Tabs>
    );

    expect(screen.getByRole('tab', { name: 'Preview' })).toBeSelected();
    expect(screen.getByText('Rendered card')).toBeOnTheScreen();
    expect(screen.queryByText('Source')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Code' }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('code');
    expect(screen.getByRole('tab', { name: 'Code' })).toBeSelected();
    expect(screen.getByText('Source')).toBeOnTheScreen();
  });

  it('names the tablist, not the view around it, with the name the root is given', async () => {
    await render(
      <Tabs defaultValue="preview" aria-label="Preview or code" testID="root">
        <TabsList>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
      </Tabs>
    );

    expect(screen.getByLabelText('Preview or code').props.accessibilityRole).toBe(TAB_GROUP_ROLE);
    expect(screen.getByTestId('root').props['aria-label']).toBeUndefined();
  });

  // `style` goes after the token style, so a caller can change a trigger's geometry.
  it("lets a caller style override a trigger's token geometry and fill", async () => {
    await render(
      <Tabs defaultValue="preview">
        <TabsList>
          <TabsTrigger value="preview" style={{ borderRadius: 0, backgroundColor: '#123456' }}>
            <Text>Preview</Text>
          </TabsTrigger>
          <TabsTrigger value="code">
            <Text>Code</Text>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    );
    const style = StyleSheet.flatten(screen.getByRole('tab', { name: 'Preview' }).props.style);
    expect(style).toMatchObject({ borderRadius: 0, backgroundColor: '#123456' });
    const untouched = StyleSheet.flatten(screen.getByRole('tab', { name: 'Code' }).props.style);
    expect(untouched.minHeight).toBeGreaterThan(0);
  });
});

describe('Tabs trigger text', () => {
  it('draws an interpolated JSX label as text that knows whether its tab is active', async () => {
    const count = 2;
    await render(
      <Tabs defaultValue="preview" aria-label="Source tabs">
        <TabsList>
          <TabsTrigger value="preview">
            <>Preview ({count})</>
          </TabsTrigger>
          <TabsTrigger value="code">
            <TabsTriggerText>Code</TabsTriggerText>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    );

    expect(screen.getByRole('tab', { name: 'Preview (2)' })).toBeSelected();
    expect(agentQuery('Source tabs')[0]?.state?.items).toMatchObject([
      { id: 'preview', label: 'Preview (2)' },
      { id: 'code', label: 'Code' },
    ]);
    const active = String(screen.getByText('Preview (2)').props.className);
    const inactive = String(screen.getByText('Code').props.className);
    expect(active).toContain('text-foreground');
    expect(active).not.toContain('text-muted-foreground');
    expect(inactive).toContain('text-muted-foreground');
    // The weight stays put between states, so the label does not change width.
    expect(active).toContain('font-medium');
    expect(inactive).toContain('font-medium');

    await fireEvent.press(screen.getByRole('tab', { name: 'Code' }));
    expect(String(screen.getByText('Code').props.className)).not.toContain('text-muted-foreground');
    expect(String(screen.getByText('Preview (2)').props.className)).toContain(
      'text-muted-foreground'
    );
  });
});

/** An unnamed group is not an accessibility element, so walk up to it from a member. */
function groupAround(member: ReturnType<typeof screen.getByRole>, role: string) {
  let node = member.parent;
  while (node && (node.props.role ?? node.props.accessibilityRole) !== role) node = node.parent;
  return node!;
}

// A caller's class beats the value the component sets inline from its tokens. Uniwind
// applies inline style after className, so the inline value is left out where a class sets
// the same property; kept, it would beat `rounded-full` with no error.
describe('Tabs classes', () => {
  it("lets a trigger's classes replace its token radius and fill", async () => {
    await render(
      <Tabs defaultValue="preview">
        <TabsList className="bg-cream">
          <TabsTrigger value="preview" className="rounded-none bg-forest">
            <Text>Preview</Text>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    );
    const style = StyleSheet.flatten(screen.getByRole('tab', { name: 'Preview' }).props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.backgroundColor).toBeUndefined();
    expect(style.minHeight).toBeGreaterThan(0);
    expect(
      StyleSheet.flatten(
        groupAround(screen.getByRole('tab', { name: 'Preview' }), TAB_GROUP_ROLE).props.style
      ).backgroundColor
    ).toBeUndefined();
  });
});
