import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Source icons and colors
const SOURCE_CONFIG = {
    youtube: {
        name: 'YouTube',
        color: 'text-red-500',
        bgColor: 'bg-red-500/10',
        borderColor: 'border-red-500/20',
        icon: (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
        )
    },
    w3schools: {
        name: 'W3Schools',
        color: 'text-green-500',
        bgColor: 'bg-green-500/10',
        borderColor: 'border-green-500/20',
        icon: (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
        )
    },
    geeksforgeeks: {
        name: 'GeeksforGeeks',
        color: 'text-emerald-500',
        bgColor: 'bg-emerald-500/10',
        borderColor: 'border-emerald-500/20',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21.45 14.315c-.143.28-.334.532-.565.745a3.691 3.691 0 0 1-1.104.695 4.51 4.51 0 0 1-3.116-.016 3.79 3.79 0 0 1-2.135-2.078 3.571 3.571 0 0 1-.292-.94h2.232c.095.36.292.67.56.911.311.281.69.453 1.093.496a2.123 2.123 0 0 0 1.209-.181c.35-.165.622-.44.776-.787.166-.373.2-.79.096-1.186a1.533 1.533 0 0 0-.683-.96 2.24 2.24 0 0 0-1.19-.37H17.1v-1.17h1.203c.39-.007.768-.122 1.09-.332.287-.193.502-.47.618-.79.12-.352.116-.733-.01-1.082a1.47 1.47 0 0 0-.664-.785 2.064 2.064 0 0 0-1.112-.29 2.13 2.13 0 0 0-1.016.22 1.54 1.54 0 0 0-.63.585 1.38 1.38 0 0 0-.2.67h-2.166a3.6 3.6 0 0 1 .483-1.612 3.46 3.46 0 0 1 1.203-1.182 4.115 4.115 0 0 1 2.326-.58c.796-.006 1.577.175 2.262.524.59.295 1.086.74 1.436 1.286.32.5.478 1.084.458 1.678a2.64 2.64 0 0 1-.498 1.556 2.765 2.765 0 0 1-1.34.94v.06c.61.127 1.155.454 1.54.923.385.468.59 1.058.576 1.663.016.64-.17 1.27-.537 1.803z M6.555 14.315a3.534 3.534 0 0 1-2.7-1.128 3.883 3.883 0 0 1-1.073-2.693c-.017-.97.296-1.918.896-2.7.6-.793 1.444-1.386 2.41-1.692a5.56 5.56 0 0 1 3.22.006c.824.27 1.554.77 2.097 1.432.543.664.87 1.475.94 2.325H10.11a1.834 1.834 0 0 0-.697-1.107 2.166 2.166 0 0 0-1.378-.433c-.565-.007-1.113.185-1.542.543-.463.39-.76.936-.836 1.533a3.14 3.14 0 0 0 .166 1.43c.157.424.43.796.79 1.076.374.283.83.431 1.296.422.49.01.966-.147 1.35-.445.365-.29.617-.693.716-1.143h2.234a3.866 3.866 0 0 1-.674 1.87 3.825 3.825 0 0 1-1.503 1.313 4.624 4.624 0 0 1-2.09.391z"/>
            </svg>
        )
    },
    mdn: {
        name: 'MDN Docs',
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/20',
        icon: (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.3 8.4L12 0 .7 8.4v7.2L12 24l11.3-8.4V8.4zm-1.5 6.3L12 21.8l-9.8-7.1V9.3L12 2.2l9.8 7.1v5.4z"/>
            </svg>
        )
    },
    freecodecamp: {
        name: 'freeCodeCamp',
        color: 'text-purple-500',
        bgColor: 'bg-purple-500/10',
        borderColor: 'border-purple-500/20',
        icon: (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19.885 3.906a.621.621 0 00-.354.12c-.08.08-.161.166-.161.285 0 .681.444 1.343.444 2.47 0 .806-.4 1.67-1.122 2.586-.722.917-1.79 1.803-3.137 2.508-1.348.706-2.977 1.252-4.88 1.252-1.903 0-3.532-.546-4.88-1.252-1.348-.705-2.415-1.591-3.137-2.508C1.936 8.451 1.536 7.587 1.536 6.78c0-1.127.444-1.789.444-2.47 0-.119-.08-.205-.161-.285a.621.621 0 00-.354-.12.76.76 0 00-.51.205c-.161.161-.242.4-.242.68 0 1.127.444 2.39.888 3.276.443.886.888 1.449 1.289 1.934.401.485.689.838.689 1.187 0 .468-.348.874-.893 1.34-.545.467-1.308.953-2.04 1.643-.733.69-1.438 1.58-1.9 2.723-.464 1.143-.688 2.538-.254 4.236.434 1.698 1.345 3.64 3.164 5.352 1.82 1.713 4.547 3.198 8.392 3.198 3.845 0 6.572-1.485 8.392-3.198 1.82-1.713 2.73-3.654 3.164-5.352.434-1.698.21-3.093-.254-4.236-.463-1.143-1.168-2.033-1.901-2.723-.732-.69-1.495-1.176-2.04-1.643-.545-.466-.893-.872-.893-1.34 0-.349.288-.702.689-1.187.4-.485.846-1.048 1.29-1.934.443-.886.887-2.149.887-3.276 0-.28-.08-.519-.242-.68a.76.76 0 00-.51-.205z"/>
            </svg>
        )
    },
    github: {
        name: 'GitHub',
        color: 'text-gray-300',
        bgColor: 'bg-gray-500/10',
        borderColor: 'border-gray-500/20',
        icon: (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
        )
    },
    devto: {
        name: 'Dev.to',
        color: 'text-white',
        bgColor: 'bg-gray-700/50',
        borderColor: 'border-gray-600/30',
        icon: (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M7.42 10.05c-.18-.16-.46-.23-.84-.23H6v4.36h.58c.37 0 .65-.08.84-.23.18-.16.27-.42.27-.79v-2.32c0-.37-.09-.63-.27-.79zM0 4.94v14.12h24V4.94H0zM8.56 15.3c-.44.58-1.06.77-1.53.77-.46 0-.91-.16-1.29-.46-.37-.31-.56-.76-.56-1.34v-4.54h1.55v4.29c0 .41.17.62.52.62.35 0 .6-.21.6-.62v-4.29h1.55v4.54c0 .58-.19 1.03-.56 1.34-.38.3-.83.46-1.28.69zm4.67-.45c-.57.67-1.44.97-2.57.97h-2v-7.64h2.07c1.07 0 1.91.28 2.48.86.57.58.86 1.36.86 2.35v1.59c0 .99-.28 1.79-.84 2.38zm6.39-.26c-.3.37-.79.58-1.47.65l-.68.05c-.33.02-.48.15-.48.4v.1c0 .33.22.5.66.5.44 0 .75-.12.93-.36l.05-.04v1.06c-.4.25-.87.37-1.41.37-.53 0-.96-.14-1.29-.43-.33-.29-.5-.68-.5-1.18v-.37c0-.51.18-.92.54-1.24.36-.31.85-.47 1.45-.47l.64-.04c.4-.03.6-.16.6-.4v-.12c0-.3-.24-.44-.72-.44-.47 0-.82.14-1.03.43l-.03.04v-1.04c.35-.23.82-.35 1.41-.35.59 0 1.05.15 1.38.45.33.31.5.72.5 1.25v.42c0 .51-.18.93-.55 1.24z"/>
            </svg>
        )
    }
};

const LearningPage = ({ topic, weekTitle, onBack }) => {
    const [resources, setResources] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeSource, setActiveSource] = useState('all');
    const [bookmarked, setBookmarked] = useState(new Set());

    useEffect(() => {
        fetchResources();
        // Load bookmarks from localStorage
        const saved = localStorage.getItem(`bookmarks_${topic}`);
        if (saved) setBookmarked(new Set(JSON.parse(saved)));
    }, [topic]);

    const fetchResources = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_BASE_URL}/api/learn/resources/${encodeURIComponent(topic)}`);
            const data = await response.json();
            
            if (data.success) {
                setResources(data.resources);
            } else {
                throw new Error(data.error || 'Failed to fetch resources');
            }
        } catch (err) {
            console.error('Error fetching resources:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const toggleBookmark = (resourceId) => {
        const newBookmarks = new Set(bookmarked);
        if (newBookmarks.has(resourceId)) {
            newBookmarks.delete(resourceId);
        } else {
            newBookmarks.add(resourceId);
        }
        setBookmarked(newBookmarks);
        localStorage.setItem(`bookmarks_${topic}`, JSON.stringify([...newBookmarks]));
    };

    const getAllResources = () => {
        if (!resources) return [];
        const all = [];
        Object.entries(resources).forEach(([source, items]) => {
            if (source !== 'meta' && Array.isArray(items)) {
                items.forEach(item => all.push({ ...item, source }));
            }
        });
        return all;
    };

    const getFilteredResources = () => {
        if (activeSource === 'all') return getAllResources();
        return resources?.[activeSource] || [];
    };

    const getSourceCounts = () => {
        const counts = { all: 0 };
        if (!resources) return counts;
        Object.entries(resources).forEach(([source, items]) => {
            if (source !== 'meta' && Array.isArray(items)) {
                counts[source] = items.length;
                counts.all += items.length;
            }
        });
        return counts;
    };

    const sourceCounts = getSourceCounts();
    const filteredResources = getFilteredResources();

    return (
        <motion.div 
            className="min-h-screen bg-[#0a0a0f] text-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
        >
            {/* Header */}
            <div className="sticky top-0 z-50 bg-[#0a0a0f]/95 backdrop-blur-xl border-b border-white/[0.06]">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onBack}
                            className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <div className="flex-1">
                            <h1 className="text-xl font-bold text-white">{topic}</h1>
                            {weekTitle && (
                                <p className="text-sm text-gray-500">{weekTitle}</p>
                            )}
                        </div>
                        <button
                            onClick={fetchResources}
                            disabled={loading}
                            className="px-4 py-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors flex items-center gap-2 text-sm"
                        >
                            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Refresh
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Source Filter Tabs */}
                <div className="flex flex-wrap gap-2 mb-8 pb-4 border-b border-white/[0.06]">
                    <button
                        onClick={() => setActiveSource('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                            activeSource === 'all'
                                ? 'bg-primary text-white'
                                : 'bg-white/[0.05] text-gray-400 hover:bg-white/[0.1] hover:text-white'
                        }`}
                    >
                        All Sources
                        <span className="px-2 py-0.5 rounded bg-white/20 text-xs">{sourceCounts.all}</span>
                    </button>
                    {Object.entries(SOURCE_CONFIG).map(([key, config]) => (
                        sourceCounts[key] > 0 && (
                            <button
                                key={key}
                                onClick={() => setActiveSource(key)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                                    activeSource === key
                                        ? `${config.bgColor} ${config.color} border ${config.borderColor}`
                                        : 'bg-white/[0.05] text-gray-400 hover:bg-white/[0.1] hover:text-white'
                                }`}
                            >
                                {config.icon}
                                {config.name}
                                <span className="px-2 py-0.5 rounded bg-white/10 text-xs">{sourceCounts[key]}</span>
                            </button>
                        )
                    ))}
                </div>

                {/* Loading State */}
                {loading && (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="relative w-16 h-16 mb-4">
                            <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-transparent border-t-primary rounded-full animate-spin"></div>
                        </div>
                        <p className="text-gray-400">Fetching best resources from multiple sources...</p>
                        <p className="text-sm text-gray-600 mt-2">YouTube, W3Schools, GeeksforGeeks, MDN, freeCodeCamp, GitHub, Dev.to</p>
                    </div>
                )}

                {/* Error State */}
                {error && !loading && (
                    <div className="text-center py-20">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
                            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <p className="text-gray-400 mb-4">{error}</p>
                        <button
                            onClick={fetchResources}
                            className="px-6 py-2 rounded-lg bg-primary text-white hover:bg-primary/80 transition-colors"
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* Resources Grid */}
                {!loading && !error && (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <AnimatePresence mode="popLayout">
                            {filteredResources.map((resource, index) => {
                                const sourceConfig = SOURCE_CONFIG[resource.source] || SOURCE_CONFIG.github;
                                const isBookmarked = bookmarked.has(resource.id);
                                
                                return (
                                    <motion.div
                                        key={resource.id || index}
                                        layout
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ delay: index * 0.05 }}
                                        className={`group relative p-5 rounded-xl bg-white/[0.02] border ${sourceConfig.borderColor} hover:bg-white/[0.04] hover:border-white/[0.15] transition-all`}
                                    >
                                        {/* Source Badge */}
                                        <div className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg ${sourceConfig.bgColor} ${sourceConfig.color} text-xs font-medium mb-3`}>
                                            {sourceConfig.icon}
                                            {sourceConfig.name}
                                        </div>

                                        {/* Bookmark Button */}
                                        <button
                                            onClick={() => toggleBookmark(resource.id)}
                                            className={`absolute top-4 right-4 p-2 rounded-lg transition-all ${
                                                isBookmarked 
                                                    ? 'bg-amber-500/20 text-amber-400' 
                                                    : 'bg-white/[0.05] text-gray-500 opacity-0 group-hover:opacity-100'
                                            }`}
                                        >
                                            <svg className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                                            </svg>
                                        </button>

                                        {/* Title */}
                                        <h3 className="text-white font-medium mb-2 pr-8 line-clamp-2">
                                            {resource.title}
                                        </h3>

                                        {/* Description/Meta */}
                                        {resource.description && (
                                            <p className="text-gray-500 text-sm mb-3 line-clamp-2">{resource.description}</p>
                                        )}

                                        {/* YouTube specific meta */}
                                        {resource.source === 'youtube' && (
                                            <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                                                {resource.channel && <span>{resource.channel}</span>}
                                                {resource.duration && <span>• {resource.duration}</span>}
                                                {resource.views && <span>• {resource.views}</span>}
                                            </div>
                                        )}

                                        {/* GitHub specific meta */}
                                        {resource.source === 'github' && (
                                            <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                                                {resource.stars && (
                                                    <span className="flex items-center gap-1">
                                                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                                                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                                                        </svg>
                                                        {resource.stars.toLocaleString()}
                                                    </span>
                                                )}
                                                {resource.language && <span>{resource.language}</span>}
                                            </div>
                                        )}

                                        {/* Dev.to specific meta */}
                                        {resource.source === 'devto' && (
                                            <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                                                {resource.author && <span>{resource.author}</span>}
                                                {resource.readingTime && <span>• {resource.readingTime} min read</span>}
                                                {resource.reactions && <span>• ❤️ {resource.reactions}</span>}
                                            </div>
                                        )}

                                        {/* Features */}
                                        {resource.features && (
                                            <div className="flex flex-wrap gap-1.5 mb-3">
                                                {resource.features.map((feature, i) => (
                                                    <span key={i} className="px-2 py-0.5 rounded bg-white/[0.05] text-gray-500 text-xs">
                                                        {feature}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        {/* Action Button */}
                                        <a
                                            href={resource.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`mt-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg ${sourceConfig.bgColor} ${sourceConfig.color} hover:opacity-80 transition-opacity text-sm font-medium`}
                                        >
                                            {resource.type === 'video' ? 'Watch Now' : 
                                             resource.type === 'article' ? 'Read Article' :
                                             resource.type === 'tutorial' ? 'Start Tutorial' :
                                             resource.type === 'practice' ? 'Practice Now' :
                                             resource.type === 'repository' ? 'View Repo' :
                                             'Open Resource'}
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                            </svg>
                                        </a>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}

                {/* Empty State */}
                {!loading && !error && filteredResources.length === 0 && (
                    <div className="text-center py-20">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-500/10 flex items-center justify-center">
                            <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <p className="text-gray-400">No resources found for this source</p>
                        <button
                            onClick={() => setActiveSource('all')}
                            className="mt-4 text-primary hover:underline"
                        >
                            View all sources
                        </button>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default LearningPage;
