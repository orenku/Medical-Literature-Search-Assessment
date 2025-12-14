'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import ArticleModal from '@/components/ArticleModal';

export default function MyArticlesPage() {
  const router = useRouter();
  const [articles, setArticles] = useState([]);
  const [allArticles, setAllArticles] = useState([]); // Store all articles for filtering
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(''); // Empty string means "All"
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(false);
  const [pmidToCollections, setPmidToCollections] = useState({}); // Map of pmid to array of collection names
  const [hoveredPmid, setHoveredPmid] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showDropdown, setShowDropdown] = useState(null); // pmid of article with open dropdown
  const [inputValues, setInputValues] = useState({}); // Store input value per article
  const [filteredCollections, setFilteredCollections] = useState({});
  const [selectedCategories, setSelectedCategories] = useState({}); // Map of pmid to array of selected category names
  const [initialSelectedCategories, setInitialSelectedCategories] = useState({}); // Store initial selection when dropdown opens
  const [modalArticle, setModalArticle] = useState(null); // Article to show in modal
  const dropdownRefs = useRef({});

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/');
    } else {
      fetchSavedArticles();
      fetchCollections();
    }
  }, [router]);

  useEffect(() => {
    // Filter articles based on selected collection
    if (selectedCollection === '') {
      setArticles(allArticles);
    } else {
      setArticles(allArticles.filter(article => 
        article.categories && article.categories.includes(selectedCollection)
      ));
    }
  }, [selectedCollection, allArticles]);

  useEffect(() => {
    // Build pmidToCollections map from allArticles using categories array
    const mapping = {};
    allArticles.forEach((article) => {
      const pmid = article.pmid;
      if (article.categories && Array.isArray(article.categories)) {
        mapping[pmid] = [...article.categories];
      } else {
        mapping[pmid] = [];
      }
    });
    setPmidToCollections(mapping);
  }, [allArticles]);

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
        const exactMatch = collections.some(
          (col) => col.toLowerCase() === inputValue.toLowerCase()
        );
        if (!exactMatch && filtered.length === 0) {
          setFilteredCollections(prev => ({ ...prev, [showDropdown]: [] })); // No results, but allow "Add"
        } else {
          setFilteredCollections(prev => ({ ...prev, [showDropdown]: filtered }));
        }
      } else {
        setFilteredCollections(prev => ({ ...prev, [showDropdown]: collections }));
      }
    }
  }, [inputValues, collections, showDropdown]);

  const fetchSavedArticles = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/articles/saved', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAllArticles(data.articles || []);
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        router.push('/');
      }
    } catch (error) {
      console.error('Error fetching saved articles:', error);
    } finally {
      setLoading(false);
    }
  };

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
    }
  };

  const handleAddClick = (article, event) => {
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
    event.stopPropagation();
    event.preventDefault();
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
  };

  const handleAddNewCollection = async (article, collectionName) => {
    const pmid = article.pmid;
    const trimmedName = collectionName.trim();
    if (!trimmedName) return;

    // Add the new collection to selected categories
    const currentSelected = selectedCategories[pmid] || [];
    if (!currentSelected.includes(trimmedName)) {
      setSelectedCategories({
        ...selectedCategories,
        [pmid]: [...currentSelected, trimmedName]
      });
    }
    
    // Automatically save the article to the new collection
    await handleSave(article, trimmedName);
    setShowDropdown(null); // Close dropdown after adding new collection
    setInputValues({ ...inputValues, [pmid]: '' }); // Clear input
  };

  const handleSave = async (article, collectionName) => {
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

      const response = await fetch('/api/articles/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          article, 
          collectionName: collectionName.trim() 
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Update collection mapping
        const newPmidToCollections = { ...pmidToCollections };
        if (!newPmidToCollections[article.pmid]) {
          newPmidToCollections[article.pmid] = [];
        }
        if (!newPmidToCollections[article.pmid].includes(collectionName.trim())) {
          newPmidToCollections[article.pmid].push(collectionName.trim());
        }
        setPmidToCollections(newPmidToCollections);
        
        // Refresh saved articles and collections
        await fetchSavedArticles();
        fetchCollections();
      } else {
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
          }
          setPmidToCollections(newPmidToCollections);
        }
      }
      
      // Refresh saved articles to get updated state
      await fetchSavedArticles();
      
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

  const handleRemove = async (pmid, collectionName) => {
    setRemoving(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/articles/remove?pmid=${pmid}&collection=${encodeURIComponent(collectionName)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        // Update local state - find article and remove category from its categories array
        const updatedAllArticles = allArticles.map((article) => {
          if (article.pmid === pmid) {
            const updatedCategories = (article.categories || []).filter(
              (cat) => cat !== collectionName
            );
            // If no categories left, don't include this article
            if (updatedCategories.length === 0) {
              return null;
            }
            return {
              ...article,
              categories: updatedCategories,
            };
          }
          return article;
        }).filter(Boolean); // Remove null entries
        
        setAllArticles(updatedAllArticles);
        
        // Update collection mapping
        const newPmidToCollections = { ...pmidToCollections };
        if (newPmidToCollections[pmid]) {
          newPmidToCollections[pmid] = newPmidToCollections[pmid].filter(
            (col) => col !== collectionName
          );
          if (newPmidToCollections[pmid].length === 0) {
            delete newPmidToCollections[pmid];
          }
        }
        setPmidToCollections(newPmidToCollections);
        
        // Update selected categories if dropdown is open for this article
        if (showDropdown === pmid) {
          setSelectedCategories(prev => ({
            ...prev,
            [pmid]: (prev[pmid] || []).filter(cat => cat !== collectionName)
          }));
        }
        
        // If filtering by collection and no articles left in that collection, reset filter
        if (selectedCollection && updatedAllArticles.filter(a => 
          a.categories && a.categories.includes(selectedCollection)
        ).length === 0) {
          setSelectedCollection('');
        }
        
        // Refresh collections in case a collection becomes empty
        fetchCollections();
      }
    } catch (error) {
      console.error('Error removing article:', error);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div style={styles.container}>
      <Navigation />
      <div style={styles.content}>
        <h1 style={styles.title}>My Articles</h1>
        <p style={styles.subtitle}>
          {allArticles.length > 0
            ? selectedCollection
              ? `Showing ${articles.length} of ${allArticles.length} saved article${allArticles.length !== 1 ? 's' : ''} in "${selectedCollection}".`
              : `You have ${allArticles.length} saved article${allArticles.length !== 1 ? 's' : ''}.`
            : 'Your saved articles will appear here.'}
        </p>

        {!loading && allArticles.length > 0 && (
          <div style={styles.filterContainer}>
            <label htmlFor="collection-filter" style={styles.filterLabel}>
              Filter by collection:
            </label>
            <select
              id="collection-filter"
              value={selectedCollection}
              onChange={(e) => setSelectedCollection(e.target.value)}
              style={styles.filterSelect}
            >
              <option value="">All Articles</option>
              {collections.map((collection, index) => (
                <option key={index} value={collection}>
                  {collection}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading ? (
          <div style={styles.loading}>
            <div style={styles.spinner}></div>
            <p>Loading...</p>
          </div>
        ) : articles.length === 0 ? (
          <div style={styles.emptyState}>
            <p>No articles saved yet.</p>
            <p style={styles.emptySubtext}>
              Search for articles and click the '+' button to save them.
            </p>
          </div>
        ) : (
          <div style={styles.articlesList}>
            {articles.map((article, index) => {
              const isHovered = hoveredPmid === article.pmid;
              const isDropdownOpen = showDropdown === article.pmid;
              const inputValue = inputValues[article.pmid] || '';
              const filtered = filteredCollections[article.pmid] || collections;
              const currentSelectedCategories = selectedCategories[article.pmid] || [];
              const articleCollections = pmidToCollections[article.pmid] || [];

              return (
                <div
                  key={`${article.pmid}-${index}`}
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
                    <h3 style={styles.articleTitle}>{article.title}</h3>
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
                        {articleCollections.length > 0 && (
                          <div style={styles.buttonGroup}>
                            {articleCollections.map((collectionName) => (
                              <button
                                key={collectionName}
                                onClick={() => handleRemove(article.pmid, collectionName)}
                                disabled={removing || saving}
                                style={styles.removeButton}
                                title={`Remove from ${collectionName}`}
                              >
                                <span style={styles.removeButtonContent}>
                                  <span style={styles.trashIcon}>
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                      <path d="M2 4h12M5 4V2a1 1 0 011-1h4a1 1 0 011 1v2m3 0v10a1 1 0 01-1 1H3a1 1 0 01-1-1V4h14zM6 7v5M10 7v5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  </span>
                                  {collectionName}
                                </span>
                              </button>
                            ))}
                            <button
                              onClick={(e) => handleAddClick(article, e)}
                              disabled={saving}
                              style={styles.addButton}
                              title="Add to saved articles"
                            >
                              +
                            </button>
                          </div>
                        )}
                        {articleCollections.length === 0 && (
                          <div style={styles.addButtonContainer}>
                            <button
                              onClick={(e) => handleAddClick(article, e)}
                              disabled={saving}
                              style={styles.addButton}
                              title="Add to saved articles"
                            >
                              +
                            </button>
                          </div>
                        )}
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
                              onMouseDown={(e) => e.stopPropagation()}
                            />
                            <div style={styles.dropdownList}>
                              {filtered.length > 0 && (
                                filtered.map((collection, idx) => {
                                  const isSelected = currentSelectedCategories.includes(collection);
                                  return (
                                    <div
                                      key={idx}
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
                                        {isSelected ? (
                                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={styles.checkmark}>
                                            <path d="M13.5 4L6 11.5L2.5 8" stroke="#0070f3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                          </svg>
                                        ) : (
                                          <span style={styles.checkboxEmpty}></span>
                                        )}
                                      </span>
                                      {collection}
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
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowDropdown(null);
                                }}
                                style={styles.cancelButton}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSaveAllSelected(article);
                                }}
                                disabled={saving || currentSelectedCategories.length === 0}
                                style={styles.saveButton}
                              >
                                {saving ? 'Saving...' : `Save (${currentSelectedCategories.length})`}
                              </button>
                            </div>
                          </div>
                        )}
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
          </div>
        )}
        <ArticleModal
          isOpen={!!modalArticle}
          onClose={() => setModalArticle(null)}
          article={modalArticle}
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
  content: {
    flex: 1,
    overflowY: 'auto',
    padding: '40px 20px',
    maxWidth: '1200px',
    width: '100%',
    margin: '0 auto',
  },
  title: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '18px',
    color: '#666',
    marginBottom: '40px',
  },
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
  emptyState: {
    backgroundColor: 'white',
    padding: '60px',
    borderRadius: '8px',
    textAlign: 'center',
    color: '#999',
    fontSize: '16px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  emptySubtext: {
    marginTop: '12px',
    fontSize: '14px',
    color: '#bbb',
  },
  articlesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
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
    marginBottom: '12px',
    position: 'relative',
  },
  articleTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
    margin: 0,
    lineHeight: '1.4',
    flex: 1,
    marginRight: '16px',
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
    flexWrap: 'wrap',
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
    fontWeight: '500',
    color: '#0070f3',
  },
  checkboxContainer: {
    width: '20px',
    height: '20px',
    border: '1.5px solid #ccc',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkmark: {
    stroke: '#0070f3',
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
  filterContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '24px',
    padding: '16px',
    backgroundColor: 'white',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  filterLabel: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#333',
  },
  filterSelect: {
    padding: '8px 12px',
    fontSize: '14px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    outline: 'none',
    cursor: 'pointer',
    backgroundColor: 'white',
    minWidth: '200px',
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
    flexShrink: 0,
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
};

