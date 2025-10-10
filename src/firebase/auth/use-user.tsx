'use client';

import { useFirebase } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc, setDoc, getDoc, serverTimestamp, DocumentReference } from 'firebase/firestore';
import { useEffect, useMemo } from 'react';
import { User as FirebaseUser } from 'firebase/auth';

export type UserProfile = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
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

      const userRef = doc(firestore, 'users', firebaseUser.uid);

      try {
        const userDoc = await getDoc(userRef);

        if (!userDoc.exists()) {
          // New user, create their profile
          const newUserProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            role: 'branch', // Default role
            status: 'pending', // Awaiting admin approval
            createdAt: serverTimestamp(),
            lastLoginAt: serverTimestamp(),
          };
          // Check if this is the very first user
          const querySnapshot = await getDoc(doc(firestore, 'users', 'admin_exists'));
          if (!querySnapshot.exists()) {
            newUserProfile.role = 'admin';
            newUserProfile.status = 'approved';
            await setDoc(doc(firestore, 'users', 'admin_exists'), { exists: true });
          }

          await setDoc(userRef, newUserProfile);
        } else {
          // Existing user, update last login
          await setDoc(userRef, { lastLoginAt: serverTimestamp() }, { merge: true });
        }
      } catch (error) {
        console.error("Error managing user profile in Firestore: ", error);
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
