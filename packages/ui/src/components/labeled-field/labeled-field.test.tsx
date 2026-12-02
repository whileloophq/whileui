import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { Input } from '../input';
import { LabeledField } from './labeled-field';

describe('controlWrapperClassName on LabeledField', () => {
  it("beats the theme's radius and padding and leaves its border", async () => {
    await render(
      <LabeledField label="Email" controlWrapperClassName="rounded-full px-[13px]">
        <Input accessibilityLabel="Email" />
      </LabeledField>
    );
    // The wrapper is the control's nearest ancestor with the caller's class.
    let wrapper = screen.getByLabelText('Email').parent;
    while (wrapper && !String(wrapper.props.className ?? '').includes('rounded-full')) {
      wrapper = wrapper.parent;
    }
    const style = StyleSheet.flatten(wrapper?.props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.paddingHorizontal).toBeUndefined();
    expect(style.borderWidth).toBeGreaterThan(0);
  });
});
