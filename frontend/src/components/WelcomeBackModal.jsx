import React, { useState, useEffect } from 'react';

const WelcomeBackModal = ({ user, savedProgress, onContinue, onStartFresh, onDismiss }) => {
    const [isVisible, setIsVisible] = useState(true);

    if (!isVisible) return null;

    const handleDismiss = () => {
        setIsVisible(false);
        onDismiss?.();
    };

    const getTimeAgo = (timestamp) => {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < 60) return 'just now';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        return `${days}d ago`;
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-bg/80 backdrop-blur-sm">
            <div className="glass-card p-6 max-w-md w-full animate-fadeIn">
                {/* Close button */}
                <button 
                    onClick={handleDismiss}
                    className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-full bg-primary/80 flex items-center justify-center text-white font-semibold text-lg">
                        {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white/90">
                            Welcome back, {user?.name?.split(' ')[0] || 'there'}!
                        </h3>
                        <p className="text-sm text-gray-500">
                            We saved your progress
                        </p>
                    </div>
                </div>

                {/* Saved progress preview */}
                {savedProgress && (
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-4 mb-6">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs text-gray-500">Last session</span>
                            <span className="text-xs text-gray-600">{getTimeAgo(savedProgress.timestamp)}</span>
                        </div>
                        
                        {savedProgress.formData && (
                            <div className="space-y-2">
                                {savedProgress.formData.name && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                        <span className="text-gray-400">{savedProgress.formData.name}</span>
                                    </div>
                                )}
                                {savedProgress.formData.skills && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                                        </svg>
                                        <span className="text-gray-400 truncate">
                                            {savedProgress.formData.skills.split(',').slice(0, 3).join(', ')}
                                            {savedProgress.formData.skills.split(',').length > 3 && '...'}
                                        </span>
                                    </div>
                                )}
                                {savedProgress.formData.interests && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                        <span className="text-gray-400">{savedProgress.formData.interests}</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {savedProgress.careerData && (
                            <div className="mt-3 pt-3 border-t border-white/[0.06]">
                                <div className="flex items-center gap-2 text-sm text-gray-400">
                                    <svg className="w-4 h-4 text-primary/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span>Roadmap generated</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        onClick={() => { setIsVisible(false); onStartFresh(); }}
                        className="flex-1 py-2.5 rounded-lg border border-white/10 text-gray-400 hover:bg-white/5 hover:text-white transition-all text-sm"
                    >
                        Start Fresh
                    </button>
                    <button
                        onClick={() => { setIsVisible(false); onContinue(); }}
                        className="flex-1 py-2.5 rounded-lg bg-primary text-white font-medium hover:bg-primary/90 transition-colors text-sm flex items-center justify-center gap-2"
                    >
                        Continue
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default WelcomeBackModal;
