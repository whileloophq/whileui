import { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Avatar,
  AvatarFallback,
  BottomNav,
  Button,
  ButtonText,
  FloatingBottomNav,
  Header,
  HeaderBackButton,
  PageHeader,
  SideNav,
  TabBar,
  type NavIconState,
  useIconColors,
  useToast,
} from '@thewhileloop/whileui';
import { Section, Sections } from '../ui';

const TAB_BAR_ITEMS = [
  { key: 'all', label: 'All' },
  { key: 'following', label: 'Following' },
  { key: 'popular', label: 'Trending' },
  { key: 'recent', label: 'New' },
];

export function NavigationBlocksTab() {
  const { toast } = useToast();
  const [activeNav, setActiveNav] = useState('home');
  const [activeTabBar, setActiveTabBar] = useState('all');
  const colors = useIconColors();

  const navItems = [
    {
      key: 'home',
      label: 'Home',
      icon: ({ color }: NavIconState) => <Feather name="home" size={22} color={color} />,
      badge: 3,
    },
    {
      key: 'search',
      label: 'Explore',
      icon: ({ color }: NavIconState) => <Feather name="search" size={22} color={color} />,
    },
    {
      key: 'inbox',
      label: 'Inbox',
      icon: ({ color }: NavIconState) => <Feather name="inbox" size={22} color={color} />,
      badge: 12,
    },
    {
      key: 'profile',
      label: 'Profile',
      icon: ({ color }: NavIconState) => <Feather name="user" size={22} color={color} />,
    },
  ];

  return (
    <Sections>
      <Section
        title="Tab bar"
        subtitle="An app's main places, and its one main action between them"
      >
        <View className="rounded-xl overflow-hidden border border-border">
          <BottomNav
            aria-label="Studio sections"
            items={navItems}
            value={activeNav}
            onValueChange={setActiveNav}
            action={{
              label: 'New post',
              icon: ({ color }: NavIconState) => <Feather name="plus" size={24} color={color} />,
              onPress: () => toast({ title: 'Drafting a new post' }),
            }}
          />
        </View>
      </Section>

      <Section
        title="Side rail"
        subtitle="The same places down the left edge, once the window is wide enough"
      >
        <View className="h-96 flex-row overflow-hidden rounded-xl border border-border">
          <SideNav
            aria-label="Studio sections"
            items={navItems}
            value={activeNav}
            onValueChange={setActiveNav}
            action={{
              label: 'New post',
              icon: ({ color }: NavIconState) => <Feather name="plus" size={20} color={color} />,
              onPress: () => toast({ title: 'Drafting a new post' }),
            }}
          />
          <View className="flex-1 bg-muted" />
        </View>
      </Section>

      <Section
        title="Floating tab bar"
        subtitle="The same places on a pill that floats over content"
      >
        <FloatingBottomNav
          aria-label="Studio sections"
          items={navItems.slice(0, 4)}
          value={activeNav}
          onValueChange={setActiveNav}
        />
      </Section>

      <Section title="Header" subtitle="A title bar with back and actions">
        <View className="rounded-xl overflow-hidden border border-border">
          <Header
            title="Settings"
            subtitle="Manage your preferences"
            leftAction={<HeaderBackButton label="Back" onPress={() => {}} />}
            rightActions={[
              {
                key: 'search',
                accessibilityLabel: 'Search',
                icon: <Feather name="search" size={20} color={colors.foreground} />,
                onPress: () => {},
              },
              {
                key: 'more',
                accessibilityLabel: 'More',
                icon: <Feather name="more-horizontal" size={20} color={colors.foreground} />,
                onPress: () => {},
              },
            ]}
          />
        </View>
      </Section>

      <Section
        title="Page header"
        subtitle="A screen's own heading, with a kicker, a mark and an action"
      >
        <PageHeader
          kicker="Weekend in Kyoto"
          title="Settle up"
          description="Three payments clear the group."
          onBack={() => {}}
          mark={
            <Avatar size="sm">
              <AvatarFallback>KY</AvatarFallback>
            </Avatar>
          }
          actions={
            <Button size="sm" variant="outline">
              <ButtonText>Share</ButtonText>
            </Button>
          }
        />
      </Section>

      <Section title="Filters" subtitle="Tabs that narrow what a list shows">
        <TabBar
          aria-label="Show posts"
          items={TAB_BAR_ITEMS}
          value={activeTabBar}
          onValueChange={setActiveTabBar}
        />
      </Section>

      <Section title="Filters as pills" subtitle="The same tabs, as pills">
        <TabBar
          aria-label="Show posts"
          items={TAB_BAR_ITEMS}
          value={activeTabBar}
          onValueChange={setActiveTabBar}
          variant="pills"
        />
      </Section>
    </Sections>
  );
}
