import { FirebaseError } from 'firebase/app'

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/network-request-failed': 'No connection. Check your network and try again.',
  'auth/operation-not-allowed': 'This sign-in method is disabled. Enable it in Firebase Console → Authentication → Sign-in method.',
  'auth/too-many-requests':'Too many attempts. Wait a moment and try again.',
}

export const authErrorMessage = (err: unknown): string =>
  err instanceof FirebaseError ? (MESSAGES[err.code] ?? err.message) : 'Something went wrong.'
