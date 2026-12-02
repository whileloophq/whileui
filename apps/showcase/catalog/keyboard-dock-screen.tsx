import { useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  ButtonText,
  DockedInput,
  KeyboardAwareScreen,
  SmartInput,
  Text,
} from '@thewhileloop/whileui';

/**
 * Full-screen keyboard harness. The Layout tab's clipped Smart Input is 144px tall, so a
 * field inside it never has to clear a real keyboard. This screen is the one the native
 * and browser flows drive.
 */
export function KeyboardDockScreen({ onClose }: { onClose: () => void }) {
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState('');
  // The words scroll above the dock: in landscape, with the keyboard up, the dock and the
  // keys leave too little height for all of them, and the dock covered the title.
  const [dockHeight, setDockHeight] = useState(0);

  return (
    <KeyboardAwareScreen style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-5 pt-4"
          contentContainerStyle={{ paddingBottom: dockHeight }}
          keyboardShouldPersistTaps="handled"
        >
          <Button
            variant="outline"
            accessibilityLabel="Close keyboard screen"
            testID="close-keyboard-screen"
            onPress={onClose}
            className="self-start"
          >
            <ButtonText>Close</ButtonText>
          </Button>
          <Text className="mt-6 text-2xl font-bold text-foreground">Message</Text>
          <Text className="mt-2 text-base text-muted-foreground">
            The field and send button stay above the keyboard.
          </Text>
          <Text className="mt-6 text-base text-foreground" testID="keyboard-sent">
            {sent.length > 0 ? `Sent: ${sent}` : 'Nothing sent'}
          </Text>
        </ScrollView>
      </SafeAreaView>
      <DockedInput onHeightChange={setDockHeight}>
        <SmartInput
          accessibilityLabel="Message"
          testID="keyboard-message"
          value={draft}
          onChangeText={setDraft}
          placeholder="Write a message"
          safeArea={false}
          variant="bar"
          rightSlot={
            <Button
              accessibilityLabel="Send message"
              testID="keyboard-send"
              onPress={() => setSent(draft)}
            >
              <ButtonText>Send</ButtonText>
            </Button>
          }
        />
      </DockedInput>
    </KeyboardAwareScreen>
  );
}
