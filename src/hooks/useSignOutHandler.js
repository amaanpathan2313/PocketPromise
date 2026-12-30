import { useState } from 'react';
import { useClerk } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

/**
 * Provides a shared Clerk sign-out handler with loading state and redirect to /sign-in.
 */
export function useSignOutHandler() {
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      await signOut({ redirectUrl: '/sign-in' });
      navigate('/sign-in', { replace: true });
    } catch (error) {
      console.error('Sign out failed:', error);
      toast.error('Failed to sign out. Please try again.');
      setIsSigningOut(false);
    }
  };

  return { handleSignOut, isSigningOut };
}

