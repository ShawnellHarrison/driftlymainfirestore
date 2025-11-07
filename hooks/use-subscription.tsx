import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';

export function useSubscription() {
  const { user } = useUser();
  const [isPro, setIsPro] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setIsPro(false);
      setIsLoading(false);
      return;
    }

    const checkProStatus = async () => {
      setIsLoading(true);
      try {
        const idTokenResult = await user.getIdTokenResult(true); // Force refresh
        const claims = idTokenResult.claims;
        setIsPro(!!claims.isPro);
      } catch (error) {
        console.error("Error fetching user claims:", error);
        setIsPro(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkProStatus();
    
  }, [user]);

  return { isPro, isLoading };
}
