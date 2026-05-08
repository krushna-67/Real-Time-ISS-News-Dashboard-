import React from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTheme } from './context/ThemeContext';
import { Moon, Sun, LayoutDashboard } from 'lucide-react';
import './App.css';

import ISSTracker from './components/ISSTracker/ISSTracker';
import NewsFeed from './components/News/NewsFeed';
import DashboardCharts from './components/Charts/DashboardCharts';
import AIChatbot from './components/Chatbot/AIChatbot';

function App() {
  const { isDark, toggleTheme } = useTheme();
  const [speedHistory, setSpeedHistory] = React.useState([]);
  const [newsData, setNewsData] = React.useState([]);

  const handleSpeedUpdate = React.useCallback((speed, timestamp) => {
    setSpeedHistory((prev) => {
      const timeStr = new Date(timestamp * 1000).toLocaleTimeString();
      const updated = [...prev, { time: timeStr, speed: Math.round(speed) }];
      if (updated.length > 30) return updated.slice(updated.length - 30);
      return updated;
    });
  }, []);

  const handleNewsUpdate = React.useCallback((articles) => {
    setNewsData(articles);
  }, []);

  return (
    <div className="app-container">
      <header className="navbar">
        <div className="navbar-brand">
          <LayoutDashboard className="brand-icon" />
          <h1>AeroNews Dashboard</h1>
        </div>
        <button onClick={toggleTheme} className="theme-toggle" aria-label="Toggle Theme">
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>

      <main className="main-content">
        <div className="dashboard-grid">
          <div className="col-iss" style={{ gridColumn: 'span 12' }}>
            <ISSTracker onSpeedUpdate={handleSpeedUpdate} />
          </div>
          <div className="col-charts" style={{ gridColumn: 'span 12', marginTop: '2rem' }}>
            <DashboardCharts speedHistory={speedHistory} newsData={newsData} />
          </div>
          <div className="col-news" style={{ gridColumn: 'span 12', marginTop: '2rem' }}>
            <NewsFeed onNewsUpdate={handleNewsUpdate} />
          </div>
        </div>
      </main>

      <AIChatbot dashboardContext={{ speedHistory, newsData }} />

      <ToastContainer 
        position="bottom-right" 
        theme={isDark ? 'dark' : 'light'} 
      />
    </div>
  );
}

export default App;
