import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { Text } from '../text';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './accordion';

describe('Accordion', () => {
  it('says whether each panel is open', async () => {
    await render(
      <Accordion type="single">
        <AccordionItem value="native">
          <AccordionTrigger>
            <Text>Is it native?</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Text>Yes.</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    const header = screen.getByRole('button', { name: 'Is it native?' });
    expect(header).toBeCollapsed();
    expect(screen.queryByText('Yes.')).toBeNull();

    await fireEvent.press(header);
    expect(header).toBeExpanded();
    expect(screen.getByText('Yes.')).toBeOnTheScreen();
  });

  it('keeps a disabled panel shut and says it is unavailable', async () => {
    await render(
      <Accordion type="single">
        <AccordionItem value="billing">
          <AccordionTrigger disabled>
            <Text>Billing</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Text>Invoices.</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    const header = screen.getByRole('button', { name: 'Billing' });
    expect(header).toBeDisabled();
    await fireEvent.press(header);
    expect(header).toBeCollapsed();
    expect(screen.queryByText('Invoices.')).toBeNull();
  });

  // The toggle sat before the caller's props, so an `onPress` for analytics replaced it and
  // the panel never opened.
  it("opens the panel and runs the caller's onPress", async () => {
    const onPress = jest.fn();
    await render(
      <Accordion type="single">
        <AccordionItem value="native">
          <AccordionTrigger onPress={onPress}>
            <Text>Is it native?</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Text>Yes.</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Is it native?' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Yes.')).toBeOnTheScreen();
  });

  // A caller's `style` replaced the fade, so the panel never faded in.
  it("keeps its fade beside the caller's style", async () => {
    await render(
      <Accordion type="single" defaultValue="native">
        <AccordionItem value="native">
          <AccordionTrigger>
            <Text>Is it native?</Text>
          </AccordionTrigger>
          <AccordionContent testID="panel" style={{ marginTop: 4 }}>
            <Text>Yes.</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    const style = StyleSheet.flatten(screen.getByTestId('panel').props.style);
    expect(style.marginTop).toBe(4);
    expect(style.opacity).toBe(1);
  });
});
