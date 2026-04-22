import { useNavigate } from 'react-router-dom';

import { useAuthStore } from '@/store/auth.store';

function Navbar() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  function handleLogout(): void {
    clearAuth();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-logo">TaskFlow</div>
        <div className="navbar-actions">
          <span className="navbar-user">{user?.name ?? ''}</span>
          <button type="button" className="navbar-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
