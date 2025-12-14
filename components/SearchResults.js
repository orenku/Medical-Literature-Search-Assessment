'use client';

import { useState, useEffect, useRef } from 'react';
import ArticleModal from './ArticleModal';

export default function SearchResults({ results, loading, pagination, currentPage, onPageChange }) {
  const [savedPmids, setSavedPmids] = useState(new Set());
  const [pmidToCollections, setPmidToCollections] = useState({}); // Map of pmid to array of collection names
  const [hoveredPmid, setHoveredPmid] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showDropdown, setShowDropdown] = useState(null); // pmid of article with open dropdown
  const [collections, setCollections] = useState([]);
  const [inputValues, setInputValues] = useState({}); // Store input value per article
  const [filteredCollections, setFilteredCollections] = useState({});
  const [selectedCategories, setSelectedCategories] = useState({}); // Map of pmid to array of selected category names
  const [initialSelectedCategories, setInitialSelectedCategories] = useState({}); // Store initial selection when dropdown opens
  const [lastUsedCollection, setLastUsedCollection] = useState(''); // Store last used collection
  const [modalArticle, setModalArticle] = useState(null); // Article to show in modal
  const dropdownRefs = useRef({});

  useEffect(() => {
    if (results.length > 0) {
      checkSavedArticles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results]);

  useEffect(() => {
    fetchCollections();
    // Load last used collection from localStorage
    const lastCollection = localStorage.getItem('lastUsedCollection');
    if (lastCollection) {
      setLastUsedCollection(lastCollection);
    }
  }, []);

  useEffect(() => {
    // Close dropdown when clicking outside
    function handleClickOutside(event) {
      // Check if click is inside any dropdown container
      let clickedInside = false;
      Object.keys(dropdownRefs.current).forEach((pmid) => {
        const ref = dropdownRefs.current[pmid];
        if (ref && ref.contains(event.target)) {
          clickedInside = true;
        }
      });
      
      // Don't close if clicking inside dropdown or on dropdown items
      if (
        clickedInside ||
        event.target.closest('[data-dropdown-item]') ||
        event.target.closest('[data-dropdown-container]')
      ) {
        return;
      }
      
      // Only close if click is outside all dropdowns
      setShowDropdown(null);
    }
    if (showDropdown) {
      // Use mousedown in capture phase to catch events early
      document.addEventListener('mousedown', handleClickOutside, true);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside, true);
      };
    }
  }, [showDropdown]);

  useEffect(() => {
    // Filter collections for each open dropdown
    if (showDropdown) {
      const inputValue = inputValues[showDropdown] || '';
      if (inputValue.trim()) {
        const filtered = collections.filter((col) =>
          col.toLowerCase().includes(inputValue.toLowerCase())
        );
        // Only show filtered collections, not the new input value
        setFilteredCollections({ ...filteredCollections, [showDropdown]: filtered });
      } else {
        setFilteredCollections({ ...filteredCollections, [showDropdown]: collections });
      }
    }
  }, [inputValues, collections, showDropdown]);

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
        // Remove 'My Articles' from the list if it exists
        const filteredList = collectionsList.filter(col => col !== 'My Articles');
        setCollections(filteredList);
      }
    } catch (error) {
      console.error('Error fetching collections:', error);
      setCollections([]);
    }
  };

  const checkSavedArticles = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const pmids = results.map((article) => article.pmid);
      const response = await fetch('/api/articles/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pmids }),
      });

      if (response.ok) {
        const data = await response.json();
        setSavedPmids(new Set(data.savedPmids || []));
        setPmidToCollections(data.pmidToCollections || {});
      }
    } catch (error) {
      console.error('Error checking saved articles:', error);
    }
  };

  const handleAddClick = (article, event) => {
    console.log('handleAddClick called with:', { article, event });
    event.stopPropagation();
    const pmid = article.pmid;
    if (showDropdown === pmid) {
      setShowDropdown(null);
    } else {
      setShowDropdown(pmid);
      // Initialize selected categories based on existing collections for this article
      const existingCollections = pmidToCollections[pmid] || [];
      setSelectedCategories({ ...selectedCategories, [pmid]: [...existingCollections] });
      // Store initial selection to track changes
      setInitialSelectedCategories({ ...initialSelectedCategories, [pmid]: [...existingCollections] });
      // Always set input to empty when opening dropdown
      setInputValues({ ...inputValues, [pmid]: '' });
    }
  };

  const handleInputChange = (pmid, value) => {
    setInputValues({ ...inputValues, [pmid]: value });
  };

  const handleToggleCategory = (pmid, collectionName, event) => {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    const currentSelected = selectedCategories[pmid] || [];
    const isSelected = currentSelected.includes(collectionName);
    
    if (isSelected) {
      // Remove from selection
      setSelectedCategories({
        ...selectedCategories,
        [pmid]: currentSelected.filter(cat => cat !== collectionName)
      });
    } else {
      // Add to selection
      setSelectedCategories({
        ...selectedCategories,
        [pmid]: [...currentSelected, collectionName]
      });
    }
    
    // Update last used collection
    setLastUsedCollection(collectionName);
    localStorage.setItem('lastUsedCollection', collectionName);
    
    // Keep dropdown open - don't close it
  };

  const handleAddNewCollection = async (article, collectionName) => {
    // Add the new collection and automatically select it
    const trimmedName = collectionName.trim();
    if (!trimmedName) return;

    const pmid = article.pmid;
    const currentSelected = selectedCategories[pmid] || [];
    
    // Add to selection if not already selected
    if (!currentSelected.includes(trimmedName)) {
      setSelectedCategories({
        ...selectedCategories,
        [pmid]: [...currentSelected, trimmedName]
      });
    }
    
    // Update last used collection
    setLastUsedCollection(trimmedName);
    localStorage.setItem('lastUsedCollection', trimmedName);
    
    // Automatically save the article to the new collection
    await handleSave(article, trimmedName);
  };

  const handleSave = async (article, collectionName) => {
    console.log('handleSave called with:', { pmid: article.pmid, collectionName });
    
    if (!collectionName || !collectionName.trim()) {
      alert('Please enter a collection name');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('You must be logged in to save articles');
        setSaving(false);
        return;
      }

      const payload = { 
        article, 
        collectionName: collectionName.trim() 
      };
      console.log('Sending save request:', payload);

      const response = await fetch('/api/articles/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log('Save response:', { status: response.status, data });

      if (response.ok) {
        const newSavedPmids = new Set([...savedPmids, article.pmid]);
        setSavedPmids(newSavedPmids);
        
        // Update collection mapping
        const newPmidToCollections = { ...pmidToCollections };
        if (!newPmidToCollections[article.pmid]) {
          newPmidToCollections[article.pmid] = [];
        }
        if (!newPmidToCollections[article.pmid].includes(collectionName.trim())) {
          newPmidToCollections[article.pmid].push(collectionName.trim());
        }
        setPmidToCollections(newPmidToCollections);
        
        setLastUsedCollection(collectionName.trim());
        localStorage.setItem('lastUsedCollection', collectionName.trim());
        // Refresh saved articles check
        checkSavedArticles();
        // Refresh collections
        fetchCollections();
      } else {
        console.error('Save failed:', data);
        alert(data.error || 'Failed to save article');
      }
    } catch (error) {
      console.error('Error saving article:', error);
      alert('Error saving article. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAllSelected = async (article) => {
    const pmid = article.pmid;
    const selected = selectedCategories[pmid] || [];
    const initialSelected = initialSelectedCategories[pmid] || [];
    
    if (selected.length === 0) {
      alert('Please select at least one category');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('You must be logged in to save articles');
        setSaving(false);
        return;
      }

      // Find categories to add (selected but not in initial)
      const toAdd = selected.filter(cat => !initialSelected.includes(cat));
      
      // Find categories to remove (in initial but not selected)
      const toRemove = initialSelected.filter(cat => !selected.includes(cat));
      
      // Add to new categories
      for (const collectionName of toAdd) {
        await handleSave(article, collectionName);
      }
      
      // Remove from unselected categories
      for (const collectionName of toRemove) {
        const response = await fetch(`/api/articles/remove?pmid=${pmid}&collection=${encodeURIComponent(collectionName)}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          // Update collection mapping
          const newPmidToCollections = { ...pmidToCollections };
          if (newPmidToCollections[pmid]) {
            newPmidToCollections[pmid] = newPmidToCollections[pmid].filter(
              col => col !== collectionName
            );
            // If no collections left, remove from savedPmids
            if (newPmidToCollections[pmid].length === 0) {
              delete newPmidToCollections[pmid];
              const newSavedPmids = new Set(savedPmids);
              newSavedPmids.delete(pmid);
              setSavedPmids(newSavedPmids);
            }
          }
          setPmidToCollections(newPmidToCollections);
        }
      }
      
      // Refresh saved articles check to get updated state
      await checkSavedArticles();
      
      // Close dropdown and reset input
      setShowDropdown(null);
      setInputValues({ ...inputValues, [pmid]: '' });
      // Update initial selection to match current selection
      setInitialSelectedCategories({ ...initialSelectedCategories, [pmid]: [...selected] });
    } catch (error) {
      console.error('Error saving to multiple categories:', error);
      alert('Error saving article. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (pmid) => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/articles/remove?pmid=${pmid}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        // Check if article is still in any collections after removal
        const remainingCollections = (pmidToCollections[pmid] || []).filter(
          col => col !== pmidToCollections[pmid]?.[0] // Remove the first collection (assuming single removal for now)
        );
        
        if (remainingCollections.length === 0) {
          const newSaved = new Set(savedPmids);
          newSaved.delete(pmid);
          setSavedPmids(newSaved);
        }
        
        // Remove from collection mapping
        const newPmidToCollections = { ...pmidToCollections };
        // Remove all collections for this article (since we don't know which one was removed)
        delete newPmidToCollections[pmid];
        setPmidToCollections(newPmidToCollections);
        
        // Update selected categories to remove the article
        const newSelectedCategories = { ...selectedCategories };
        delete newSelectedCategories[pmid];
        setSelectedCategories(newSelectedCategories);
        
        // Refresh saved articles check to get updated collection info
        checkSavedArticles();
      }
    } catch (error) {
      console.error('Error removing article:', error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={styles.spinner}></div>
        <p>Searching...</p>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div style={styles.empty}>
        <p>No results found. Try a different search query.</p>
      </div>
    );
  }

  const renderPagination = () => {
    if (!pagination || pagination.totalPages <= 1 || results.length === 0) return null;

    const { page, totalPages, total } = pagination;
    const pages = [];
    
    // Calculate which page numbers to show
    let startPage = Math.max(1, page - 2);
    let endPage = Math.min(totalPages, page + 2);

    // Adjust if we're near the start or end
    if (endPage - startPage < 4) {
      if (startPage === 1) {
        endPage = Math.min(5, totalPages);
      } else if (endPage === totalPages) {
        startPage = Math.max(1, totalPages - 4);
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return (
      <div style={styles.pagination}>
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          style={{
            ...styles.paginationButton,
            ...(page === 1 ? styles.paginationButtonDisabled : {}),
          }}
          onMouseEnter={(e) => {
            if (page !== 1) {
              e.currentTarget.style.backgroundColor = '#f0f0f0';
            }
          }}
          onMouseLeave={(e) => {
            if (page !== 1) {
              e.currentTarget.style.backgroundColor = 'white';
            }
          }}
        >
          Previous
        </button>
        
        {startPage > 1 && (
          <>
            <button
              onClick={() => onPageChange(1)}
              style={styles.paginationButton}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f0f0f0';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white';
              }}
            >
              1
            </button>
            {startPage > 2 && <span style={styles.paginationEllipsis}>...</span>}
          </>
        )}

        {pages.map((pageNum) => (
          <button
            key={pageNum}
            onClick={() => onPageChange(pageNum)}
            style={{
              ...styles.paginationButton,
              ...(pageNum === page ? styles.paginationButtonActive : {}),
            }}
            onMouseEnter={(e) => {
              if (pageNum !== page) {
                e.currentTarget.style.backgroundColor = '#f0f0f0';
              }
            }}
            onMouseLeave={(e) => {
              if (pageNum !== page) {
                e.currentTarget.style.backgroundColor = 'white';
              }
            }}
          >
            {pageNum}
          </button>
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span style={styles.paginationEllipsis}>...</span>}
            <button
              onClick={() => onPageChange(totalPages)}
              style={styles.paginationButton}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f0f0f0';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white';
              }}
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          style={{
            ...styles.paginationButton,
            ...(page === totalPages ? styles.paginationButtonDisabled : {}),
          }}
          onMouseEnter={(e) => {
            if (page !== totalPages) {
              e.currentTarget.style.backgroundColor = '#f0f0f0';
            }
          }}
          onMouseLeave={(e) => {
            if (page !== totalPages) {
              e.currentTarget.style.backgroundColor = 'white';
            }
          }}
        >
          Next
        </button>
      </div>
    );
  };

  return (
    <div style={styles.results}>
      <p style={styles.count}>
        {pagination 
          ? `Showing ${results.length} of ${pagination.total} result${pagination.total !== 1 ? 's' : ''} (Page ${currentPage} of ${pagination.totalPages})`
          : `${results.length} result(s) found`}
      </p>
      {results.map((article) => {
        const isSaved = savedPmids.has(article.pmid);
        const isHovered = hoveredPmid === article.pmid;
        const isDropdownOpen = showDropdown === article.pmid;
        const inputValue = inputValues[article.pmid] || '';
        const filtered = filteredCollections[article.pmid] || collections;

        return (
          <div
            key={article.pmid}
            style={styles.card}
            onMouseEnter={() => setHoveredPmid(article.pmid)}
            onMouseLeave={() => {
              // Don't close on mouse leave if dropdown is open
              if (!isDropdownOpen) {
                setHoveredPmid(null);
              }
            }}
          >
            <div style={styles.cardHeader}>
              <h3 style={styles.title}>{article.title}</h3>
              <div style={styles.headerActions}>
                <button
                  onClick={() => setModalArticle(article)}
                  style={styles.viewButton}
                  title="View article"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#e0e0e0';
                    e.currentTarget.style.color = '#333';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#f5f5f5';
                    e.currentTarget.style.color = '#666';
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {isHovered && (
                  <div 
                    style={styles.actionButton}
                    ref={(el) => {
                      if (el) dropdownRefs.current[article.pmid] = el;
                    }}
                  >
                    <div style={styles.buttonGroup}>
                    {isSaved && (
                      <button
                        onClick={() => handleRemove(article.pmid)}
                        disabled={saving}
                        style={styles.removeButton}
                        title="Remove from saved articles"
                      >
                        <span style={styles.removeButtonContent}>
                          <span style={styles.trashIcon}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M2 4h12M5 4V2a1 1 0 011-1h4a1 1 0 011 1v2m3 0v10a1 1 0 01-1 1H3a1 1 0 01-1-1V4h14zM6 7v5M10 7v5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </span>
                          {pmidToCollections[article.pmid] && pmidToCollections[article.pmid].length > 0
                            ? pmidToCollections[article.pmid].join(', ')
                            : 'Saved'}
                        </span>
                      </button>
                    )}
                    <div style={styles.addButtonContainer}>
                      <button
                        onClick={(e) => handleAddClick(article, e)}
                        disabled={saving}
                        style={styles.addButton}
                        title="Add to saved articles"
                      >
                        +
                      </button>
                      {isDropdownOpen && (
                        <div style={styles.dropdown} data-dropdown-container onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            id={`collection-input-${article.pmid}`}
                            value={inputValue}
                            onChange={(e) => {
                              const newValue = e.target.value;
                              handleInputChange(article.pmid, newValue);
                            }}
                            onFocus={() => setShowDropdown(article.pmid)}
                            placeholder="Collection name..."
                            style={styles.dropdownInput}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                          />
                          <div style={styles.dropdownList}>
                            {filtered.length > 0 && (
                              filtered.map((collection, index) => {
                                const isSelected = (selectedCategories[article.pmid] || []).includes(collection);
                                return (
                                  <div
                                    key={index}
                                    data-dropdown-item
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      handleToggleCategory(article.pmid, collection, e);
                                    }}
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                    }}
                                    style={{
                                      ...styles.dropdownItem,
                                      ...(isSelected ? styles.dropdownItemSelected : {})
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.backgroundColor = isSelected ? '#e6f2ff' : '#f5f5f5';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.backgroundColor = isSelected ? '#e6f2ff' : 'white';
                                    }}
                                  >
                                    <span style={styles.checkboxContainer}>
                                      {isSelected && (
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={styles.checkmark}>
                                          <path d="M13.5 4L6 11.5L2.5 8" stroke="#0070f3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                        </svg>
                                      )}
                                      {!isSelected && (
                                        <div style={styles.checkboxEmpty}></div>
                                      )}
                                    </span>
                                    <span>{collection}</span>
                                  </div>
                                );
                              })
                            )}
                            {inputValue.trim() && 
                             !collections.some((col) => col.toLowerCase() === inputValue.trim().toLowerCase()) && (
                              <div
                                data-dropdown-item
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  await handleAddNewCollection(article, inputValue.trim());
                                }}
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                }}
                                style={styles.addNewItem}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.backgroundColor = '#f0f7ff';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.backgroundColor = 'white';
                                }}
                              >
                                <span style={styles.addIcon}>+</span>
                                <span>Add "{inputValue.trim()}"</span>
                              </div>
                            )}
                            {filtered.length === 0 && (!inputValue.trim() || collections.some((col) => col.toLowerCase() === inputValue.trim().toLowerCase())) && (
                              <div style={styles.dropdownItem}>
                                No collections found
                              </div>
                            )}
                          </div>
                          <div style={styles.dropdownActions} onMouseDown={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => {
                                console.log('Cancel button clicked');
                                e.stopPropagation();
                                setShowDropdown(null);
                              }}
                              style={styles.cancelButton}
                            >
                              Cancel
                            </button>
                            <button
                              onClick={(e) => {
                                console.log('Save button clicked');
                                e.stopPropagation();
                                handleSaveAllSelected(article);
                              }}
                              disabled={saving || (selectedCategories[article.pmid] || []).length === 0}
                              style={styles.saveButton}
                            >
                              {saving ? 'Saving...' : `Save (${(selectedCategories[article.pmid] || []).length})`}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div style={styles.meta}>
              <span style={styles.authors}>{article.authors}</span>
              <span style={styles.separator}>•</span>
              <span style={styles.journal}>{article.journal}</span>
              <span style={styles.separator}>•</span>
              <span style={styles.year}>{article.year}</span>
            </div>
            {article.abstract && (
              <p style={styles.abstract}>
                {article.abstract.length > 300
                  ? `${article.abstract.substring(0, 300)}...`
                  : article.abstract}
              </p>
            )}
            {article.doi && (
              <a
                href={`https://doi.org/${article.doi}`}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.doi}
              >
                DOI: {article.doi}
              </a>
            )}
          </div>
        );
      })}
      {renderPagination()}
      <ArticleModal
        isOpen={!!modalArticle}
        onClose={() => setModalArticle(null)}
        article={modalArticle}
      />
    </div>
  );
}

const styles = {
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    color: '#666',
  },
  spinner: {
    border: '4px solid #f3f3f3',
    borderTop: '4px solid #0070f3',
    borderRadius: '50%',
    width: '40px',
    height: '40px',
    animation: 'spin 1s linear infinite',
    marginBottom: '16px',
  },
  empty: {
    textAlign: 'center',
    padding: '40px',
    color: '#666',
    fontSize: '16px',
  },
  results: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  count: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '16px',
  },
  card: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
    transition: 'box-shadow 0.2s',
    position: 'relative',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    position: 'relative',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexShrink: 0,
    marginLeft: '16px',
  },
  viewButton: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#f5f5f5',
    color: '#666',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
    padding: 0,
  },
  actionButton: {
    flexShrink: 0,
    position: 'relative',
  },
  buttonGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  addButtonContainer: {
    position: 'relative',
  },
  addButton: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#0070f3',
    color: 'white',
    border: 'none',
    fontSize: '24px',
    fontWeight: 'bold',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(0, 112, 243, 0.3)',
    transition: 'all 0.2s',
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: '8px',
    backgroundColor: 'white',
    borderRadius: '8px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
    minWidth: '300px',
    zIndex: 1000,
    border: '1px solid #ddd',
  },
  dropdownInput: {
    width: '100%',
    padding: '12px',
    fontSize: '14px',
    border: 'none',
    borderBottom: '1px solid #f0f0f0',
    borderRadius: '8px 8px 0 0',
    outline: 'none',
    boxSizing: 'border-box',
  },
  dropdownList: {
    maxHeight: '200px',
    overflowY: 'auto',
  },
  dropdownItem: {
    padding: '12px',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#333',
    borderBottom: '1px solid #f0f0f0',
    transition: 'background-color 0.2s',
    backgroundColor: 'white',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  dropdownItemSelected: {
    backgroundColor: '#e6f2ff',
  },
  checkboxContainer: {
    width: '16px',
    height: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkmark: {
    width: '16px',
    height: '16px',
  },
  checkboxEmpty: {
    width: '16px',
    height: '16px',
    border: '2px solid #ddd',
    borderRadius: '3px',
    backgroundColor: 'white',
  },
  addNewItem: {
    padding: '12px',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#0070f3',
    borderBottom: '1px solid #f0f0f0',
    transition: 'background-color 0.2s',
    backgroundColor: 'white',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: '500',
  },
  addIcon: {
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    backgroundColor: '#0070f3',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '16px',
    fontWeight: 'bold',
    flexShrink: 0,
  },
  dropdownActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px',
    padding: '12px',
    borderTop: '1px solid #f0f0f0',
  },
  cancelButton: {
    padding: '6px 12px',
    fontSize: '12px',
    backgroundColor: '#f5f5f5',
    color: '#333',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  saveButton: {
    padding: '6px 12px',
    fontSize: '12px',
    backgroundColor: '#0070f3',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  removeButton: {
    padding: '8px 16px',
    borderRadius: '4px',
    backgroundColor: '#dc3545',
    color: 'white',
    border: 'none',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(220, 53, 69, 0.3)',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  removeButtonContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  trashIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
  },
  title: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '12px',
    lineHeight: '1.4',
    flex: 1,
  },
  meta: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '12px',
    fontSize: '14px',
    color: '#666',
  },
  authors: {
    fontWeight: '500',
  },
  journal: {
    fontStyle: 'italic',
  },
  year: {},
  separator: {
    color: '#ccc',
  },
  abstract: {
    fontSize: '14px',
    color: '#555',
    lineHeight: '1.6',
    marginBottom: '12px',
  },
  doi: {
    fontSize: '14px',
    color: '#0070f3',
    textDecoration: 'none',
  },
  pagination: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
    marginTop: '32px',
    paddingTop: '24px',
    borderTop: '1px solid #e0e0e0',
    flexWrap: 'wrap',
  },
  paginationButton: {
    padding: '8px 12px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#333',
    backgroundColor: 'white',
    border: '1px solid #ddd',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    minWidth: '40px',
  },
  paginationButtonActive: {
    backgroundColor: '#0070f3',
    color: 'white',
    borderColor: '#0070f3',
  },
  paginationButtonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  paginationEllipsis: {
    padding: '8px 4px',
    color: '#666',
  },
};

