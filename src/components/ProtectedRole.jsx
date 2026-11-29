import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRole({ role, children }) {
  const { currentUser, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!currentUser) {
      window.location.replace('/login');
      return;
    }

    if (currentUser.role !== role) {
      window.location.replace('/acceso-denegado');
    }
  }, [currentUser, role, loading]);

  if (loading || !currentUser || currentUser.role !== role) {
    return <div className="tfc-loading">Validando acceso…</div>;
  }

  return children;
}
