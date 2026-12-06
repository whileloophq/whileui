import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { ListItem } from './list-item';
import { NotificationItem } from './notification-item';

// Uniwind applies inline style after `className`, so a token padding set inline would
// beat a caller's class.
describe('list rows with a caller class', () => {
  const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);

  it('let a padding class beat the token padding and keep the token border', async () => {
    await render(<ListItem testID="row" title="Wi-Fi" className="p-[13px]" onPress={jest.fn()} />);
    expect(flat('row')).not.toHaveProperty('paddingHorizontal');
    expect(flat('row')).not.toHaveProperty('paddingVertical');
    expect(flat('row').borderBottomWidth).toEqual(expect.any(Number));
  });

  it('let a padding class beat the token padding on the loading rows', async () => {
    const result = await render(
      <>
        <ListItem title="Wi-Fi" className="p-[13px]" loading />
        <NotificationItem title="Paid" message="m" time="2m" className="p-[13px]" loading />
      </>
    );
    const rows = result.root!.queryAll(
      (instance) =>
        typeof instance.type === 'string' &&
        String(instance.props.className ?? '').includes('p-[13px]')
    );
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(StyleSheet.flatten(row.props.style)).not.toHaveProperty('paddingHorizontal');
    }
  });

  it('let a horizontal padding class beat the notification row token padding only', async () => {
    await render(
      <NotificationItem
        testID="note"
        title="Payment received"
        message="From a client"
        time="2m"
        className="px-[13px]"
      />
    );
    expect(flat('note')).not.toHaveProperty('paddingHorizontal');
    expect(flat('note').paddingVertical).toEqual(expect.any(Number));
  });
});
