export function friendlyError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please log in.';
    case 'auth/weak-password':
      return 'Password is too weak (min. 6 characters).';
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'No connection. Check your internet and try again.';
    case 'permission-denied':
      return 'You do not have permission to do that.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
  }
  return (e as Error)?.message || 'Something went wrong. Please try again.';
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const money = (n: number) => `$${n.toFixed(2)}`;
