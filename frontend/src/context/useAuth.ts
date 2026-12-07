import { useContext } from 'react'
import { AuthContext } from './authContext'

/**
 * Read the signed-in user from anywhere inside <AuthProvider>.
 * Kept in its own file so components import a hook, not the raw context.
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
