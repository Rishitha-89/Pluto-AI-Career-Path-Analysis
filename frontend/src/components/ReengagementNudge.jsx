import React, { useState, useEffect } from 'react';

const ReengagementNudge = ({ type, onAction, onDismiss }) => {
    const [isVisible, setIsVisible] = useState(true);
    const [isExiting, setIsExiting] = useState(false);

    const handleDismiss = () => {
        setIsExiting(true);
        setTimeout(() => {
            setIsVisible(false);
            onDismiss?.();
        }, 300);
    };

    const handleAction = () => {
        setIsExiting(true);
        setTimeout(() => {
            setIsVisible(false);
            onAction?.();
        }, 300);
    };

    if (!isVisible) return null;

    const nudgeContent = {
        incomplete_form: {
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
            ),
            title: "Complete Your Profile",
            message: "You're almost there! Finish your profile to get your personalized roadmap.",
            action: "Continue"
        },
        view_roadmap: {
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
            ),
            title: "Your Roadmap is Ready",
            message: "Check out your personalized career path and start learning today.",
            action: "View Roadmap"
        },
        try_chat: {
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
            ),
            title: "Need Help? Try AI Coach",
            message: "Chat with our AI career advisor for instant guidance.",
            action: "Open Chat"
        },
        idle_reminder: {
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            title: "Still There?",
            message: "Your career journey awaits. Let's get started!",
            action: "Continue"
        }
    };

    const content = nudgeContent[type] || nudgeContent.idle_reminder;

    return (
        <div 
            className={`fixed bottom-6 right-6 z-50 max-w-sm transition-all duration-300 ${
                isExiting ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'
            }`}
        >
            <div className="bg-[#12121a] border border-white/[0.08] rounded-xl p-4 shadow-xl">
                <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-gray-400 flex-shrink-0">
                        {content.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-white/90 mb-1">{content.title}</h4>
                        <p className="text-xs text-gray-500 leading-relaxed">{content.message}</p>
                        
                        {/* Actions */}
                        <div className="flex items-center gap-2 mt-3">
                            <button
                                onClick={handleAction}
                                className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary/90 transition-colors"
                            >
                                {content.action}
                            </button>
                            <button
                                onClick={handleDismiss}
                                className="px-3 py-1.5 rounded-lg text-gray-500 text-xs hover:text-gray-300 hover:bg-white/[0.04] transition-colors"
                            >
                                Later
                            </button>
                        </div>
                    </div>

                    {/* Close button */}
                    <button 
                        onClick={handleDismiss}
                        className="text-gray-600 hover:text-gray-400 transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

// Hook for managing nudge logic
export const useReengagementNudge = (user, view, careerData, formProgress) => {
    const [activeNudge, setActiveNudge] = useState(null);
    const [dismissed, setDismissed] = useState([]);

    useEffect(() => {
        // Don't show nudges too frequently
        const lastNudgeTime = parseInt(sessionStorage.getItem('last_nudge_time') || '0');
        const minInterval = 60 * 1000; // 1 minute between nudges
        
        if (Date.now() - lastNudgeTime < minInterval) return;

        let nudgeType = null;

        // Priority 1: User has a roadmap but hasn't viewed it
        if (careerData && view === 'home' && !dismissed.includes('view_roadmap')) {
            nudgeType = 'view_roadmap';
        }
        // Priority 2: User started but didn't finish form
        else if (formProgress && view === 'home' && !dismissed.includes('incomplete_form')) {
            nudgeType = 'incomplete_form';
        }
        // Priority 3: Suggest chat after viewing roadmap
        else if (view === 'result' && !dismissed.includes('try_chat')) {
            // Show after 30 seconds on result page
            const timer = setTimeout(() => {
                if (!dismissed.includes('try_chat')) {
                    setActiveNudge('try_chat');
                    sessionStorage.setItem('last_nudge_time', Date.now().toString());
                }
            }, 30000);
            return () => clearTimeout(timer);
        }

        if (nudgeType) {
            setActiveNudge(nudgeType);
            sessionStorage.setItem('last_nudge_time', Date.now().toString());
        }
    }, [user, view, careerData, formProgress, dismissed]);

    const dismissNudge = () => {
        if (activeNudge) {
            setDismissed(prev => [...prev, activeNudge]);
        }
        setActiveNudge(null);
    };

    return { activeNudge, setActiveNudge, dismissNudge };
};

export default ReengagementNudge;
