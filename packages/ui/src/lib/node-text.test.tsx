import { Text, View } from 'react-native';
import { plainTextChildren, textOfNode } from './node-text';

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

  // JSX splits `Delete {n} photos?` into three children; a space between them would read
  // "Delete  3  photos?".
  it('joins a run of text and numbers with nothing, as React Native draws it', () => {
    const count = 3;
    expect(textOfNode(<Text>Delete {count} photos?</Text>)).toBe('Delete 3 photos?');
    expect(
      textOfNode(
        <Text>
          Total: <Text>{count}</Text> items
        </Text>
      )
    ).toBe('Total: 3 items');
  });

  it('keeps the separator between parts that are all elements', () => {
    const count = 3;
    expect(
      textOfNode(
        [<Text key="a">Delete {count} photos?</Text>, <Text key="b">They leave every album.</Text>],
        '. '
      )
    ).toBe('Delete 3 photos?. They leave every album.');
  });
});

describe('plainTextChildren', () => {
  it('flattens strings, numbers, fragments and skipped booleans', () => {
    const count = 2;
    expect(plainTextChildren(<>Preview ({count})</>)).toBe('Preview (2)');
    expect(plainTextChildren([false, 'Draft', null])).toBe('Draft');
    expect(plainTextChildren(0)).toBe('0');
    expect(plainTextChildren('')).toBe('');
  });

  it('returns undefined for empty non-text or custom elements', () => {
    expect(plainTextChildren(null)).toBeUndefined();
    expect(plainTextChildren(false)).toBeUndefined();
    expect(plainTextChildren([null, false])).toBeUndefined();
    expect(plainTextChildren([<Text key="i">Icon</Text>, 'Save'])).toBeUndefined();
  });
});
