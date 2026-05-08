import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Newspaper, Search, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import './NewsFeed.css';

const CACHE_KEY = 'aeronews_cache';
const CACHE_TIME_MS = 15 * 60 * 1000; // 15 minutes

const NewsFeed = ({ onNewsUpdate }) => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchNews = async (forceRefresh = false) => {
    try {
      if (forceRefresh) setIsRefreshing(true);
      else setLoading(true);
      setError(null);

      // Check cache first
      if (!forceRefresh) {
        const cachedStr = localStorage.getItem(CACHE_KEY);
        if (cachedStr) {
          try {
            const cachedData = JSON.parse(cachedStr);
            const now = new Date().getTime();
            if (now - cachedData.timestamp < CACHE_TIME_MS) {
              setArticles(cachedData.articles);
              if (onNewsUpdate) onNewsUpdate(cachedData.articles);
              setLoading(false);
              return;
            }
          } catch (e) {
            console.error('Cache parse error', e);
          }
        }
      }

      // If no cache or forced, fetch fresh data
      // Using Spaceflight News API as reliable CORS-free fallback
      const url = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=15';
      const res = await axios.get(url);
      
      const fetchedArticles = res.data.results.map((item) => ({
        id: item.id,
        title: item.title,
        source: item.news_site,
        author: item.news_site, // fallback
        date: item.published_at,
        image: item.image_url,
        description: item.summary,
        url: item.url,
      }));

      // Update Cache
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          timestamp: new Date().getTime(),
          articles: fetchedArticles,
        })
      );

      setArticles(fetchedArticles);
      if (onNewsUpdate) onNewsUpdate(fetchedArticles);
    } catch (err) {
      console.error('Error fetching news:', err);
      setError('Failed to fetch latest news.');
      toast.error('Failed to update news feed');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredAndSortedArticles = useMemo(() => {
    let result = [...articles];

    // Search filter
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(
        (a) =>
          a.title.toLowerCase().includes(lowerSearch) ||
          a.description.toLowerCase().includes(lowerSearch) ||
          a.source.toLowerCase().includes(lowerSearch)
      );
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === 'date-desc') {
        return new Date(b.date) - new Date(a.date);
      } else if (sortBy === 'date-asc') {
        return new Date(a.date) - new Date(b.date);
      } else if (sortBy === 'source') {
        return a.source.localeCompare(b.source);
      }
      return 0;
    });

    return result.slice(0, 10); // Show max 10 articles
  }, [articles, searchTerm, sortBy]);

  return (
    <div className="news-container animate-fade-in">
      <div className="news-header">
        <h2>
          <Newspaper className="brand-icon" /> Latest AeroNews
        </h2>
        <div className="news-controls">
          <div className="search-box">
            <Search className="search-icon" size={16} />
            <input
              type="text"
              placeholder="Search articles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="source">Sort by Source</option>
          </select>
          <button
            className="refresh-btn"
            onClick={() => fetchNews(true)}
            disabled={isRefreshing || loading}
          >
            <RefreshCw size={16} className={isRefreshing ? 'spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="news-grid">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton-card"></div>
          ))}
        </div>
      ) : error ? (
        <div className="error-state">
          <AlertCircle size={48} color="var(--accent-primary)" />
          <p>{error}</p>
          <button className="refresh-btn" onClick={() => fetchNews(true)}>
            Try Again
          </button>
        </div>
      ) : filteredAndSortedArticles.length === 0 ? (
        <div className="error-state">
          <p>No articles found matching "{searchTerm}".</p>
        </div>
      ) : (
        <div className="news-grid">
          {filteredAndSortedArticles.map((article) => (
            <div key={article.id || article.url} className="news-card">
              <img
                src={article.image || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600&auto=format&fit=crop'}
                alt={article.title}
                className="news-image"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600&auto=format&fit=crop';
                }}
              />
              <div className="news-content">
                <span className="news-source">{article.source}</span>
                <h3 className="news-title">{article.title}</h3>
                <p className="news-desc">{article.description}</p>
                <div className="news-footer">
                  <span className="news-date">
                    {format(new Date(article.date), 'MMM dd, yyyy')}
                  </span>
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="read-more"
                  >
                    Read More <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NewsFeed;
