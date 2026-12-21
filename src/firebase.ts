import {initializeApp} from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const MODERATOR_EMAIL = 'igortimao.rezende@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt: 'select_account'});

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
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function isAuthorizedModerator(user: User | null | undefined): user is User {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    user.email?.trim().toLowerCase() === MODERATOR_EMAIL
  );
}

export async function syncFirebaseUserSession(user: User): Promise<boolean> {
  if (!user.emailVerified || !user.email) {
    await signOut(auth);
    return false;
  }

  const isMod = isAuthorizedModerator(user);
  const exactEmail = user.email;
  const safeDisplayName = (
    user.displayName ||
    exactEmail.split('@')[0] ||
    (isMod ? 'Moderador' : 'Membro Kalifix')
  )
    .trim()
    .slice(0, 120);

  if (isMod) {
    const adminPath = `admins/${user.uid}`;
    const adminRef = doc(db, 'admins', user.uid);
    let adminExists = false;

    try {
      const adminSnap = await getDoc(adminRef);
      adminExists = adminSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, adminPath);
    }

    if (!adminExists) {
      try {
        await setDoc(adminRef, {
          uid: user.uid,
          email: MODERATOR_EMAIL,
          role: 'moderator',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, adminPath);
      }
    } else {
      try {
        await updateDoc(adminRef, {
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, adminPath);
      }
    }
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  let userExists = false;

  try {
    const userSnap = await getDoc(userRef);
    userExists = userSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userExists) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        email: isMod ? MODERATOR_EMAIL : exactEmail,
        displayName: safeDisplayName,
        role: isMod ? 'moderator' : 'member',
        lastLoginAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    try {
      await updateDoc(userRef, {
        displayName: safeDisplayName,
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return true;
}

export async function syncModeratorSession(user: User): Promise<boolean> {
  return syncFirebaseUserSession(user);
}
