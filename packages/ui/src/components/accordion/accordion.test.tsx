import { StyleSheet } from 'react-native';
import { MotionProvider } from '../../lib/motion-policy';
import { fireEvent, render, screen } from '../../test/render';
import { Text } from '../text';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './accordion';

describe('Accordion', () => {
  it('says whether each panel is open', async () => {
    await render(
      <Accordion type="single">
        <AccordionItem value="native">
          <AccordionTrigger>Is it {'native'}?</AccordionTrigger>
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

  it('hands its open state to a header drawn as a function, which draws its own sign', async () => {
    await render(
      <Accordion type="single">
        <AccordionItem value="returns">
          <AccordionTrigger testID="header">
            {({ open }) => <Text>{open ? 'Returns −' : 'Returns +'}</Text>}
          </AccordionTrigger>
          <AccordionContent>
            <Text>Thirty days.</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    const header = screen.getByRole('button', { name: 'Returns +' });
    // Only the caller's sign: the built-in chevron is the header's one hidden child.
    expect(screen.getByTestId('header').children).toHaveLength(1);
    await fireEvent.press(header);
    expect(screen.getByRole('button', { name: 'Returns −' })).toBeExpanded();
    await fireEvent.press(screen.getByRole('button', { name: 'Returns −' }));
    expect(screen.getByRole('button', { name: 'Returns +' })).toBeCollapsed();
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

describe('Accordion motion', () => {
  const reanimated =
    jest.requireMock<typeof import('react-native-reanimated')>('react-native-reanimated');
  let withTiming: jest.SpiedFunction<typeof reanimated.withTiming>;
  beforeEach(() => {
    withTiming = jest.spyOn(reanimated, 'withTiming');
  });
  afterEach(() => withTiming.mockRestore());

  const faq = (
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

  // The test wrapper turns motion off, so the fade must not take the token duration.
  it('opens at once with motion off', async () => {
    await render(faq);
    await fireEvent.press(screen.getByRole('button', { name: 'Is it native?' }));
    const options = withTiming.mock.calls.map(([, config]) => config);
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((config) => config?.duration === 0)).toBe(true);
  });

  it('fades in with motion on', async () => {
    await render(<MotionProvider mode="full">{faq}</MotionProvider>);
    await fireEvent.press(screen.getByRole('button', { name: 'Is it native?' }));
    expect(withTiming.mock.calls.some(([, config]) => (config?.duration ?? 0) > 0)).toBe(true);
  });
});
