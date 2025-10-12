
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

      try {
        const userDoc = await getDoc(userRef);

        if (!userDoc.exists()) {
            const isAdminByEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL === firebaseUser.email;
            
            // These values are temporarily stored during the signup process
            const branchName = localStorage.getItem('branchName') || 'Default Branch';
            const displayName = localStorage.getItem('displayName') || firebaseUser.displayName;
            const branchId = branchName.toLowerCase().replace(/\s+/g, '-');

            const newUserProfile: UserProfile = {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: displayName,
                photoURL: firebaseUser.photoURL,
                branchName: isAdminByEmail ? 'Admin' : branchName,
                branchId: isAdminByEmail ? 'admin' : branchId,
                role: isAdminByEmail ? 'admin' : 'branch',
                status: isAdminByEmail ? 'approved' : 'pending',
                createdAt: serverTimestamp(),
                lastLoginAt: serverTimestamp(),
            };

            // Clear the temporary storage
            localStorage.removeItem('branchName');
            localStorage.removeItem('displayName');

            setDoc(userRef, newUserProfile, { merge: true })
              .catch((serverError) => {
                  const permissionError = new FirestorePermissionError({
                      path: userRef.path,
                      operation: 'create',
                      requestResourceData: newUserProfile,
                  });
                  errorEmitter.emit('permission-error', permissionError);
              });
        } else {
            const updateData = { lastLoginAt: serverTimestamp() };
            // Use setDoc with merge:true instead of updateDoc to avoid errors if the doc doesn't exist
            setDoc(userRef, updateData, { merge: true })
              .catch((serverError) => {
                  const permissionError = new FirestorePermissionError({
                      path: userRef.path,
                      operation: 'update',
                      requestResourceData: updateData,
                  });
                  errorEmitter.emit('permission-error', permissionError);
              });
        }
      } catch (e) {
        if (e instanceof Error && (e as any).code === 'permission-denied') {
          const permissionError = new FirestorePermissionError({
              path: userRef.path,
              operation: 'get',
          });
          errorEmitter.emit('permission-error', permissionError);
        } else {
            console.error("An unexpected error occurred while handling user data:", e);
        }
      }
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
