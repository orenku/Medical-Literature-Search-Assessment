'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SearchResults from '@/components/SearchResults';
import Navigation from '@/components/Navigation';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/');
    }
  }, [router]);

  const handleSearch = async (e, page = 1) => {
    if (e) {
      e.preventDefault();
    }
    if (!query.trim()) return;

    setLoading(true);
    setError('');
    setResults([]);
    setCurrentPage(page);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query, page, limit: 10 }),
      });

      const data = await response.json();

      if (response.ok) {
        setResults(data.results || []);
        setPagination(data.pagination || null);
      } else {
        if (response.status === 401) {
          localStorage.removeItem('token');
          router.push('/');
        } else {
          setError(data.error || 'Search failed');
        }
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= (pagination?.totalPages || 1)) {
      handleSearch(null, newPage);
      // Scroll to top of results
      const resultsContainer = document.querySelector('[data-results-container]');
      if (resultsContainer) {
        resultsContainer.scrollTop = 0;
      }
    }
  };

  return (
    <div style={styles.container}>
      <Navigation />
      
      <div style={styles.searchContainer}>
        <form onSubmit={handleSearch} style={styles.searchForm}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search medical articles..."
            style={styles.searchInput}
          />
          <button
            type="submit"
            disabled={loading}
            style={styles.searchButton}
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
        {error && <div style={styles.error}>{error}</div>}
      </div>

      <div style={styles.resultsContainer} data-results-container>
        <SearchResults 
          results={results} 
          loading={loading}
          pagination={pagination}
          currentPage={currentPage}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
}

const styles = {
  container: {
    height: '100vh',
    backgroundColor: '#f5f5f5',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  searchContainer: {
    backgroundColor: 'white',
    padding: '20px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
    flexShrink: 0,
    zIndex: 10,
  },
  searchForm: {
    display: 'flex',
    gap: '12px',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  searchInput: {
    flex: 1,
    padding: '12px',
    fontSize: '16px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    outline: 'none',
  },
  searchButton: {
    padding: '12px 24px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'white',
    backgroundColor: '#0070f3',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  error: {
    color: '#d32f2f',
    fontSize: '14px',
    marginTop: '12px',
    padding: '8px',
    backgroundColor: '#ffebee',
    borderRadius: '4px',
    maxWidth: '1200px',
    margin: '12px auto 0',
  },
  resultsContainer: {
    flex: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
    padding: '20px',
    maxWidth: '1200px',
    width: '100%',
    margin: '0 auto',
    minHeight: 0,
  },
};

