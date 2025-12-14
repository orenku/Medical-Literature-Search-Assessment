'use client';

import { useState, useEffect, useRef } from 'react';

export default function CollectionSelector({ 
  onSave, 
  onClose, 
  article,
  defaultCollection = 'My Articles' 
}) {
  const [collections, setCollections] = useState([]);
  const [inputValue, setInputValue] = useState(defaultCollection);
  const [filteredCollections, setFilteredCollections] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    fetchCollections();
  }, []);

  useEffect(() => {
    // Filter collections based on input
    if (inputValue.trim()) {
      const filtered = collections.filter((col) =>
        col.toLowerCase().includes(inputValue.toLowerCase())
      );
      // If input doesn't match any collection, show it as a new option
      const exactMatch = collections.some(
        (col) => col.toLowerCase() === inputValue.toLowerCase()
      );
      if (!exactMatch && filtered.length === 0) {
        setFilteredCollections([inputValue.trim()]);
      } else {
        setFilteredCollections(filtered);
      }
    } else {
      setFilteredCollections(collections);
    }
  }, [inputValue, collections]);

  useEffect(() => {
    // Close dropdown when clicking outside
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchCollections = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/collections', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const collectionsList = data.collections || [];
        // Ensure "My Articles" is always first
        if (!collectionsList.includes('My Articles')) {
          setCollections(['My Articles', ...collectionsList]);
        } else {
          setCollections(collectionsList);
        }
      }
    } catch (error) {
      console.error('Error fetching collections:', error);
      // Fallback to default collection
      setCollections(['My Articles']);
    }
  };

  const handleSave = async () => {
    const collectionName = inputValue.trim() || defaultCollection;
    setLoading(true);
    try {
      await onSave(article, collectionName);
      onClose();
    } catch (error) {
      console.error('Error saving article:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCollection = (collectionName) => {
    setInputValue(collectionName);
    setShowDropdown(false);
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()} ref={wrapperRef}>
        <h3 style={styles.title}>Save Article</h3>
        <p style={styles.subtitle}>Select or create a collection</p>
        
        <div style={styles.inputWrapper}>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder="Collection name..."
            style={styles.input}
            autoFocus
          />
          {showDropdown && (
            <div style={styles.dropdown}>
              {filteredCollections.length > 0 ? (
                filteredCollections.map((collection, index) => (
                  <div
                    key={index}
                    onClick={() => handleSelectCollection(collection)}
                    style={styles.dropdownItem}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#f5f5f5';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'white';
                    }}
                  >
                    {collection}
                  </div>
                ))
              ) : inputValue.trim() ? (
                <div
                  onClick={() => handleSelectCollection(inputValue.trim())}
                  style={styles.dropdownItem}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#f5f5f5';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'white';
                  }}
                >
                  Create "{inputValue.trim()}"
                </div>
              ) : (
                <div style={styles.dropdownItem}>Start typing to create a new collection</div>
              )}
            </div>
          )}
        </div>

        <div style={styles.actions}>
          <button onClick={onClose} style={styles.cancelButton}>
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading || !inputValue.trim()}
            style={styles.saveButton}
          >
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '24px',
    width: '90%',
    maxWidth: '500px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
  },
  title: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '20px',
  },
  inputWrapper: {
    position: 'relative',
    marginBottom: '20px',
  },
  input: {
    width: '100%',
    padding: '12px',
    fontSize: '16px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: 'white',
    border: '1px solid #ddd',
    borderRadius: '4px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
    maxHeight: '200px',
    overflowY: 'auto',
    zIndex: 1001,
    marginTop: '4px',
  },
  dropdownItem: {
    padding: '12px',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#333',
    borderBottom: '1px solid #f0f0f0',
    transition: 'background-color 0.2s',
    backgroundColor: 'white',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
  },
  cancelButton: {
    padding: '10px 20px',
    fontSize: '14px',
    backgroundColor: '#f5f5f5',
    color: '#333',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  saveButton: {
    padding: '10px 20px',
    fontSize: '14px',
    backgroundColor: '#0070f3',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: '500',
  },
};

