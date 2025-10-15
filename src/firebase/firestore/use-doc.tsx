'use client';
    
import { useState, useEffect } from 'react';
import {
  DocumentReference,
  onSnapshot,
  DocumentData,
  FirestoreError,
  DocumentSnapshot,
  setDoc,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Utility type to add an 'id' field to a given type T. */
type WithId<T> = T & { id: string };

/**
 * Interface for the return value of the useDoc hook.
 * @template T Type of the document data.
 */
export interface UseDocResult<T> {
  data: WithId<T> | null; // Document data with ID, or null.
  isLoading: boolean;       // True if loading.
  error: FirestoreError | Error | null; // Error object, or null.
}

/**
 * React hook to subscribe to a single Firestore document in real-time.
 * Handles nullable references and can seed the document if it doesn't exist.
 * 
 * IMPORTANT! YOU MUST MEMOIZE the inputted memoizedDocRef or BAD THINGS WILL HAPPEN.
 * Use useMemoFirebase to memoize it.
 *
 * @template T Optional type for document data. Defaults to any.
 * @param {DocumentReference<DocumentData> | null | undefined} memoizedDocRef -
 * The Firestore DocumentReference. Waits if null/undefined.
 * @param {() => T} [seedFn] - An optional function that returns the initial data to seed the document with if it doesn't exist.
 * @returns {UseDocResult<T>} Object with data, isLoading, error.
 */
export function useDoc<T = any>(
  memoizedDocRef: (DocumentReference<DocumentData> & {__memo?: boolean}) | null | undefined,
  seedFn?: () => T,
): UseDocResult<T> {
  type StateDataType = WithId<T> | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    if (!memoizedDocRef) {
      setData(null);
      setIsLoading(false); // Not loading if there's no ref
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = onSnapshot(
      memoizedDocRef,
      (snapshot: DocumentSnapshot<DocumentData>) => {
        if (snapshot.exists()) {
          setData({ ...(snapshot.data() as T), id: snapshot.id });
          setError(null);
          setIsLoading(false);
        } else {
          // Document does not exist
          if (seedFn) {
            const initialData = seedFn();
            setDoc(memoizedDocRef, initialData, { merge: true }).catch(seedError => {
               const contextualError = new FirestorePermissionError({
                  operation: 'create',
                  path: memoizedDocRef.path,
                  requestResourceData: initialData
              });
              setError(contextualError);
              setIsLoading(false); // Ensure loading is false on seed error
              errorEmitter.emit('permission-error', contextualError);
            });
            // Optimistically set the data and finish loading
            setData({ ...initialData, id: memoizedDocRef.id });
            setError(null);
            setIsLoading(false);
          } else {
            setData(null); // No seed function, so no data
            setError(null);
            setIsLoading(false);
          }
        }
      },
      (err: FirestoreError) => {
        const contextualError = new FirestorePermissionError({
          operation: 'get',
          path: memoizedDocRef.path,
        });

        setError(contextualError);
        setData(null);
        setIsLoading(false);

        // trigger global error propagation
        errorEmitter.emit('permission-error', contextualError);
      }
    );

    return () => unsubscribe();
  }, [memoizedDocRef, seedFn]); // Re-run if the memoizedDocRef changes.

  if(memoizedDocRef && !memoizedDocRef.__memo) {
    throw new Error('DocumentReference passed to useDoc was not properly memoized using useMemoFirebase. This will cause infinite render loops.');
  }

  return { data, isLoading, error };
}
