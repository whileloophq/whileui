import { useState } from 'react';
import { SwipeRow, Text, useToast, View } from '@thewhileloop/whileui';

interface Message {
  id: string;
  from: string;
  preview: string;
  time: string;
}

const MESSAGES: Message[] = [
  { id: 'kiln', from: 'Kiln room', preview: 'Your bisque load is out and cooling.', time: '9:40' },
  { id: 'ines', from: 'Inês', preview: 'Can I take your Thursday wheel slot?', time: '8:15' },
  { id: 'glaze', from: 'Glaze club', preview: 'Celadon tests are on the shelf.', time: 'Mon' },
];

/**
 * A studio inbox: archive from the leading edge, delete from the trailing one, and a
 * deleted message can come back from the toast for a few seconds.
 */
export function StudioInbox() {
  const [messages, setMessages] = useState(MESSAGES);
  const [archived, setArchived] = useState(0);
  const { toast } = useToast();

  const remove = (id: string) => setMessages((list) => list.filter((entry) => entry.id !== id));
  const restore = (message: Message) =>
    setMessages((list) =>
      MESSAGES.filter(
        (entry) => entry.id === message.id || list.some((kept) => kept.id === entry.id)
      )
    );

  return (
    <View className="gap-2">
      <View className="overflow-hidden rounded-lg border border-border">
        {messages.map((message, index) => (
          <SwipeRow
            key={message.id}
            label={`${message.from}: ${message.preview}`}
            className={index > 0 ? 'border-t border-border' : undefined}
            leading={[
              {
                id: 'archive',
                label: 'Archive',
                onPress: () => {
                  remove(message.id);
                  setArchived((count) => count + 1);
                },
              },
            ]}
            trailing={[
              {
                id: 'delete',
                label: 'Delete',
                destructive: true,
                onPress: () => {
                  remove(message.id);
                  toast({
                    title: 'Message deleted',
                    description: message.from,
                    action: { label: 'Undo', onPress: () => restore(message) },
                  });
                },
              },
            ]}
          >
            <View className="min-h-16 flex-row items-start gap-3 px-4 py-3">
              <View className="flex-1 gap-0.5">
                <Text variant="label">{message.from}</Text>
                <Text variant="caption" numberOfLines={1}>
                  {message.preview}
                </Text>
              </View>
              <Text variant="caption">{message.time}</Text>
            </View>
          </SwipeRow>
        ))}
        {messages.length === 0 ? (
          <Text variant="caption" className="px-4 py-6 text-center">
            Inbox zero. The kiln is quiet.
          </Text>
        ) : null}
      </View>
      <Text variant="caption">
        {archived === 0 ? 'Swipe a message to archive or delete it.' : `${archived} archived`}
      </Text>
    </View>
  );
}
