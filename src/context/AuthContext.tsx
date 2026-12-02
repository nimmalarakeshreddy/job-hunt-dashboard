import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  type User,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../lib/firebase'
import { AuthContext, type AuthContextValue } from './auth'

const NOT_CONFIGURED_MESSAGE =
  'Firebase is not configured yet. Add the VITE_FIREBASE_* values to a .env file (see .env.example) and restart the app.'

function requireAuth(): NonNullable<typeof auth> {
  if (!auth) throw new Error(NOT_CONFIGURED_MESSAGE)
  return auth
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // When Firebase is not configured there is no auth state to wait for.
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!auth) return
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      configured: isFirebaseConfigured,
      signIn: async (email, password) => {
        await signInWithEmailAndPassword(requireAuth(), email, password)
      },
      signUp: async (email, password) => {
        await createUserWithEmailAndPassword(requireAuth(), email, password)
      },
      signInWithGoogle: async () => {
        const provider = new GoogleAuthProvider()
        await signInWithPopup(requireAuth(), provider)
      },
      signOut: async () => {
        if (auth) await firebaseSignOut(auth)
      },
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
