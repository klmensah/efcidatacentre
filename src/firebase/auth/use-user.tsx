
'use client';

import { useFirebase, useMemoFirebase } from '@/firebase';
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
          // This logic runs ONLY when a new user signs up.
          const branchName = localStorage.getItem('branchName');
          const displayName = localStorage.getItem('displayName');
          
          // Check if the signing-up user's email matches the designated admin email.
          const isAdminByEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL === firebaseUser.email;
          
          if (branchName && displayName) {
            const branchId = branchName.toLowerCase().replace(/\s+/g, '-');
            
            const profileData: Omit<UserProfile, 'lastLoginAt'> = {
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
            
            setDoc(userRef, profileData)
              .catch((serverError) => {
                  const permissionError = new FirestorePermissionError({
                      path: userRef.path,
                      operation: 'create',
                      requestResourceData: profileData,
                  });
                  errorEmitter.emit('permission-error', permissionError);
              });
            
            localStorage.removeItem('branchName');
            localStorage.removeItem('displayName');
          }
        } else {
            // This logic runs for existing users on every login/page load.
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
      } catch (e) {
          // This might catch initial permission errors on getDoc if rules are very strict
          console.error("Error handling user document:", e);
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
