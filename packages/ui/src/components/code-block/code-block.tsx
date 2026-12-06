import React from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { ScrollFade } from '../scroll-fade';
import { Surface } from '../surface';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { focusRingInset } from '../../lib/focus-ring';
import { useVisualTokens } from '../../lib/visual-tokens';

// class-overrides: none -- the caller's class goes to Surface, which yields its own token values to it; the token padding sits on the internal scroll content

export interface CodeBlockProps extends Omit<ViewProps, 'children'> {
  code: string;
  language?: string;
  actions?: React.ReactNode;
}

function CodeBlock({ code, language, actions, className, ...props }: CodeBlockProps) {
  const label = language ? `${language} code` : 'Code';
  const visual = useVisualTokens();

  return (
    <Surface
      level="base"
      padding="none"
      radius="lg"
      shadow="none"
      className={cn('overflow-hidden bg-muted', className)}
      {...props}
    >
      {language || actions ? (
        <View className="flex-row items-center justify-between border-b border-border px-3 py-2">
          {/* The code keeps its own words for screen readers; the header says what it is. */}
          <Text variant="caption" accessibilityLabel={label}>
            {language ?? 'Code'}
          </Text>
          {actions}
        </View>
      ) : null}
      <ScrollFade
        className={focusRingInset}
        contentContainerStyle={{ padding: visual.surfacePaddingSm }}
        tabIndex={Platform.OS === 'web' ? 0 : undefined}
      >
        <Text variant="code" className="bg-transparent px-0 py-0 text-foreground" selectable>
          {code}
        </Text>
      </ScrollFade>
    </Surface>
  );
}

CodeBlock.displayName = 'CodeBlock';

export { CodeBlock };
