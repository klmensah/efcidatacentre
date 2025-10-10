'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore'

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  if (getApps().length) {
    return getSdks(getApp());
  }

  let firebaseApp;
  // When in a development environment, we always want to use the config object.
  if (process.env.NODE_ENV === 'development') {
    firebaseApp = initializeApp(firebaseConfig);
  } else {
    // In a production environment (like Firebase App Hosting), we try to initialize
    // without arguments to leverage auto-configured environment variables.
    try {
      firebaseApp = initializeApp();
    } catch (e) {
      console.warn('Automatic Firebase initialization failed. Falling back to firebaseConfig.', e);
      firebaseApp = initializeApp(firebaseConfig);
    }
  }
  
  return getSdks(firebaseApp);
}

export function getSdks(firebaseApp: FirebaseApp) {
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore: getFirestore(firebaseApp)
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './auth/use-user';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
