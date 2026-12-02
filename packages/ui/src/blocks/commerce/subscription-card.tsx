import { type ViewProps, View } from 'react-native';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../../components/card';
import { Button, ButtonText } from '../../components/button';
import { Badge, BadgeText } from '../../components/badge';
import { Skeleton } from '../../components/skeleton';
import { Text } from '../../components/text';
import { cn } from '../../lib/cn';
import { usePendingAction } from '../../lib/pending-action';
import { useVisualTokens } from '../../lib/visual-tokens';
import { typographyStyle } from '../../lib/recipes';

// class-overrides: none -- the root is a Card, which applies the caller's class itself; token type sits only on the internal price and renewal text

export interface SubscriptionCardProps extends ViewProps {
  /** Current plan label. */
  planName: string;
  /** Plan price. */
  price: string;
  /** Billing period label. */
  period?: string;
  /** Renewal/expiry date text. */
  expiresAt?: string;
  /** Active/inactive badge state. */
  isActive?: boolean;
  /** Manage action. */
  onManage?: () => void;
  /**
   * Upgrade action. A returned promise keeps the button busy until it settles; a rejection
   * leaves it ready to try again. Show why it failed yourself.
   */
  onUpgrade?: () => void | Promise<void>;
  manageLabel?: string;
  upgradeLabel?: string;
  /** Show a skeleton placeholder instead of content. */
  loading?: boolean;
  className?: string;
}

function SubscriptionCardSkeleton({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <View className="flex-row items-center justify-between">
          <Skeleton className="h-5 w-1/3 rounded-md" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </View>
      </CardHeader>
      <CardContent className="gap-2">
        <View className="flex-row items-baseline gap-1">
          <Skeleton className="h-7 w-20 rounded-md" />
          <Skeleton className="h-3 w-12 rounded-md" />
        </View>
        <Skeleton className="h-3 w-2/5 rounded-md" />
      </CardContent>
      <CardFooter className="gap-2">
        <Skeleton className="h-10 flex-1 rounded-lg" />
        <Skeleton className="h-10 flex-1 rounded-lg" />
      </CardFooter>
    </Card>
  );
}

export function SubscriptionCard({
  planName,
  price,
  period = '/month',
  expiresAt,
  isActive = true,
  onManage,
  onUpgrade,
  manageLabel = 'Manage plan',
  upgradeLabel = 'Upgrade',
  loading = false,
  className,
  ...props
}: SubscriptionCardProps) {
  const visual = useVisualTokens();
  const { pending, run } = usePendingAction();

  if (loading) {
    return <SubscriptionCardSkeleton className={className} />;
  }

  const label = typographyStyle(visual, 'label');

  return (
    <Card className={cn(className)} {...props}>
      <CardHeader className="pb-2">
        <View className="flex-row items-center justify-between">
          <CardTitle>{planName}</CardTitle>
          <Badge variant={isActive ? 'success' : 'secondary'}>
            <BadgeText>{isActive ? 'Active' : 'Inactive'}</BadgeText>
          </Badge>
        </View>
      </CardHeader>
      <CardContent className="gap-2">
        <View className="flex-row items-baseline gap-1">
          <Text className="text-2xl font-bold text-foreground">{price}</Text>
          <Text className="text-muted-foreground" style={label}>
            {period}
          </Text>
        </View>
        {expiresAt ? (
          <Text className="text-muted-foreground" style={label}>
            Renews on {expiresAt}
          </Text>
        ) : (
          <Text className="text-muted-foreground" style={label}>
            No renewal date set
          </Text>
        )}
      </CardContent>
      <CardFooter className="gap-2">
        <Button variant="outline" onPress={onManage} disabled={!onManage}>
          <ButtonText>{manageLabel}</ButtonText>
        </Button>
        <Button
          onPress={onUpgrade ? () => run('upgrade', onUpgrade) : undefined}
          disabled={!onUpgrade}
          loading={pending !== null}
        >
          <ButtonText>{upgradeLabel}</ButtonText>
        </Button>
      </CardFooter>
    </Card>
  );
}
