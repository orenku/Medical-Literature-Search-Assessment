'use client';

import { useRouter, usePathname } from 'next/navigation';

export default function Navigation() {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  const handleNavigation = (path) => {
    router.push(path);
  };

  return (
    <div style={styles.navBar}>
      <div style={styles.navButtons}>
        <button
          onClick={() => handleNavigation('/search')}
          style={{
            ...styles.navButton,
            ...(pathname === '/search' ? styles.activeButton : {}),
          }}
        >
          Search
        </button>
        <button
          onClick={() => handleNavigation('/my-articles')}
          style={{
            ...styles.navButton,
            ...(pathname === '/my-articles' ? styles.activeButton : {}),
          }}
        >
          My Articles
        </button>
      </div>
      <button onClick={handleLogout} style={styles.logoutButton}>
        Logout
      </button>
    </div>
  );
}

const styles = {
  navBar: {
    backgroundColor: 'white',
    padding: '0 20px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: '60px',
    flexShrink: 0,
  },
  navButtons: {
    display: 'flex',
    gap: '8px',
  },
  navButton: {
    padding: '10px 20px',
    fontSize: '16px',
    fontWeight: '500',
    color: '#666',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  activeButton: {
    color: '#0070f3',
    backgroundColor: '#f0f7ff',
    fontWeight: '600',
  },
  logoutButton: {
    padding: '8px 16px',
    fontSize: '14px',
    backgroundColor: '#dc3545',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
};

