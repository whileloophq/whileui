import { StyleSheet } from 'react-native';
import { Text } from '../../components/text';
import { render, screen } from '../../test/render';
import { DateRangePickerModal } from './date-range-picker-modal';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('DateRangePickerModal', () => {
  it("lets a class set the trigger's radius over the theme's", async () => {
    await render(
      <DateRangePickerModal
        open={false}
        onOpenChange={jest.fn()}
        trigger={<Text>Pick dates</Text>}
        className="rounded-full"
      />
    );
    const style = flat(screen.getByRole('button', { name: 'Pick dates' }).props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeDefined();
  });
});
