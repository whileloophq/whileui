import React, { useMemo } from 'react';
import { View, type StyleProp, type TextStyle, type ViewProps } from 'react-native';
import MarkdownIt from 'markdown-it';
import { CodeBlock } from '../code-block';
import { Text, type TextProps } from '../text';
import { cn } from '../../lib/cn';
import { linkInk } from '../../lib/link-ink';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';

// class-overrides: none -- token styles sit only on internal blockquotes; the caller's class goes to the root, which has no token style

type MarkdownToken = ReturnType<MarkdownIt['parse']>[number];

interface TokenNode {
  token: MarkdownToken;
  children: TokenNode[];
}

export interface MarkdownProps extends Omit<ViewProps, 'children'> {
  children: string;
  onLinkPress?: (url: string) => void;
  codeActions?: (code: string, language: string | undefined) => React.ReactNode;
  textStyle?: StyleProp<TextStyle>;
  selectable?: boolean;
}

type TextVariant = NonNullable<TextProps['variant']>;

/** The inline marks around a span of text. */
interface Marks {
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  link?: boolean;
}

const NO_MARKS: Marks = {};
const ITALIC: TextStyle = { fontStyle: 'italic' };

const parser = new MarkdownIt({ html: false, linkify: true, typographer: true });

function toTree(tokens: MarkdownToken[]): TokenNode[] {
  const root: TokenNode[] = [];
  const stack: TokenNode[][] = [root];

  for (const token of tokens) {
    if (token.nesting === -1) {
      stack.pop();
      continue;
    }
    const node = { token, children: [] };
    stack[stack.length - 1]?.push(node);
    if (token.nesting === 1) stack.push(node.children);
  }

  return root;
}

function getAttribute(token: MarkdownToken, name: string): string | undefined {
  return token.attrGet(name) ?? undefined;
}

function Markdown({
  children,
  onLinkPress,
  codeActions,
  textStyle,
  selectable = true,
  className,
  ...props
}: MarkdownProps) {
  const visual = useVisualTokens();
  const link = linkInk(useThemeColors());
  const nodes = useMemo(() => toTree(parser.parse(children, {})), [children]);

  // React Native's nested Text inherits, but WhileUI's Text sets its own colour and weight,
  // so a span of it inside a heading would fall back to the body's. Each marked span is drawn
  // whole instead: the block's variant and `textStyle`, with every mark around it.
  const renderInline = (
    node: TokenNode,
    key: string,
    variant: TextVariant,
    marks: Marks
  ): React.ReactNode => {
    const { token } = node;
    if (token.type === 'text') return token.content;
    if (token.type === 'softbreak' || token.type === 'hardbreak') return '\n';
    if (token.type === 'code_inline') {
      return (
        <Text key={key} variant="code" selectable={selectable}>
          {token.content}
        </Text>
      );
    }
    if (token.type === 'image') return token.content;

    const next: Marks =
      token.type === 'strong_open'
        ? { ...marks, bold: true }
        : token.type === 'em_open'
          ? { ...marks, italic: true }
          : token.type === 's_open'
            ? { ...marks, strike: true }
            : token.type === 'link_open'
              ? { ...marks, link: true }
              : marks;
    const content = node.children.map((child, index) =>
      renderInline(child, `${key}-${index}`, variant, next)
    );
    if (next === marks) return content;

    const href = token.type === 'link_open' ? getAttribute(token, 'href') : undefined;
    const pressable = token.type === 'link_open' && Boolean(onLinkPress);
    const decoration = [next.link && 'underline', next.strike && 'line-through']
      .filter(Boolean)
      .join(' ') as TextStyle['textDecorationLine'];
    return (
      <Text
        key={key}
        variant={variant}
        className={cn(next.bold && 'font-bold', next.link && cn(link.className, 'underline'))}
        // A span is not a heading of its own; a link is a link.
        accessibilityRole={pressable ? 'link' : variant === 'heading' ? 'none' : undefined}
        onPress={href && onLinkPress ? () => onLinkPress(href) : undefined}
        style={[
          textStyle,
          next.italic ? ITALIC : null,
          decoration ? { textDecorationLine: decoration } : null,
          next.link ? { color: link.color } : null,
        ]}
      >
        {content}
      </Text>
    );
  };

  const renderNode = (
    node: TokenNode,
    key: string,
    listIndex?: number,
    variant: TextVariant = 'body'
  ): React.ReactNode => {
    const { token } = node;
    if (token.type === 'inline') {
      return toTree(token.children ?? []).map((child, index) =>
        renderInline(child, `${key}-${index}`, variant, NO_MARKS)
      );
    }
    if (token.type === 'paragraph_open') {
      return (
        <Text key={key} variant="body" style={textStyle} selectable={selectable}>
          {node.children.map((child, index) => renderNode(child, `${key}-${index}`))}
        </Text>
      );
    }
    if (token.type === 'heading_open') {
      const level = Number(token.tag.slice(1));
      const heading = level === 1 ? 'heading' : level === 2 ? 'title' : 'subtitle';
      return (
        <Text
          key={key}
          variant={heading}
          accessibilityRole="header"
          style={textStyle}
          selectable={selectable}
        >
          {node.children.map((child, index) =>
            renderNode(child, `${key}-${index}`, undefined, heading)
          )}
        </Text>
      );
    }
    if (token.type === 'fence' || token.type === 'code_block') {
      const language = token.info.trim().split(/\s+/)[0] || undefined;
      return (
        <CodeBlock
          key={key}
          code={token.content.replace(/\n$/, '')}
          language={language}
          actions={codeActions?.(token.content, language)}
        />
      );
    }
    if (token.type === 'bullet_list_open' || token.type === 'ordered_list_open') {
      const ordered = token.type === 'ordered_list_open';
      const start = Number(getAttribute(token, 'start') ?? 1);
      return (
        <View key={key} className="gap-2">
          {node.children.map((child, index) =>
            renderNode(child, `${key}-${index}`, ordered ? start + index : undefined)
          )}
        </View>
      );
    }
    if (token.type === 'list_item_open') {
      return (
        <View key={key} className="flex-row items-start gap-2">
          <Text variant="body">{listIndex === undefined ? '•' : `${listIndex}.`}</Text>
          <View className="min-w-0 flex-1 gap-1">
            {node.children.map((child, index) => renderNode(child, `${key}-${index}`))}
          </View>
        </View>
      );
    }
    if (token.type === 'blockquote_open') {
      return (
        <View
          key={key}
          className="border-l border-border bg-muted"
          style={{
            borderLeftWidth: visual.borderWidthEmphasis,
            paddingHorizontal: visual.surfacePaddingSm,
            paddingVertical: visual.controlPaddingYSm,
          }}
        >
          {node.children.map((child, index) => renderNode(child, `${key}-${index}`))}
        </View>
      );
    }
    if (token.type === 'hr') return <View key={key} className="h-px bg-border" />;
    return node.children.map((child, index) => renderNode(child, `${key}-${index}`));
  };

  return (
    <View className={cn('gap-3', className)} {...props}>
      {nodes.map((node, index) => renderNode(node, String(index)))}
    </View>
  );
}

Markdown.displayName = 'Markdown';

export { Markdown };
