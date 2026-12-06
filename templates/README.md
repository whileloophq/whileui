# Copy-paste templates

These screens are opinionated and usually need app-specific changes: error handling,
loading states, the social sign-in slot, branding. Copy the files you need into your app
instead of importing them from `@thewhileloop/whileui`.

## Auth (`auth/`)

| File                       | Description                                 |
| -------------------------- | ------------------------------------------- |
| `sign-in-form.tsx`         | Email/password sign in                      |
| `sign-up-form.tsx`         | Registration form                           |
| `forgot-password-form.tsx` | Password reset request                      |
| `reset-password-form.tsx`  | Set new password                            |
| `verify-email-form.tsx`    | Email verification code                     |
| `social-connections.tsx`   | OAuth provider buttons                      |
| `user-menu.tsx`            | Profile dropdown                            |
| `auth-form-footer.tsx`     | Footer the sign-in and sign-up forms import |

## Profile (`profile/`)

| File                   | Description                           |
| ---------------------- | ------------------------------------- |
| `profile-header.tsx`   | Profile header with stats             |
| `account-card.tsx`     | Account summary card                  |
| `settings-section.tsx` | Section header                        |
| `settings-item.tsx`    | Settings row (toggle/navigate/action) |

## Usage

1. Copy the files you need into your app, for example `src/components/auth/`, with any
   file they import.
2. Wire the callbacks (`onSubmit`, `onForgotPassword` and the rest) to your auth and
   settings logic.
3. Change the copy, layout, error handling and loading states to fit your app.

The templates import only from `@thewhileloop/whileui` and React Native, so they build as
soon as they are copied.
