import { useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRole({ role, children }) {
  const { currentUser } = useAuth()

  useEffect(() => {
    if (!currentUser) {
      window.location.replace('/login')
      return
    }

    if (currentUser.role !== role) {
      window.location.replace('/acceso-denegado')
    }
  }, [currentUser, role])

  if (!currentUser || currentUser.role !== role) {
    return (
      <div className="tfc-loading">
        Validando acceso…
      </div>
    )
  }

  return children
}
