import { Button, ButtonText, Carousel, Text, useToast, View } from '@thewhileloop/whileui';

const CLASSES = [
  {
    id: 'wheel',
    label: 'Saturday wheel workshop',
    when: 'Sat · 10:00 – 13:00',
    price: '$65',
    note: 'Centre, open and pull your first cylinder.',
  },
  {
    id: 'glaze',
    label: 'Glaze chemistry evening',
    when: 'Wed · 18:30 – 21:00',
    price: '$48',
    note: 'Mix three celadons and fire test tiles.',
  },
  {
    id: 'raku',
    label: 'Raku firing day',
    when: 'Sun · 09:00 – 16:00',
    price: '$120',
    note: 'Outdoor kiln, reduction cans, lunch on us.',
  },
];

/** This month's featured classes: swipe between them, or use the dots. */
export function FeaturedClasses() {
  const { toast } = useToast();
  return (
    <Carousel
      label="Featured classes"
      slides={CLASSES}
      renderSlide={(lesson) => (
        <View className="pr-3">
          <View className="gap-3 rounded-lg border border-border bg-muted p-4">
            <View className="gap-1">
              <Text variant="title">{lesson.label}</Text>
              <Text variant="caption">{lesson.when}</Text>
            </View>
            <Text>{lesson.note}</Text>
            <View className="flex-row items-center justify-between">
              <Text variant="label">{lesson.price}</Text>
              <Button
                size="sm"
                aria-label={`Book ${lesson.label}`}
                onPress={() =>
                  toast({ title: 'Place booked', description: lesson.label, variant: 'success' })
                }
              >
                <ButtonText>Book</ButtonText>
              </Button>
            </View>
          </View>
        </View>
      )}
    />
  );
}
