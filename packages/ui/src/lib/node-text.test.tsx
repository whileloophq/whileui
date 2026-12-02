import { Text, View } from 'react-native';
import { textOfNode } from './node-text';

describe('textOfNode', () => {
  const node = (
    <View>
      <Text>Payment failed</Text>
      {false}
      {null}
      <Text>
        {4242}
        <Text />
      </Text>
    </View>
  );

  it('joins the visible text in order, skipping empty parts', () => {
    expect(textOfNode(node)).toBe('Payment failed 4242');
  });

  it('joins with the separator it is given', () => {
    expect(textOfNode([<Text key="a">Saved</Text>, <Text key="b">Synced</Text>], '. ')).toBe(
      'Saved. Synced'
    );
  });
});
