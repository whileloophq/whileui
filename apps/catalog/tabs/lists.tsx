import { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Card,
  DataRow,
  DataRowCenter,
  DataRowLabel,
  DataRowRight,
  DataRowValue,
  ListItem,
  NotificationItem,
  Pagination,
  SectionedList,
  TimelineFeed,
  useIconColors,
} from '@thewhileloop/whileui';
import { Section, Sections } from '../ui';
import { StudioInbox } from './studio-inbox';
import { KilnOrder } from './kiln-order';

const EXPENSES = [
  { id: '1', month: 'November 2026', name: 'Ramen', amount: '¥2,400' },
  { id: '2', month: 'November 2026', name: 'Train to Nara', amount: '¥1,560' },
  { id: '3', month: 'October 2026', name: 'Hotel deposit', amount: '¥18,000' },
  { id: '4', month: 'October 2026', name: 'Airport bus', amount: '¥3,200' },
];

export function ListsBlocksTab() {
  const colors = useIconColors();
  const [page, setPage] = useState(1);

  return (
    <Sections>
      <Section
        title="Expenses by month"
        subtitle="Headings where the section changes; none when there is one section"
      >
        <Card flush shadow="none">
          <SectionedList
            items={EXPENSES}
            sectionOf={(expense) => expense.month}
            keyOf={(expense) => expense.id}
            renderItem={(expense) => (
              <DataRow className="px-3" onPress={() => {}}>
                <DataRowCenter>
                  <DataRowLabel>{expense.name}</DataRowLabel>
                </DataRowCenter>
                <DataRowRight>
                  <DataRowValue>{expense.amount}</DataRowValue>
                </DataRowRight>
              </DataRow>
            )}
          />
          <Pagination
            page={page}
            totalPages={4}
            totalItems={83}
            onPageChange={setPage}
            className="border-t border-border px-3 py-2"
          />
        </Card>
      </Section>

      <Section
        title="Notification settings"
        subtitle="Rows with an icon, a line of detail and a control"
      >
        <View className="rounded-xl overflow-hidden border border-border">
          <ListItem
            icon={<Feather name="mail" size={20} color={colors.muted} />}
            title="Email"
            subtitle="A weekly summary and anything urgent"
            rightText="On"
          />
          <ListItem
            icon={<Feather name="smartphone" size={20} color={colors.muted} />}
            title="Push"
            subtitle="Mentions and replies on this phone"
          />
          <ListItem
            icon={<Feather name="volume-2" size={20} color={colors.muted} />}
            title="Sounds"
            description="Play sounds for actions and notifications"
            showBorder={false}
          />
        </View>
      </Section>

      <Section title="Studio inbox" subtitle="Swipe a message to archive or delete it">
        <StudioInbox />
      </Section>

      <Section title="Kiln loading order" subtitle="Drag a piece by its grip to reorder">
        <KilnOrder />
      </Section>

      <Section title="Activity" subtitle="What happened, who did it, and when">
        <View className="rounded-xl overflow-hidden border border-border">
          <NotificationItem
            avatarFallback="SM"
            title="Sarah Miller"
            message="Booked wheel throwing for Saturday"
            time="2m ago"
            read={false}
          />
          <NotificationItem
            avatarFallback="TK"
            title="Tom Kang"
            message="Asked to move her firing to next week"
            time="1h ago"
            read={true}
          />
          <NotificationItem
            icon={<Feather name="award" size={20} color={colors.primary} />}
            title="A hundred bookings"
            message="Your studio passed 100 bookings this month"
            time="2d ago"
            read={true}
          />
        </View>
      </Section>

      <Section title="Loading" subtitle="Rows that hold their shape while they load">
        <View className="rounded-xl overflow-hidden border border-border">
          <ListItem loading title="" />
          <ListItem loading title="" />
          <ListItem loading title="" showBorder={false} />
        </View>
        <View className="mt-3 rounded-xl overflow-hidden border border-border">
          <NotificationItem loading title="" message="" time="" />
          <NotificationItem loading title="" message="" time="" />
        </View>
      </Section>

      <Section title="Order tracking" subtitle="Steps in order, joined by a line">
        <TimelineFeed
          items={[
            {
              id: '1',
              title: 'Order placed',
              subtitle: 'Your order has been received',
              time: '10:30 AM',
            },
            {
              id: '2',
              title: 'Processing',
              subtitle: 'We are preparing your order',
              time: '11:15 AM',
            },
            { id: '3', title: 'Shipped', subtitle: 'Your order is on the way', time: '2:45 PM' },
          ]}
        />
      </Section>
    </Sections>
  );
}
