/**
 * SignInForm — Copy-paste template
 * Copy this file with auth-form-footer.tsx and customize. Uses WhileUI primitives.
 */
import { useState } from 'react';
import { View } from 'react-native';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormControl,
  FormField,
  FormLabel,
  Input,
  Pressable,
  Text,
} from '@thewhileloop/whileui';
import { AuthFormFooter } from './auth-form-footer';

export interface SignInFormProps {
  onSubmit?: (data: { email: string; password: string }) => void;
  onForgotPassword?: () => void;
  onSignUp?: () => void;
  onGooglePress?: () => void;
  onApplePress?: () => void;
}

export function SignInForm({
  onSubmit,
  onForgotPassword,
  onSignUp,
  onGooglePress,
  onApplePress,
}: SignInFormProps = {}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = () => {
    onSubmit?.({ email, password });
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to your account to continue.</CardDescription>
      </CardHeader>
      <CardContent className="gap-4">
        <FormField>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <Input
              testID="autofill-email"
              placeholder="you@example.com"
              keyboardType="email-address"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
            />
          </FormControl>
        </FormField>
        <FormField>
          <View className="flex-row items-center justify-between">
            <FormLabel>Password</FormLabel>
            <Pressable
              onPress={onForgotPassword}
              accessibilityRole="button"
              className="min-h-6 justify-center"
            >
              <Text className="text-sm text-primary font-medium">Forgot?</Text>
            </Pressable>
          </View>
          <FormControl>
            <Input
              testID="autofill-password"
              placeholder="••••••••"
              secureTextEntry
              autoComplete="current-password"
              value={password}
              onChangeText={setPassword}
            />
          </FormControl>
        </FormField>
      </CardContent>
      <AuthFormFooter
        primaryLabel="Sign In"
        onPrimaryPress={handleSubmit}
        onGooglePress={onGooglePress}
        onApplePress={onApplePress}
        accountPrompt="Don't have an account?"
        accountAction="Sign Up"
        onAccountPress={onSignUp}
      />
    </Card>
  );
}
