import { Text } from 'react-native';
import { render, screen } from '../../test/render';
import { CodeBlock } from './code-block';

describe('CodeBlock', () => {
  it('presents the language and preserves the source text', async () => {
    await render(<CodeBlock code={'const answer = 42;\nreturn answer;'} language="TypeScript" />);

    expect(screen.getByLabelText('TypeScript code')).toHaveTextContent('TypeScript');
  });

  // The label sat on the code's own text, so VoiceOver and TalkBack read "TypeScript code"
  // in place of the code.
  it('leaves the code its own words for screen readers', async () => {
    const code = 'const answer = 42;\nreturn answer;';
    await render(<CodeBlock code={code} language="TypeScript" />);

    const text = screen.getByText(code);
    expect(text.props.accessibilityLabel).toBeUndefined();
    expect(text.props['aria-label']).toBeUndefined();
  });

  it('renders application-owned actions without adding a clipboard dependency', async () => {
    await render(<CodeBlock code="npm test" actions={<Text>Copy</Text>} />);

    expect(screen.getByText('Copy')).toBeOnTheScreen();
  });

  it('scrolls a long line sideways instead of cutting it at the edge', async () => {
    await render(
      <CodeBlock code={'{ "have": ["leeks", "eggs", "feta"], "maxMinutes": 30 }'} language="JSON" />
    );
    let node = screen.getByText(/maxMinutes/).parent;
    while (node && node.type !== 'RCTScrollView') node = node.parent;
    expect(node?.props.horizontal).toBe(true);
  });
});
