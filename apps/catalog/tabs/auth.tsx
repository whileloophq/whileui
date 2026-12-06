import { View } from 'react-native';
import {
  ForgotPasswordForm,
  ResetPasswordForm,
  SignInForm,
  SignUpForm,
  SocialConnections,
  UserMenu,
  VerifyEmailForm,
} from '../../../templates/auth';
import { Section, Sections } from '../ui';

export function AuthBlocksTab() {
  return (
    <Sections>
      <Section title="Sign in" subtitle="Email and password, with a link to recover it">
        <SignInForm />
      </Section>
      <Section title="Create an account" subtitle="Name, email and a password with its rules">
        <SignUpForm />
      </Section>
      <Section title="Forgot password" subtitle="Ask for a reset link by email">
        <ForgotPasswordForm />
      </Section>
      <Section title="Verify email" subtitle="A six-digit code from the inbox">
        <VerifyEmailForm />
      </Section>
      <Section title="Set a new password" subtitle="Twice, so a typo cannot lock you out">
        <ResetPasswordForm />
      </Section>
      <Section title="Continue with" subtitle="Sign in with another account">
        <SocialConnections />
      </Section>
      <Section title="Account menu" subtitle="The signed-in person, and where they go next">
        <View className="items-start">
          <UserMenu />
        </View>
      </Section>
    </Sections>
  );
}
