import { StyleSheet } from 'react-native';
import { render, screen } from '../test/render';
import { Alert, AlertDescription, AlertTitle } from '../components/alert/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '../components/alert-dialog/alert-dialog';
import { Badge, BadgeText } from '../components/badge/badge';
import { Card, CardDescription, CardTitle } from '../components/card/card';
import {
  DataRow,
  DataRowCenter,
  DataRowDescription,
  DataRowLabel,
  DataRowRight,
  DataRowValue,
} from '../components/data-row/data-row';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../components/dialog/dialog';
import {
  FormControl,
  FormField,
  FormHint,
  FormLabel,
  FormMessage,
} from '../components/form-field/form-field';
import { Input } from '../components/input/input';
import { Select, SelectTrigger, SelectValue } from '../components/select/select';
import { Surface } from '../components/surface/surface';

/**
 * Every part a caller can put a class on, where the part also sets the same property
 * inline from the theme. Uniwind applies inline style after `className`, so the class lost
 * with no error: `text-2xl` on a dialog title, `p-6` on a Surface, `text-lg` on a field.
 * A class set on the part must win for the property it sets.
 */
const SIZE = 'text-[31px]';
const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};
const fontSizeOf = (text: string) => flat(screen.getByText(text).props.style).fontSize;

describe("a caller's class beats the theme's inline value", () => {
  it('on every text part', async () => {
    await render(
      <>
        <Card>
          <CardTitle className={SIZE}>Card title</CardTitle>
          <CardDescription className={SIZE}>Card description</CardDescription>
        </Card>
        <Alert>
          <AlertTitle className={SIZE}>Alert title</AlertTitle>
          <AlertDescription className={SIZE}>Alert description</AlertDescription>
        </Alert>
        <Badge>
          <BadgeText className={SIZE}>Badge</BadgeText>
        </Badge>
        <FormField invalid>
          <FormLabel className={SIZE}>Field label</FormLabel>
          <FormHint className={SIZE}>Field hint</FormHint>
          <FormMessage className={SIZE}>Field message</FormMessage>
        </FormField>
        <DataRow>
          <DataRowCenter>
            <DataRowLabel className={SIZE}>Row label</DataRowLabel>
            <DataRowDescription className={SIZE}>Row description</DataRowDescription>
          </DataRowCenter>
          <DataRowRight>
            <DataRowValue className={SIZE}>Row value</DataRowValue>
          </DataRowRight>
        </DataRow>
        <Select>
          <SelectTrigger>
            <SelectValue className={SIZE} placeholder="Select value" />
          </SelectTrigger>
        </Select>
      </>
    );

    const lost = [
      'Card title',
      'Card description',
      'Alert title',
      'Alert description',
      'Badge',
      'Field label',
      'Field hint',
      'Field message',
      'Row label',
      'Row description',
      'Row value',
      'Select value',
    ].filter((text) => fontSizeOf(text) !== undefined);
    expect(lost).toEqual([]);
  });

  it('on dialog and alert dialog titles and descriptions', async () => {
    await render(
      <>
        <Dialog open onOpenChange={() => {}}>
          <DialogContent>
            <DialogTitle className={SIZE}>Dialog title</DialogTitle>
            <DialogDescription className={SIZE}>Dialog description</DialogDescription>
          </DialogContent>
        </Dialog>
        <AlertDialog open onOpenChange={() => {}}>
          <AlertDialogContent>
            <AlertDialogTitle className={SIZE}>Alert dialog title</AlertDialogTitle>
            <AlertDialogDescription className={SIZE}>
              Alert dialog description
            </AlertDialogDescription>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );

    const lost = [
      'Dialog title',
      'Dialog description',
      'Alert dialog title',
      'Alert dialog description',
    ].filter((text) => fontSizeOf(text) !== undefined);
    expect(lost).toEqual([]);
  });

  it("on a Surface's padding, radius and border", async () => {
    await render(<Surface testID="surface" className="rounded-[3px] border-0 p-[13px]" />);
    const style = flat(screen.getByTestId('surface').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeUndefined();
  });

  it("on one side of a Surface's padding, keeping the other sides", async () => {
    await render(<Surface testID="surface" className="pt-0" />);
    const style = flat(screen.getByTestId('surface').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.paddingTop).toBeUndefined();
    expect(style.paddingBottom).toEqual(expect.any(Number));
    expect(style.paddingLeft).toBe(style.paddingBottom);
  });

  it("on an Input's field size, height and padding", async () => {
    await render(
      <Input accessibilityLabel="Email" inputClassName="h-[60px] py-[3px] text-[31px]" />
    );
    const style = flat(screen.getByLabelText('Email').props.style);
    expect(style.fontSize).toBeUndefined();
    expect(style.minHeight).toBeUndefined();
    expect(style.paddingVertical).toBeUndefined();
  });

  // These containers set their radius, height or padding inline with no override step,
  // so `rounded-full` on a Badge or `p-0` on an Alert did nothing.
  it("on the containers' radius, height and padding", async () => {
    await render(
      <>
        <Input accessibilityLabel="Email" className="min-h-[60px] rounded-none px-0" />
        <Badge testID="badge" variant="outline" className="rounded-full px-0 py-0 border-2">
          <BadgeText>New</BadgeText>
        </Badge>
        <DataRow testID="row" className="min-h-0 py-0" />
        <DataRow testID="pressable-row" className="min-h-0 py-0" onPress={() => {}} />
        <Alert testID="alert" className="py-0" />
        <FormField invalid>
          <FormControl testID="control" className="min-h-0 rounded-none" />
        </FormField>
      </>
    );
    const field = flat(screen.getByLabelText('Email').parent?.props.style);
    const badge = flat(screen.getByTestId('badge').props.style);
    const row = flat(screen.getByTestId('row').props.style);
    const pressableRow = flat(screen.getByTestId('pressable-row').props.style);
    const alert = flat(screen.getByTestId('alert').props.style);
    const control = flat(screen.getByTestId('control').props.style);
    const kept = {
      field: [field.minHeight, field.borderRadius, field.paddingHorizontal],
      badge: [
        badge.borderRadius,
        badge.paddingHorizontal,
        badge.paddingVertical,
        badge.borderWidth,
      ],
      row: [row.minHeight, row.paddingVertical],
      pressableRow: [pressableRow.minHeight, pressableRow.paddingVertical],
      alert: [alert.paddingVertical],
      control: [control.minHeight, control.borderRadius],
    };
    expect(kept).toEqual({
      field: [undefined, undefined, undefined],
      badge: [undefined, undefined, undefined, undefined],
      row: [undefined, undefined],
      pressableRow: [undefined, undefined],
      alert: [undefined],
      control: [undefined, undefined],
    });
    // A property no class set keeps its theme value.
    expect(field.borderWidth).toBeGreaterThan(0);
  });

  it('keeps the theme value where no class sets the property', async () => {
    await render(
      <Card>
        <CardTitle>Plain title</CardTitle>
      </Card>
    );
    expect(fontSizeOf('Plain title')).toBeGreaterThan(0);
  });
});
