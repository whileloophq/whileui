import { StyleSheet } from 'react-native';
import { render } from '../../test/render';
import { DatePickerInline } from './datepicker-inline';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('DatePickerInline', () => {
  it("lets a class set the frame's radius over the theme's", async () => {
    const result = await render(<DatePickerInline value="2026-01-15" className="rounded-none" />);
    const [frame] = result.root!.queryAll(
      (node) =>
        typeof node.props.className === 'string' && node.props.className.includes('rounded-none')
    );
    const style = flat(frame?.props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeDefined();
  });
});
