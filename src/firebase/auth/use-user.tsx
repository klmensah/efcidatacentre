
'use client';

import { useFirebase } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc, setDoc, getDoc, serverTimestamp, DocumentReference, updateDoc } from 'firebase/firestore';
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

  const userDocRef = useMemo(() => {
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

      getDoc(userRef).then(userDoc => {
        if (!userDoc.exists()) {
            const isAdminByEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL === firebaseUser.email;
            
            // These values are temporarily stored during the signup process
            const branchName = localStorage.getItem('branchName') || 'Default Branch';
            const displayName = localStorage.getItem('displayName') || firebaseUser.displayName;
            const branchId = branchName.toLowerCase().replace(/\s+/g, '-');


            const newUserProfile: Omit<UserProfile, 'uid'> = {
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

          setDoc(userRef, newUserProfile)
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
          updateDoc(userRef, updateData)
            .catch((serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: userRef.path,
                    operation: 'update',
                    requestResourceData: updateData,
                });
                errorEmitter.emit('permission-error', permissionError);
            });
        }
      }).catch(e => {
        const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'get',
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
