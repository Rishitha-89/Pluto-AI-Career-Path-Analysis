import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    LineChart, Line, AreaChart, Area, BarChart, Bar, 
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    PieChart, Pie, Cell
} from 'recharts';
import { careerAPI } from '../services/api';

// ============================================================
// ICONS
// ============================================================

const Icons = {
    back: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>,
    refresh: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>,
    github: (className) => <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" /></svg>,
    stackoverflow: (className) => <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M15.725 0l-1.72 1.277 6.39 8.588 1.72-1.277L15.725 0zm-3.94 3.418l-1.369 1.644 8.225 6.85 1.369-1.644-8.225-6.85zm-3.15 4.465l-.905 1.94 9.702 4.517.904-1.94-9.701-4.517zm-1.85 4.86l-.44 2.093 10.473 2.201.44-2.092-10.473-2.203zM1.89 15.47V24h19.19v-8.53h-2.133v6.397H4.021v-6.396H1.89zm4.265 2.133v2.13h10.66v-2.13H6.154z"/></svg>,
    alert: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>,
    chart: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
    trending: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>,
    trendingDown: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" /></svg>,
    fire: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" /></svg>,
    globe: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>,
    building: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
    users: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
    star: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>,
    sparkles: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>,
    code: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>,
    warning: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
    check: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>,
    info: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    external: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>,
    clock: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
};

// Chart colors
const CHART_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

// Animation variants
const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.08, delayChildren: 0.1 }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
    }
};

const pulseVariants = {
    pulse: {
        scale: [1, 1.05, 1],
        opacity: [0.7, 1, 0.7],
        transition: { duration: 2, repeat: Infinity }
    }
};

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function MarketObservatory({ onBack, userSkills = [] }) {
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [data, setData] = useState(null);
    const [lastUpdate, setLastUpdate] = useState(null);
    const [autoRefresh, setAutoRefresh] = useState(false);
    const refreshIntervalRef = useRef(null);

    // Fetch observability data
    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            
            const skills = userSkills.length > 0 ? userSkills : [];
            const result = await careerAPI.getObservabilityData(skills);
            
            if (result.success) {
                setData(result);
                setLastUpdate(new Date());
            } else {
                setError(result.error || 'Failed to fetch market data');
            }
        } catch (err) {
            setError(err.message || 'Network error');
        } finally {
            setLoading(false);
        }
    }, [userSkills]);

    // Initial fetch
    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Auto-refresh handler
    useEffect(() => {
        if (autoRefresh) {
            refreshIntervalRef.current = setInterval(fetchData, 60000); // 1 minute
        } else {
            if (refreshIntervalRef.current) {
                clearInterval(refreshIntervalRef.current);
            }
        }
        return () => {
            if (refreshIntervalRef.current) {
                clearInterval(refreshIntervalRef.current);
            }
        };
    }, [autoRefresh, fetchData]);

    const tabs = [
        { id: 'overview', label: 'Overview', icon: Icons.chart },
        { id: 'alerts', label: 'Alerts', icon: Icons.alert },
        { id: 'github', label: 'GitHub', icon: Icons.github },
        { id: 'stackoverflow', label: 'Stack Overflow', icon: Icons.stackoverflow },
        { id: 'market', label: 'Job Market', icon: Icons.globe },
    ];

    // Loading state
    if (loading && !data) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center">
                <motion.div 
                    className="text-center"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                >
                    <div className="relative w-24 h-24 mx-auto mb-6">
                        <motion.div 
                            className="absolute inset-0 border-4 border-indigo-500/30 rounded-full"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                        />
                        <motion.div 
                            className="absolute inset-2 border-4 border-t-indigo-400 border-r-transparent border-b-transparent border-l-transparent rounded-full"
                            animate={{ rotate: -360 }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                            {Icons.globe('w-8 h-8 text-indigo-400')}
                        </div>
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">Scanning Market Data</h3>
                    <p className="text-gray-400 text-sm">Analyzing GitHub, Stack Overflow, and job markets...</p>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={onBack}
                                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                            >
                                {Icons.back('w-5 h-5 text-gray-400')}
                            </button>
                            <div>
                                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                                    {Icons.globe('w-6 h-6 text-indigo-400')}
                                    Market Observatory
                                </h1>
                                <p className="text-sm text-gray-500">Real-time tech market intelligence</p>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                            {/* Live indicator */}
                            <motion.div 
                                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20"
                                variants={pulseVariants}
                                animate="pulse"
                            >
                                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                <span className="text-xs font-medium text-emerald-400">LIVE</span>
                            </motion.div>
                            
                            {/* Auto-refresh toggle */}
                            <button
                                onClick={() => setAutoRefresh(!autoRefresh)}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                                    autoRefresh 
                                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' 
                                        : 'bg-white/5 text-gray-400 hover:bg-white/10'
                                }`}
                            >
                                {Icons.refresh('w-4 h-4')}
                                <span className="hidden sm:inline">{autoRefresh ? 'Auto' : 'Manual'}</span>
                            </button>
                            
                            {/* Manual refresh */}
                            <button
                                onClick={fetchData}
                                disabled={loading}
                                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors disabled:opacity-50"
                            >
                                <motion.div
                                    animate={loading ? { rotate: 360 } : {}}
                                    transition={{ duration: 1, repeat: loading ? Infinity : 0, ease: 'linear' }}
                                >
                                    {Icons.refresh('w-5 h-5 text-gray-400')}
                                </motion.div>
                            </button>
                        </div>
                    </div>
                    
                    {/* Tabs */}
                    <div className="flex gap-1 mt-4 -mb-px overflow-x-auto scrollbar-hide">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-all ${
                                    activeTab === tab.id
                                        ? 'bg-white/10 text-white border-b-2 border-indigo-400'
                                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                {tab.icon('w-4 h-4')}
                                <span className="hidden sm:inline">{tab.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
                {error && (
                    <motion.div 
                        className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <div className="flex items-center gap-3">
                            {Icons.warning('w-5 h-5 text-red-400')}
                            <p className="text-red-300">{error}</p>
                            <button 
                                onClick={fetchData}
                                className="ml-auto px-3 py-1 rounded-lg bg-red-500/20 text-red-300 text-sm hover:bg-red-500/30"
                            >
                                Retry
                            </button>
                        </div>
                    </motion.div>
                )}

                <AnimatePresence mode="wait">
                    {activeTab === 'overview' && <OverviewTab data={data} />}
                    {activeTab === 'alerts' && <AlertsTab data={data} userSkills={userSkills} />}
                    {activeTab === 'github' && <GitHubTab data={data} />}
                    {activeTab === 'stackoverflow' && <StackOverflowTab data={data} />}
                    {activeTab === 'market' && <MarketTab data={data} />}
                </AnimatePresence>

                {/* Last update */}
                {lastUpdate && (
                    <div className="mt-6 text-center">
                        <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                            {Icons.clock('w-3 h-3')}
                            Last updated: {lastUpdate.toLocaleTimeString()}
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}

// ============================================================
// TAB COMPONENTS
// ============================================================

function OverviewTab({ data }) {
    if (!data) return null;

    const alerts = data.market_alerts?.alerts || [];
    const githubMomentum = data.github_trends?.momentum_scores || [];
    const demandCurves = data.demand_curves?.curves || {};
    const marketOutlook = data.layoff_data?.market_outlook || {};

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
        >
            {/* Key Metrics Row */}
            <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                    icon={Icons.trending}
                    label="Market Outlook"
                    value={marketOutlook.label || 'Stable'}
                    subValue={`Score: ${marketOutlook.score || 50}/100`}
                    color={marketOutlook.score >= 50 ? 'emerald' : 'amber'}
                />
                <MetricCard
                    icon={Icons.fire}
                    label="Hot Technologies"
                    value={data.github_trends?.emerging_technologies?.filter(t => t.trending).length || 0}
                    subValue="Emerging trends"
                    color="orange"
                />
                <MetricCard
                    icon={Icons.alert}
                    label="Active Alerts"
                    value={alerts.length}
                    subValue={`${alerts.filter(a => a.severity === 'warning').length} warnings`}
                    color="indigo"
                />
                <MetricCard
                    icon={Icons.github}
                    label="GitHub Repos"
                    value={data.github_trends?.trending_repos?.daily?.length || 0}
                    subValue="Trending today"
                    color="purple"
                />
            </motion.div>

            {/* Alerts Preview */}
            {alerts.length > 0 && (
                <motion.div variants={itemVariants}>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            {Icons.alert('w-5 h-5 text-amber-400')}
                            Latest Alerts
                        </h3>
                    </div>
                    <div className="grid md:grid-cols-2 gap-3">
                        {alerts.slice(0, 4).map((alert, i) => (
                            <AlertCard key={i} alert={alert} compact />
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Demand Curves Chart */}
            <motion.div variants={itemVariants}>
                <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        {Icons.chart('w-5 h-5 text-indigo-400')}
                        Skill Demand Trends (6 Months)
                    </h3>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={formatDemandData(demandCurves)}>
                                <defs>
                                    {Object.keys(demandCurves).map((skill, i) => (
                                        <linearGradient key={skill} id={`gradient-${skill}`} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor={CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0}/>
                                        </linearGradient>
                                    ))}
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                <XAxis dataKey="month" stroke="#9CA3AF" fontSize={12} />
                                <YAxis stroke="#9CA3AF" fontSize={12} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                {Object.keys(demandCurves).map((skill, i) => (
                                    <Area
                                        key={skill}
                                        type="monotone"
                                        dataKey={skill}
                                        stroke={CHART_COLORS[i % CHART_COLORS.length]}
                                        fill={`url(#gradient-${skill})`}
                                        strokeWidth={2}
                                    />
                                ))}
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </motion.div>

            {/* Language Momentum */}
            {githubMomentum.length > 0 && (
                <motion.div variants={itemVariants}>
                    <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                            {Icons.trending('w-5 h-5 text-emerald-400')}
                            Language Momentum (This Week)
                        </h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={githubMomentum.slice(0, 8)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                    <XAxis type="number" stroke="#9CA3AF" fontSize={12} />
                                    <YAxis 
                                        dataKey="language" 
                                        type="category" 
                                        stroke="#9CA3AF" 
                                        fontSize={12}
                                        width={100}
                                        tickFormatter={(v) => v.charAt(0).toUpperCase() + v.slice(1)}
                                    />
                                    <Tooltip content={<MomentumTooltip />} />
                                    <Bar 
                                        dataKey="momentum" 
                                        fill="#6366f1"
                                        radius={[0, 4, 4, 0]}
                                    >
                                        {githubMomentum.slice(0, 8).map((entry, index) => (
                                            <Cell 
                                                key={`cell-${index}`} 
                                                fill={entry.momentum > 0 ? '#22c55e' : '#ef4444'} 
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </motion.div>
            )}
        </motion.div>
    );
}

function AlertsTab({ data, userSkills }) {
    const alerts = data?.market_alerts?.alerts || [];

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-4"
        >
            <motion.div variants={itemVariants} className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">
                    Market Alerts ({alerts.length})
                </h2>
                {userSkills.length > 0 && (
                    <span className="text-sm text-gray-400">
                        Filtered for: {userSkills.join(', ')}
                    </span>
                )}
            </motion.div>

            {alerts.length === 0 ? (
                <motion.div variants={itemVariants} className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/10 flex items-center justify-center">
                        {Icons.check('w-8 h-8 text-emerald-400')}
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">All Clear!</h3>
                    <p className="text-gray-400">No significant market alerts at this time.</p>
                </motion.div>
            ) : (
                <div className="space-y-3">
                    {alerts.map((alert, i) => (
                        <motion.div key={i} variants={itemVariants}>
                            <AlertCard alert={alert} />
                        </motion.div>
                    ))}
                </div>
            )}
        </motion.div>
    );
}

function GitHubTab({ data }) {
    const github = data?.github_trends;
    if (!github?.success && !github?.trending_repos) {
        return <ErrorState message="Failed to load GitHub trends" />;
    }

    const dailyRepos = github.trending_repos?.daily || [];
    const languageTrends = github.language_trends || [];
    const emergingTech = github.emerging_technologies || [];

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
        >
            {/* Language Distribution */}
            <motion.div variants={itemVariants} className="grid lg:grid-cols-2 gap-6">
                <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Language Distribution</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={languageTrends.slice(0, 8)}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    dataKey="count"
                                    nameKey="language"
                                    label={({ language, percentage }) => `${language} ${percentage}%`}
                                    labelLine={false}
                                >
                                    {languageTrends.slice(0, 8).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Emerging Tech */}
                <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        {Icons.sparkles('w-5 h-5 text-amber-400')}
                        Emerging Technologies
                    </h3>
                    <div className="space-y-3">
                        {emergingTech.slice(0, 8).map((tech, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                                <div className="flex items-center gap-3">
                                    <span className={`w-2 h-2 rounded-full ${tech.trending ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                                    <span className="text-white font-medium capitalize">{tech.tech}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-400">{tech.mentions} mentions</span>
                                    {tech.trending && (
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-medium">
                                            HOT
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </motion.div>

            {/* Trending Repos */}
            <motion.div variants={itemVariants}>
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    {Icons.fire('w-5 h-5 text-orange-400')}
                    Trending Today
                </h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {dailyRepos.slice(0, 9).map((repo, i) => (
                        <RepoCard key={i} repo={repo} />
                    ))}
                </div>
            </motion.div>
        </motion.div>
    );
}

function StackOverflowTab({ data }) {
    const so = data?.stackoverflow_trends;
    if (!so?.success && !so?.popular_tags) {
        return <ErrorState message="Failed to load Stack Overflow trends" />;
    }

    const popularTags = so.popular_tags || [];
    const categorized = so.categorized || {};
    const hotTopics = so.hot_topics || [];
    const isFallback = so.is_fallback;

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
        >
            {/* Fallback notice */}
            {isFallback && (
                <motion.div variants={itemVariants} className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center gap-2">
                    {Icons.info('w-4 h-4 text-amber-400')}
                    <span className="text-sm text-amber-300">Showing cached data - live API temporarily unavailable</span>
                </motion.div>
            )}

            {/* Hot Topics */}
            <motion.div variants={itemVariants} className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    {Icons.fire('w-5 h-5 text-orange-400')}
                    Hot Topics (High Activity)
                </h3>
                <div className="flex flex-wrap gap-2">
                    {hotTopics.map((topic, i) => (
                        <div 
                            key={i}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                                topic.is_hot 
                                    ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' 
                                    : 'bg-white/5 text-gray-300'
                            }`}
                        >
                            {topic.name}
                            <span className="ml-2 text-xs opacity-60">{topic.activity_score}%</span>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* Categorized Tags */}
            <motion.div variants={itemVariants} className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(categorized).filter(([_, tags]) => tags.length > 0).map(([category, tags]) => (
                    <div key={category} className="p-4 rounded-xl bg-white/5 border border-white/10">
                        <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
                            {category.replace('_', ' ')}
                        </h4>
                        <div className="space-y-2">
                            {tags.slice(0, 5).map((tag, i) => (
                                <div key={i} className="flex items-center justify-between">
                                    <span className="text-white text-sm">{tag.name}</span>
                                    <span className="text-xs text-gray-500">{formatNumber(tag.count)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </motion.div>

            {/* Popular Tags Chart */}
            <motion.div variants={itemVariants} className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">Top Tags by Questions</h3>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={popularTags.slice(0, 10)}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                            <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} angle={-45} textAnchor="end" height={60} />
                            <YAxis stroke="#9CA3AF" fontSize={12} tickFormatter={(v) => `${(v/1000000).toFixed(1)}M`} />
                            <Tooltip content={<TagTooltip />} />
                            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </motion.div>
        </motion.div>
    );
}

function MarketTab({ data }) {
    const layoffs = data?.layoff_data;
    const outlook = layoffs?.market_outlook;
    const demandCurves = data?.demand_curves;

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
        >
            {/* Market Outlook */}
            {outlook && (
                <motion.div variants={itemVariants} className="p-6 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20">
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <h3 className="text-lg font-semibold text-white mb-1">Market Outlook</h3>
                            <p className="text-gray-400 text-sm">{outlook.description}</p>
                        </div>
                        <div className={`px-4 py-2 rounded-xl font-bold text-xl ${
                            outlook.score >= 70 ? 'bg-emerald-500/20 text-emerald-400' :
                            outlook.score >= 50 ? 'bg-amber-500/20 text-amber-400' :
                            'bg-red-500/20 text-red-400'
                        }`}>
                            {outlook.score}/100
                        </div>
                    </div>
                    <div className="grid md:grid-cols-3 gap-4">
                        {outlook.recommendations?.map((rec, i) => (
                            <div key={i} className="p-3 rounded-lg bg-white/5 flex items-start gap-2">
                                {Icons.check('w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5')}
                                <span className="text-sm text-gray-300">{rec}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Trend Summary */}
            {demandCurves?.trend_summary && (
                <motion.div variants={itemVariants}>
                    <h3 className="text-lg font-semibold text-white mb-4">Skill Demand Trends</h3>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {demandCurves.trend_summary.map((item, i) => (
                            <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/10">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-white font-medium capitalize">{item.skill}</span>
                                    <span className={`flex items-center gap-1 text-sm font-medium ${
                                        item.trend === 'rising' ? 'text-emerald-400' :
                                        item.trend === 'falling' ? 'text-red-400' :
                                        'text-gray-400'
                                    }`}>
                                        {item.trend === 'rising' ? Icons.trending('w-4 h-4') : 
                                         item.trend === 'falling' ? Icons.trendingDown('w-4 h-4') : '→'}
                                        {item.change_percent > 0 ? '+' : ''}{item.change_percent}%
                                    </span>
                                </div>
                                <div className="text-sm text-gray-400">
                                    Current demand: {formatNumber(item.current_demand)} jobs
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Hiring Sentiment */}
            {layoffs?.hiring_sentiment && (
                <motion.div variants={itemVariants} className="p-6 rounded-2xl bg-white/5 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Hiring Sentiment</h3>
                    <div className="flex items-center gap-4">
                        <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${
                            layoffs.hiring_sentiment.sentiment === 'positive' ? 'bg-emerald-500/20' :
                            layoffs.hiring_sentiment.sentiment === 'cautious' ? 'bg-amber-500/20' :
                            'bg-gray-500/20'
                        }`}>
                            {layoffs.hiring_sentiment.sentiment === 'positive' ? Icons.trending('w-8 h-8 text-emerald-400') :
                             layoffs.hiring_sentiment.sentiment === 'cautious' ? Icons.warning('w-8 h-8 text-amber-400') :
                             Icons.info('w-8 h-8 text-gray-400')}
                        </div>
                        <div>
                            <p className="text-white font-medium capitalize">{layoffs.hiring_sentiment.sentiment}</p>
                            <p className="text-sm text-gray-400">Based on {layoffs.hiring_sentiment.source || 'market analysis'}</p>
                        </div>
                    </div>
                </motion.div>
            )}
        </motion.div>
    );
}

// ============================================================
// HELPER COMPONENTS
// ============================================================

function MetricCard({ icon: Icon, label, value, subValue, color }) {
    const colorClasses = {
        emerald: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/30 text-emerald-400',
        amber: 'from-amber-500/20 to-amber-500/5 border-amber-500/30 text-amber-400',
        indigo: 'from-indigo-500/20 to-indigo-500/5 border-indigo-500/30 text-indigo-400',
        purple: 'from-purple-500/20 to-purple-500/5 border-purple-500/30 text-purple-400',
        orange: 'from-orange-500/20 to-orange-500/5 border-orange-500/30 text-orange-400',
    };

    return (
        <div className={`p-4 rounded-xl bg-gradient-to-br ${colorClasses[color]} border`}>
            <div className="flex items-center gap-2 mb-2">
                {Icon(`w-5 h-5 ${colorClasses[color].split(' ').pop()}`)}
                <span className="text-xs text-gray-400 uppercase tracking-wider">{label}</span>
            </div>
            <div className="text-2xl font-bold text-white">{value}</div>
            <div className="text-xs text-gray-500 mt-1">{subValue}</div>
        </div>
    );
}

function AlertCard({ alert, compact = false }) {
    const severityStyles = {
        warning: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
        success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
        info: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    };

    return (
        <div className={`p-4 rounded-xl border ${severityStyles[alert.severity] || severityStyles.info}`}>
            <div className="flex items-start gap-3">
                <span className="text-2xl">{alert.icon}</span>
                <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-white">{alert.title}</h4>
                    {!compact && <p className="text-sm text-gray-400 mt-1">{alert.message}</p>}
                    {alert.actionable && !compact && (
                        <p className="text-sm text-indigo-400 mt-2 flex items-center gap-1">
                            {Icons.sparkles('w-4 h-4')}
                            {alert.action}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

function RepoCard({ repo }) {
    return (
        <a 
            href={repo.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="block p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all group"
        >
            <div className="flex items-start justify-between mb-2">
                <h4 className="font-medium text-white group-hover:text-indigo-400 transition-colors truncate">
                    {repo.name}
                </h4>
                {Icons.external('w-4 h-4 text-gray-500 group-hover:text-indigo-400 transition-colors flex-shrink-0')}
            </div>
            <p className="text-sm text-gray-400 line-clamp-2 mb-3">{repo.description || 'No description'}</p>
            <div className="flex items-center gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getLanguageColor(repo.language) }} />
                    {repo.language}
                </span>
                <span className="flex items-center gap-1">
                    {Icons.star('w-3 h-3')}
                    {formatNumber(repo.stars)}
                </span>
                {repo.today_stars > 0 && (
                    <span className="text-emerald-400">+{formatNumber(repo.today_stars)} today</span>
                )}
            </div>
        </a>
    );
}

function ErrorState({ message }) {
    return (
        <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
                {Icons.warning('w-8 h-8 text-red-400')}
            </div>
            <h3 className="text-lg font-medium text-white mb-2">Data Unavailable</h3>
            <p className="text-gray-400">{message}</p>
        </div>
    );
}

// Custom Tooltips
function CustomTooltip({ active, payload, label }) {
    if (!active || !payload) return null;
    return (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
            <p className="text-white font-medium mb-2">{label}</p>
            {payload.map((entry, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-gray-400">{entry.name}:</span>
                    <span className="text-white font-medium">{formatNumber(entry.value)} jobs</span>
                </div>
            ))}
        </div>
    );
}

function MomentumTooltip({ active, payload }) {
    if (!active || !payload || !payload[0]) return null;
    const data = payload[0].payload;
    return (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
            <p className="text-white font-medium capitalize mb-1">{data.language}</p>
            <p className="text-sm text-gray-400">
                Momentum: <span className={data.momentum > 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {data.momentum > 0 ? '+' : ''}{data.momentum}%
                </span>
            </p>
            <p className="text-xs text-gray-500">Trend: {data.trend}</p>
        </div>
    );
}

function TagTooltip({ active, payload }) {
    if (!active || !payload || !payload[0]) return null;
    const data = payload[0].payload;
    return (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
            <p className="text-white font-medium mb-1">{data.name}</p>
            <p className="text-sm text-gray-400">{formatNumber(data.count)} questions</p>
        </div>
    );
}

// Helper functions
function formatNumber(num) {
    if (!num) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toLocaleString();
}

function formatDemandData(curves) {
    if (!curves || Object.keys(curves).length === 0) return [];
    
    const months = curves[Object.keys(curves)[0]]?.map(d => d.month) || [];
    return months.map((month, i) => {
        const point = { month };
        Object.entries(curves).forEach(([skill, data]) => {
            point[skill] = data[i]?.value || 0;
        });
        return point;
    });
}

function getLanguageColor(language) {
    const colors = {
        javascript: '#f7df1e',
        typescript: '#3178c6',
        python: '#3776ab',
        java: '#b07219',
        go: '#00add8',
        rust: '#dea584',
        ruby: '#cc342d',
        php: '#4f5d95',
        'c++': '#f34b7d',
        c: '#555555',
        swift: '#fa7343',
        kotlin: '#a97bff',
    };
    return colors[language?.toLowerCase()] || '#6366f1';
}
