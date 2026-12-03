import React from 'react';
import { Platform, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AgentSection, cn } from '@thewhileloop/whileui';
import { DisplayText } from './shell/display-text';
import { useLookShell } from './shell/shells';
import { useLayout } from './shell/layout';

export { DisplayText };

export const triggerHaptic = (type: 'light' | 'medium' | 'selection' = 'light') => {
  if (Platform.OS === 'web') return;
  switch (type) {
    case 'light':
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'medium':
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      break;
    case 'selection':
      void Haptics.selectionAsync();
      break;
  }
};

/**
 * A part title between groups of sections, set in the look's display face, so it reads as
 * the same kind of thing as the cover title in every look.
 */
export function SectionGroup({ label }: { label: string }) {
  return (
    <View className="mb-6 mt-6">
      <DisplayText weight="medium" className="text-2xl leading-tight text-foreground">
        {label}
      </DisplayText>
    </View>
  );
}

export interface SectionProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Its number on the page, set by `Sections`. */
  ordinal?: number;
  /** On a wide screen, take the whole row instead of half: for a demo that needs width. */
  span?: 'half' | 'full';
}

/** A demo with its heading, framed the way the current look frames things. */
/** A titled demo. Its title is also its agent section, so `Sign in > Email` reaches one form's field. */
export function Section(props: SectionProps) {
  const { Section: Frame } = useLookShell();
  return (
    <AgentSection label={props.title}>
      <Frame {...props} />
    </AgentSection>
  );
}

/** Children with fragments opened up, so a helper can return several sections at once. */
function flattenFragments(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? flattenFragments(child.props.children)
      : [child]
  );
}

/**
 * The root of a catalog screen. It numbers the `Section`s it holds in render order; other
 * children pass through. Counting here, not inside `Section`, keeps the numbers stable
 * when one section re-renders on its own.
 */
export function Sections({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { wide } = useLayout();
  let count = 0;
  return (
    // Two to a row on a wide screen: one demo stretched across a desktop left most of the
    // row empty. A `SectionGroup` or a `span="full"` section takes the whole row.
    <View className={cn('pb-6', wide && 'flex-row flex-wrap gap-x-12', className)}>
      {/* Keyed by position: flattening restarts each level's own keys, which collided. */}
      {flattenFragments(children).map((child, index) => {
        if (!React.isValidElement<SectionProps>(child) || child.type !== Section) {
          return wide ? (
            <View key={index} className="w-full">
              {child}
            </View>
          ) : (
            <React.Fragment key={index}>{child}</React.Fragment>
          );
        }
        const section = React.cloneElement(child, { ordinal: ++count });
        if (!wide) return <React.Fragment key={index}>{section}</React.Fragment>;
        const full = child.props.span === 'full';
        return (
          <View key={index} style={{ width: full ? '100%' : '47%', flexGrow: 1 }}>
            {section}
          </View>
        );
      })}
    </View>
  );
}
