import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Keep users signed in across page refreshes and browser restarts until they sign out
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence errors in restricted browsing modes
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const code = (error as { code?: string })?.code ?? 'unknown';
  const summary = {
    operationType,
    path,
    code,
  };
  console.error('Firestore Error:', JSON.stringify(summary));
  throw new Error(`Cloud sync failed (${operationType} · ${code}).`);
}

export interface SignUpResult {
  user: User;
  verificationSent: boolean;
  verificationError: string | null;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<SignUpResult> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const trimmedName = displayName?.trim();
  if (trimmedName) {
    await updateProfile(cred.user, { displayName: trimmedName.slice(0, 120) });
  }
  try {
    await sendEmailVerification(cred.user);
    return { user: cred.user, verificationSent: true, verificationError: null };
  } catch (err) {
    return {
      user: cred.user,
      verificationSent: false,
      verificationError: formatAuthError(err),
    };
  }
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function refreshEmailVerification(user: User): Promise<User | null> {
  await reload(user);
  if (auth.currentUser) {
    await auth.currentUser.getIdToken(true);
  }
  return auth.currentUser;
}

export async function sendResetPasswordEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-continue-uri':
    case 'auth/unauthorized-continue-uri':
      return 'Password reset link domain is not authorized in Firebase Console (Authentication > Settings > Authorized domains).';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in or resetting your password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many email requests right now. Please wait a few minutes (check Spam/Junk first), or continue in Local Study Mode / Google Sign-In.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console (Authentication > Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'This website domain is not yet allowlisted in Firebase Console (Authentication > Settings > Authorized domains).';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account with this email already exists using a different sign-in method. Please sign in with your password.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Unable to complete sign-in right now.';
  }
}
