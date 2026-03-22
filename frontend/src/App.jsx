import { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import SkillAnalyzer from './components/SkillAnalyzer'
import RoadmapResult from './components/RoadmapResult'
import LoginModal from './components/LoginModal'
import Features from './components/Features'
import HowItWorks from './components/HowItWorks'
import AboutUs from './components/AboutUs'
import Chatbot from './components/Chatbot'
import Onboarding from './components/Onboarding'
import WelcomeBackModal from './components/WelcomeBackModal'
import ReengagementNudge, { useReengagementNudge } from './components/ReengagementNudge'
import MyCareerPaths from './components/MyCareerPaths'
import ResumeBuilder from './components/ResumeBuilder'
import MarketIntel from './components/MarketIntel'
import MarketObservatory from './components/MarketObservatory'
import JobSearch from './components/JobSearch'
import Settings from './components/Settings'
import CursorTrail from './components/CursorTrail'
import { authAPI } from './services/api'
import {
    saveCareerData,
    loadCareerData,
    loadFormProgress,
    clearAllProgress,
    hasCompletedOnboarding,
    setOnboardingComplete,
    saveCurrentView,
    getSavedProgress,
    getAllCareerPaths
} from './utils/progressPersistence'

function App() {
    const [view, setView] = useState('home');
    const [careerData, setCareerData] = useState(null);
    const [isLoginOpen, setIsLoginOpen] = useState(false);
    const [user, setUser] = useState(null);
    const [pendingAction, setPendingAction] = useState(null); // Track what user wanted to do after login
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [showWelcomeBack, setShowWelcomeBack] = useState(false);
    const [savedProgress, setSavedProgress] = useState(null);

    // Re-engagement nudge hook
    const { activeNudge, dismissNudge } = useReengagementNudge(
        user, 
        view, 
        careerData, 
        loadFormProgress()
    );

    // Check for existing login and saved progress on mount
    useEffect(() => {
        const storedUser = authAPI.getStoredUser();
        if (storedUser) {
            setUser(storedUser);
        }

        // Load saved career data
        const savedCareer = loadCareerData();
        if (savedCareer?.data) {
            setCareerData(savedCareer.data);
        }

        // Check for saved progress to show welcome back modal
        const progress = getSavedProgress();
        if (progress && storedUser) {
            setSavedProgress(progress);
            setShowWelcomeBack(true);
        }
    }, []);

    // Save current view whenever it changes
    useEffect(() => {
        if (view !== 'home') {
            saveCurrentView(view);
        }
    }, [view]);

    // Guard: if resume view is opened without a logged-in user, force login and bounce back to home
    useEffect(() => {
        if (view === 'resume' && !user) {
            setPendingAction('resume');
            setIsLoginOpen(true);
            setView('home');
        }
    }, [view, user]);

    const handleStart = () => {
        // Check if user is logged in
        if (!user) {
            // User not logged in - show login modal and remember they wanted to analyze
            setPendingAction('analyze');
            setIsLoginOpen(true);
            return;
        }
        
        // Check if user needs onboarding
        if (!hasCompletedOnboarding()) {
            setShowOnboarding(true);
            return;
        }
        
        // User is logged in - proceed to analyze
        setView('analyze');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const handleOnboardingComplete = () => {
        setOnboardingComplete();
        setShowOnboarding(false);
        setView('analyze');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const handleOnboardingSkip = () => {
        setOnboardingComplete();
        setShowOnboarding(false);
        setView('analyze');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const handleAnalysisComplete = (data) => {
        setCareerData(data);
        saveCareerData(data); // Persist to localStorage
        setView('result');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const handleLoginSuccess = (userData) => {
        setUser(userData);
        console.log('User logged in:', userData.name);
        
        // If user had a pending action, execute it now
        if (pendingAction === 'analyze') {
            // Check if user needs onboarding
            if (!hasCompletedOnboarding()) {
                setShowOnboarding(true);
            } else {
                setView('analyze');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        } else if (pendingAction === 'chat') {
            setView('chat');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (pendingAction === 'resume') {
            setView('resume');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        setPendingAction(null); // Clear pending action
        
        // Check for saved progress to show welcome back modal (if no pending action)
        if (!pendingAction) {
            const progress = getSavedProgress();
            if (progress) {
                setSavedProgress(progress);
                setShowWelcomeBack(true);
            }
        }
    }

    const handleLogout = () => {
        authAPI.logout();
        setUser(null);
        setView('home');
        setCareerData(null);
    }

    const handleBackToHome = () => {
        setView('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const handleOpenResume = () => {
        if (!user) {
            setPendingAction('resume');
            setIsLoginOpen(true);
            return;
        }
        setView('resume');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Navigation handler for non-linear navigation
    const handleNavigate = (targetView) => {
        if (targetView === 'result' && !careerData) return;
        if ((targetView === 'analyze' || targetView === 'chat' || targetView === 'resume') && !user) {
            setPendingAction(targetView === 'analyze' ? 'analyze' : targetView === 'chat' ? 'chat' : 'resume');
            setIsLoginOpen(true);
            return;
        }
        setView(targetView);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Welcome back handlers
    const handleContinueProgress = () => {
        setShowWelcomeBack(false);
        if (savedProgress?.careerData) {
            setView('result');
        } else if (savedProgress?.formData) {
            setView('analyze');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const handleStartFresh = () => {
        setShowWelcomeBack(false);
        clearAllProgress();
        setCareerData(null);
        setSavedProgress(null);
    }

    // Nudge action handler
    const handleNudgeAction = () => {
        if (activeNudge === 'view_roadmap') {
            setView('result');
        } else if (activeNudge === 'incomplete_form') {
            setView('analyze');
        } else if (activeNudge === 'try_chat') {
            setView('chat');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        dismissNudge();
    }

    const handleOpenChat = () => {
        // Check if user is logged in
        if (!user) {
            // User not logged in - show login modal and remember they wanted to chat
            setPendingAction('chat');
            setIsLoginOpen(true);
            return;
        }
        // User is logged in - proceed to chat
        setView('chat');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // View all saved career paths
    const handleViewAllPaths = () => {
        setView('my-paths');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Select a specific career path from the list
    const handleSelectPath = (pathData) => {
        setCareerData(pathData);
        setView('result');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Start new analysis from My Career Paths view
    const handleNewAnalysis = () => {
        handleStart();
    }

    return (
        <div className="min-h-screen font-sans selection:bg-primary/30 flex flex-col items-center">
            <CursorTrail />
            {/* Onboarding Modal */}
            {showOnboarding && (
                <Onboarding 
                    onComplete={handleOnboardingComplete}
                    onSkip={handleOnboardingSkip}
                />
            )}

            {/* Welcome Back Modal */}
            {showWelcomeBack && savedProgress && (
                <WelcomeBackModal
                    user={user}
                    savedProgress={savedProgress}
                    onContinue={handleContinueProgress}
                    onStartFresh={handleStartFresh}
                    onDismiss={() => setShowWelcomeBack(false)}
                />
            )}

            {/* Re-engagement Nudge */}
            {activeNudge && (
                <ReengagementNudge
                    type={activeNudge}
                    onAction={handleNudgeAction}
                    onDismiss={dismissNudge}
                />
            )}

            {/* Only show Navbar when not in chat view */}
            {view !== 'chat' && (
                <Navbar
                    onLoginClick={() => setIsLoginOpen(true)}
                    user={user}
                    onLogout={handleLogout}
                    onBackToHome={handleBackToHome}
                    onOpenResume={handleOpenResume}
                    onOpenChat={handleOpenChat}
                    onOpenMarketIntel={() => setView('market-intel')}
                    onOpenMarketObservatory={() => setView('market-observatory')}
                    onOpenJobSearch={() => setView('job-search')}
                    onOpenSettings={() => setView('settings')}
                    currentView={view}
                    careerData={careerData}
                    onViewRoadmap={handleViewAllPaths}
                />
            )}

            <main className={`${view === 'chat' ? '' : 'pt-14'} flex-grow w-full flex flex-col items-center`}>
                {view === 'home' && (
                    <>
                        <Hero onStart={handleStart} onOpenChat={handleOpenChat} onOpenResume={handleOpenResume} />
                        <Features />
                        <HowItWorks />
                        <AboutUs />
                    </>
                )}
                {view === 'analyze' && (
                    <SkillAnalyzer onAnalyze={handleAnalysisComplete} />
                )}
                {view === 'result' && (
                    <RoadmapResult userProfile={careerData} />
                )}
                {view === 'my-paths' && (
                    <MyCareerPaths
                        onSelectPath={handleSelectPath}
                        onBack={handleBackToHome}
                        onNewAnalysis={handleNewAnalysis}
                    />
                )}
                {view === 'chat' && (
                    <div className="w-full h-screen">
                        <Chatbot onBackToHome={handleBackToHome} user={user} />
                    </div>
                )}
                {view === 'resume' && (
                    <ResumeBuilder onBack={handleBackToHome} />
                )}
                {view === 'market-intel' && (
                    <MarketIntel onBack={handleBackToHome} />
                )}
                {view === 'market-observatory' && (
                    <MarketObservatory 
                        onBack={handleBackToHome} 
                        userSkills={careerData?.skills || []}
                    />
                )}
                {view === 'job-search' && (
                    <JobSearch onBack={handleBackToHome} />
                )}
                {view === 'settings' && (
                    <Settings onBack={handleBackToHome} user={user} />
                )}
            </main>

            {/* Only show footer when not in chat view */}
            {view !== 'chat' && (
                <footer className="relative border-t border-white/[0.06] py-12 text-center bg-[#020206]/90 backdrop-blur-xl w-full overflow-hidden">
                    {/* Subtle gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-purple-900/5 via-transparent to-transparent pointer-events-none" />
                    <div className="relative z-10">
                        <p className="text-gray-400 text-sm font-medium">© Pluto — Guiding your journey, one step at a time.</p>
                        <p className="mt-3 text-xs text-gray-600 flex items-center justify-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            Powered by AI
                        </p>
                    </div>
                </footer>
            )}

            <LoginModal
                isOpen={isLoginOpen}
                onClose={() => {
                    setIsLoginOpen(false);
                    setPendingAction(null); // Clear pending action when modal is closed
                }}
                onLoginSuccess={handleLoginSuccess}
                promptMessage={pendingAction ? "Please sign in or create an account to access this feature" : null}
            />
        </div>
    )
}

export default App
