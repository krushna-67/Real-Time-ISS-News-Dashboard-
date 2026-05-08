import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Activity, PieChart as PieChartIcon } from 'lucide-react';
import './DashboardCharts.css';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const DashboardCharts = ({ speedHistory, newsData }) => {
  // Process news data for the Pie Chart
  const newsDistribution = useMemo(() => {
    if (!newsData || newsData.length === 0) return [];
    
    const sourceCount = {};
    newsData.forEach(article => {
      const source = article.source || 'Unknown';
      sourceCount[source] = (sourceCount[source] || 0) + 1;
    });

    return Object.keys(sourceCount).map(key => ({
      name: key,
      value: sourceCount[key]
    })).sort((a, b) => b.value - a.value); // Sort by highest
  }, [newsData]);

  return (
    <div className="charts-container animate-fade-in">
      {/* ISS Speed Line Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <h3><Activity size={18} className="brand-icon" /> ISS Speed Trend</h3>
          <p>Live speed variations over the last 30 measurements (km/h)</p>
        </div>
        <div className="chart-wrapper">
          {speedHistory.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={speedHistory} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis 
                  dataKey="time" 
                  stroke="var(--text-muted)" 
                  fontSize={12}
                  tickMargin={10}
                />
                <YAxis 
                  domain={['auto', 'auto']} 
                  stroke="var(--text-muted)" 
                  fontSize={12}
                  tickFormatter={(val) => `${val}`}
                />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  itemStyle={{ color: 'var(--accent-primary)' }}
                  formatter={(value) => [`${value} km/h`, 'Speed']}
                />
                <Line 
                  type="monotone" 
                  dataKey="speed" 
                  stroke="var(--accent-primary)" 
                  strokeWidth={3}
                  dot={{ r: 3, fill: 'var(--bg-card)', strokeWidth: 2 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  animationDuration={500}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              Waiting for more data points...
            </div>
          )}
        </div>
      </div>

      {/* News Distribution Pie Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <h3><PieChartIcon size={18} className="brand-icon" /> News Distribution</h3>
          <p>Articles by Source/Category</p>
        </div>
        <div className="chart-wrapper">
          {newsDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={newsDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {newsDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
                <Legend 
                  wrapperStyle={{ color: 'var(--text-primary)', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No news data available.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardCharts;
