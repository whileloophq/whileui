import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { ContentSkeleton } from './content-skeleton';
import { PageSkeleton } from './page-skeleton';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('ContentSkeleton', () => {
  it.each(['list', 'card', 'generic'] as const)(
    "draws PageSkeleton's %s layout with small padding",
    async (variant) => {
      await render(<ContentSkeleton variant={variant} rows={2} />);
      // Serialised, so the provider's per-render callbacks do not count as a difference.
      const content = JSON.stringify(screen.toJSON());

      await render(
        <PageSkeleton variant={variant} count={variant === 'list' ? 2 : undefined} padding="sm" />
      );
      expect(content).toBe(JSON.stringify(screen.toJSON()));
    }
  );

  it("puts the caller's class and style on a wrapper that carries no token style", async () => {
    await render(
      <ContentSkeleton testID="skeleton" className="p-[13px]" style={{ opacity: 0.5 }} />
    );
    const style = flat(screen.getByTestId('skeleton').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.opacity).toBe(0.5);
  });
});
