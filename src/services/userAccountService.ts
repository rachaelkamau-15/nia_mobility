import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { MobilityFocus, NiaUserAccount, UserRole } from '../types/nia';

export interface AccountRegistrationInput {
  displayName: string;
  role: UserRole;
  neighborhood: string;
  mobilityFocus: MobilityFocus;
  phone: string;
  emergencyContact: string;
}

const VALID_ROLES: UserRole[] = [
  'rider',
  'caregiver',
  'driver',
  'employer',
  'hospital',
];

const VALID_FOCUS: MobilityFocus[] = [
  'wheelchair',
  'blind_low_vision',
  'deaf_hard_of_hearing',
  'neurological_cp',
  'elderly_temporary',
  'general_support',
];

function sanitizeDisplayName(name: string, fallback: string): string {
  const cleaned = name.trim().slice(0, 80);
  if (cleaned.length >= 2) return cleaned;
  const fb = fallback.trim().slice(0, 80);
  return fb.length >= 2 ? fb : 'Nia Member';
}

function sanitizeNeighborhood(value: string): string {
  const cleaned = value.trim().slice(0, 60);
  return cleaned.length >= 2 ? cleaned : 'Kilimani';
}

function sanitizePhone(value: string): string {
  const cleaned = value.trim().slice(0, 24);
  if (!cleaned) return '';
  return /^(\+?[0-9\s\-]{7,20})$/.test(cleaned) ? cleaned : '';
}

function sanitizeEmergencyContact(value: string): string {
  return value.trim().slice(0, 100);
}

export async function fetchNiaUserAccount(
  user: User
): Promise<NiaUserAccount | null> {
  const publicPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;

  let publicSnap;
  try {
    publicSnap = await getDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  if (!publicSnap.exists()) {
    return null;
  }

  const data = publicSnap.data();
  if (data.onboardingComplete === false) {
    return null;
  }

  let phone = '';
  let emergencyContact = '';
  let email =
    user.email ??
    user.providerData?.find((provider) => Boolean(provider.email))?.email ??
    '';

  try {
    const privateSnap = await getDoc(
      doc(db, 'users', user.uid, 'private', 'info')
    );
    if (privateSnap.exists()) {
      const pData = privateSnap.data();
      email = typeof pData.email === 'string' && pData.email ? pData.email : email;
      phone = typeof pData.phone === 'string' ? pData.phone : '';
      emergencyContact =
        typeof pData.emergencyContact === 'string'
          ? pData.emergencyContact
          : '';
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  const role: UserRole = VALID_ROLES.includes(data.role as UserRole)
    ? (data.role as UserRole)
    : 'rider';
  const mobilityFocus: MobilityFocus = VALID_FOCUS.includes(
    data.mobilityFocus as MobilityFocus
  )
    ? (data.mobilityFocus as MobilityFocus)
    : 'general_support';

  return {
    uid: user.uid,
    displayName:
      typeof data.displayName === 'string'
        ? data.displayName
        : user.displayName ?? 'Nia Member',
    role,
    neighborhood:
      typeof data.neighborhood === 'string' ? data.neighborhood : 'Kilimani',
    mobilityFocus,
    onboardingComplete: Boolean(data.onboardingComplete),
    email,
    phone,
    emergencyContact,
    photoURL: user.photoURL ?? null,
  };
}

export async function saveNiaUserAccount(
  user: User,
  input: AccountRegistrationInput
): Promise<NiaUserAccount> {
  const publicPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;

  const displayName = sanitizeDisplayName(
    input.displayName,
    user.displayName ?? 'Nia Member'
  );
  const role: UserRole = VALID_ROLES.includes(input.role)
    ? input.role
    : 'rider';
  const neighborhood = sanitizeNeighborhood(input.neighborhood);
  const mobilityFocus: MobilityFocus = VALID_FOCUS.includes(input.mobilityFocus)
    ? input.mobilityFocus
    : 'general_support';
  const rawEmail =
    user.email ??
    user.providerData?.find((provider) => Boolean(provider.email))?.email ??
    '';
  const email = rawEmail.trim().slice(0, 160);
  const phone = sanitizePhone(input.phone);
  const emergencyContact = sanitizeEmergencyContact(input.emergencyContact);

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error('A verified Google account email address is required.');
  }

  if (user.emailVerified === false) {
    throw new Error(
      'Please verify your Google email address before completing Nia account setup.'
    );
  }

  const publicRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');

  let existingRole: UserRole = VALID_ROLES.includes(input.role) ? input.role : 'rider';
  let existingPublic = false;
  let canUpdatePublic = false;
  try {
    const snap = await getDoc(publicRef);
    existingPublic = snap.exists();
    if (existingPublic) {
      const existingData = snap.data();
      canUpdatePublic =
        existingData?.uid === user.uid && Boolean(existingData?.createdAt);
      if (
        existingData?.onboardingComplete === true &&
        VALID_ROLES.includes(existingData.role as UserRole)
      ) {
        existingRole = existingData.role as UserRole;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  if (existingPublic && canUpdatePublic) {
    try {
      await updateDoc(publicRef, {
        displayName,
        role: existingRole,
        neighborhood,
        mobilityFocus,
        onboardingComplete: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, publicPath);
    }
  } else {
    try {
      await setDoc(publicRef, {
        uid: user.uid,
        displayName,
        role,
        neighborhood,
        mobilityFocus,
        onboardingComplete: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, publicPath);
    }
  }

  let existingPrivate = false;
  let canUpdatePrivate = false;
  try {
    const pSnap = await getDoc(privateRef);
    existingPrivate = pSnap.exists();
    if (existingPrivate) {
      const existingPrivateData = pSnap.data();
      canUpdatePrivate =
        existingPrivateData?.uid === user.uid &&
        Boolean(existingPrivateData?.createdAt);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  if (existingPrivate && canUpdatePrivate) {
    try {
      await updateDoc(privateRef, {
        email,
        phone,
        emergencyContact,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, privatePath);
    }
  } else {
    try {
      await setDoc(privateRef, {
        uid: user.uid,
        email,
        phone,
        emergencyContact,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }
  }

  return {
    uid: user.uid,
    displayName,
    role,
    neighborhood,
    mobilityFocus,
    onboardingComplete: true,
    email,
    phone,
    emergencyContact,
    photoURL: user.photoURL ?? null,
  };
}
