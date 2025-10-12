
'use client';

import { useFirebase, useMemoFirebase } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc, setDoc, getDoc, serverTimestamp, DocumentReference } from 'firebase/firestore';
import { useEffect, useMemo } from 'react';
import { User as FirebaseUser, getIdToken } from 'firebase/auth';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

export type UserProfile = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  branchName?: string;
  branchId?: string;
  role: 'admin' | 'branch';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  lastLoginAt: any;
};

export const useUser = () => {
  const { user, isUserLoading, userError, firestore } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid) as DocumentReference<UserProfile>;
  }, [user, firestore]);

  const { data: profile, isLoading: isProfileLoading, error: profileError } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    const handleUser = async (firebaseUser: FirebaseUser | null) => {
      if (!firebaseUser || !firestore) return;

      // Force refresh the token to get the latest custom claims.
      await getIdToken(firebaseUser, true);

      const userRef = doc(firestore, 'users', firebaseUser.uid);

      // Use a single setDoc with merge to handle both creation and updates.
      // This is more robust than getDoc followed by setDoc/updateDoc.
      const branchName = localStorage.getItem('branchName');
      const displayName = localStorage.getItem('displayName');
      const isAdminByEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL === firebaseUser.email;

      let profileData: Partial<UserProfile> = {
        lastLoginAt: serverTimestamp(),
      };

      // If this is the first sign-in (detected by localStorage items from sign-up page),
      // populate the full profile.
      if (branchName && displayName) {
          const branchId = branchName.toLowerCase().replace(/\s+/g, '-');
          profileData = {
              ...profileData,
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: displayName,
              photoURL: firebaseUser.photoURL,
              branchName: isAdminByEmail ? 'Admin' : branchName,
              branchId: isAdminByEmail ? 'admin' : branchId,
              role: isAdminByEmail ? 'admin' : 'branch',
              status: isAdminByEmail ? 'approved' : 'pending',
              createdAt: serverTimestamp(),
          };
          
          // Clear the temporary storage after using it
          localStorage.removeItem('branchName');
          localStorage.removeItem('displayName');
      }

      setDoc(userRef, profileData, { merge: true })
        .catch((serverError) => {
            const permissionError = new FirestorePermissionError({
                path: userRef.path,
                operation: 'write', // Use 'write' for setDoc with merge
                requestResourceData: profileData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    };

    if (user && !isUserLoading) {
      handleUser(user);
    }
  }, [user, isUserLoading, firestore]);

  return {
    user,
    profile,
    isUserLoading,
    isProfileLoading,
    error: userError || profileError,
  };
};
