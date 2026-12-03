/**
 * VerifyEmailForm — Copy-paste template
 * Copy this file into your app and customize. Uses @thewhileloop/whileui primitives.
 */
import { useState } from 'react';
import {
  Button,
  ButtonText,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FormControl,
  FormField,
  FormLabel,
  Input,
  Pressable,
  Text,
} from '@thewhileloop/whileui';

export interface VerifyEmailFormProps {
  onSubmit?: (data: { code: string }) => void;
  onResend?: () => void;
}

export function VerifyEmailForm({ onSubmit, onResend }: VerifyEmailFormProps = {}) {
  const [code, setCode] = useState('');

  const handleSubmit = () => {
    onSubmit?.({ code });
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Verify Email</CardTitle>
        <CardDescription>
          We sent a verification code to your email. Enter it below to continue.
        </CardDescription>
      </CardHeader>
      <CardContent className="gap-4">
        <FormField>
          <FormLabel>Verification Code</FormLabel>
          <FormControl>
            <Input
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
              className="text-center text-lg tracking-widest"
              value={code}
              onChangeText={setCode}
            />
          </FormControl>
        </FormField>
      </CardContent>
      <CardFooter className="flex-col gap-4">
        <Button className="w-full" onPress={handleSubmit}>
          <ButtonText>Verify Email</ButtonText>
        </Button>
        <Pressable
          onPress={onResend}
          className="min-h-6 flex-row items-center justify-center"
          accessibilityRole="button"
        >
          <Text className="text-sm text-center text-muted-foreground">
            Didn't receive code? <Text className="text-primary underline font-medium">Resend</Text>
          </Text>
        </Pressable>
      </CardFooter>
    </Card>
  );
}
