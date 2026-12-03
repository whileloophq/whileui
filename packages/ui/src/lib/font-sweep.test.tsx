import { StyleSheet } from 'react-native';
import { render, screen } from '../test/render';
import { Alert, AlertDescription, AlertTitle } from '../components/alert/alert';
import { Avatar, AvatarFallback } from '../components/avatar/avatar';
import {
  DataRow,
  DataRowCenter,
  DataRowLabel,
  DataRowRight,
  DataRowValue,
} from '../components/data-row/data-row';
import { FormField, FormHint, FormLabel } from '../components/form-field/form-field';
import { NumericInput } from '../components/numeric-input/numeric-input';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '../components/segmented-control/segmented-control';
import { ToggleGroup, ToggleGroupItem, ToggleGroupItemText } from '../components/toggle-group';
import { FontProvider } from './font-context';
import { MenuSheetLabel } from '../parts/menu-sheet';

/**
 * Every part that draws its own words, under an app font. These rendered React Native's
 * Text, which reads nothing from FontProvider, so they stayed in the system face while the
 * rest of the screen used the app's — on iOS, Android and the web alike.
 */
describe('library text takes the app font', () => {
  it('in alerts, avatars, rows, fields, segments, toggle groups and menu labels', async () => {
    await render(
      <FontProvider
        value={{
          'font-normal': 'Brand_400Regular',
          'font-medium': 'Brand_500Medium',
          'font-semibold': 'Brand_600SemiBold',
        }}
      >
        <Alert>
          <AlertTitle>Saved</AlertTitle>
          <AlertDescription>Your trip is saved.</AlertDescription>
        </Alert>
        <Avatar>
          <AvatarFallback>MO</AvatarFallback>
        </Avatar>
        <DataRow>
          <DataRowCenter>
            <DataRowLabel>Distance</DataRowLabel>
          </DataRowCenter>
          <DataRowRight>
            <DataRowValue>10 km</DataRowValue>
          </DataRowRight>
        </DataRow>
        <FormField>
          <FormLabel>Destination</FormLabel>
          <FormHint>Where you are going</FormHint>
        </FormField>
        <SegmentedControl defaultValue="one">
          <SegmentedControlItem value="one">One way</SegmentedControlItem>
        </SegmentedControl>
        <ToggleGroup type="single" value="a" onValueChange={() => {}}>
          <ToggleGroupItem value="a">
            <ToggleGroupItemText>Hiking</ToggleGroupItemText>
          </ToggleGroupItem>
        </ToggleGroup>
        <MenuSheetLabel>Sort by</MenuSheetLabel>
      </FontProvider>
    );

    const missing = [
      'Saved',
      'Your trip is saved.',
      'MO',
      'Distance',
      '10 km',
      'Destination',
      'Where you are going',
      'One way',
      'Hiking',
      'Sort by',
    ].filter(
      (text) =>
        !String(StyleSheet.flatten(screen.getByText(text).props.style)?.fontFamily).startsWith(
          'Brand_'
        )
    );
    expect(missing).toEqual([]);
  });

  it("in a numeric input's steppers", async () => {
    await render(
      <FontProvider value={{ 'font-normal': 'Brand_400Regular', 'font-medium': 'Brand_500Medium' }}>
        <NumericInput value={2} onValueChange={() => {}} showSteppers />
      </FontProvider>
    );

    const fonts = ['−', '+'].map(
      (glyph) => StyleSheet.flatten(screen.getByText(glyph).props.style)?.fontFamily
    );
    expect(fonts).toEqual(['Brand_500Medium', 'Brand_500Medium']);
  });
});
