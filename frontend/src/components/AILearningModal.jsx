import React, { useState, useRef } from 'react';

const API_BASE = 'http://localhost:3000/api';

// Learning formats with icons
const LEARNING_FORMATS = [
    {
        id: 'audio',
        name: 'Audio Overview',
        description: 'Podcast-style audio explanation',
        icon: (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
        )
    },
    {
        id: 'mindmap',
        name: 'Mind Map',
        description: 'Visual concept connections',
        icon: (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
        )
    },
    {
        id: 'flashcards',
        name: 'Flashcards',
        description: 'Interactive memory cards',
        icon: (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
        )
    },
    {
        id: 'report',
        name: 'Detailed Report',
        description: 'Comprehensive written guide',
        icon: (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
        )
    },
    {
        id: 'quiz',
        name: 'Quiz',
        description: 'Test your understanding',
        icon: (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        )
    }
];

// Supported languages
const LANGUAGES = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिन्दी (Hindi)' },
    { code: 'ta', name: 'தமிழ் (Tamil)' },
    { code: 'te', name: 'తెలుగు (Telugu)' },
    { code: 'kn', name: 'ಕನ್ನಡ (Kannada)' },
    { code: 'ml', name: 'മലയാളം (Malayalam)' },
    { code: 'mr', name: 'मराठी (Marathi)' },
    { code: 'bn', name: 'বাংলা (Bengali)' },
    { code: 'gu', name: 'ગુજરાતી (Gujarati)' },
    { code: 'pa', name: 'ਪੰਜਾਬੀ (Punjabi)' }
];

export default function AILearningModal({ isOpen, onClose, suggestedTopics = [] }) {
    const [topic, setTopic] = useState('');
    const [selectedFormat, setSelectedFormat] = useState(null);
    const [selectedLanguage, setSelectedLanguage] = useState('en');
    const [loading, setLoading] = useState(false);
    const [content, setContent] = useState(null);
    const [error, setError] = useState('');
    
    // Flashcard state
    const [currentCard, setCurrentCard] = useState(0);
    const [flipped, setFlipped] = useState(false);
    
    // Quiz state
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizSubmitted, setQuizSubmitted] = useState(false);
    
    // Video state
    const [videoStatus, setVideoStatus] = useState(null); // 'generating', 'processing', 'done', 'error'
    const [videoUrl, setVideoUrl] = useState(null);
    const [videoJobId, setVideoJobId] = useState(null);
    
    // Audio ref
    const audioRef = useRef(null);
    const videoRef = useRef(null);
    const pollIntervalRef = useRef(null);

    if (!isOpen) return null;

    // Cleanup polling on unmount
    const cleanupPolling = () => {
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
        }
    };

    // Poll for video status
    const pollVideoStatus = async (jobId) => {
        try {
            const response = await fetch(`${API_BASE}/learn/video/${jobId}`);
            const data = await response.json();
            
            if (data.status === 'done') {
                setVideoStatus('done');
                setVideoUrl(data.videoUrl);
                cleanupPolling();
            } else if (data.status === 'error') {
                setVideoStatus('error');
                setError('Video generation failed. Please try again.');
                cleanupPolling();
            }
            // Otherwise keep polling
        } catch (err) {
            console.error('Error polling video status:', err);
        }
    };

    const handleGenerate = async () => {
        if (!topic.trim() || !selectedFormat) {
            setError('Please enter a topic and select a format');
            return;
        }

        setLoading(true);
        setError('');
        setContent(null);
        setCurrentCard(0);
        setFlipped(false);
        setQuizAnswers({});
        setQuizSubmitted(false);
        setVideoStatus(null);
        setVideoUrl(null);
        setVideoJobId(null);
        cleanupPolling();

        try {
            // For video, we need a two-step process
            if (selectedFormat === 'video') {
                // Step 1: Generate the script first
                setVideoStatus('generating');
                const scriptResponse = await fetch(`${API_BASE}/learn/generate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        topic: topic.trim(),
                        format: 'audio', // Use audio format to get a script
                        language: selectedLanguage
                    })
                });

                if (!scriptResponse.ok) {
                    const err = await scriptResponse.json();
                    throw new Error(err.error || 'Failed to generate script');
                }

                const scriptData = await scriptResponse.json();
                
                // Step 2: Generate video with the script
                setVideoStatus('processing');
                const videoResponse = await fetch(`${API_BASE}/learn/video`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        script: scriptData.data.substring(0, 1500), // D-ID has limits
                        language: selectedLanguage
                    })
                });

                if (!videoResponse.ok) {
                    const err = await videoResponse.json();
                    throw new Error(err.error || 'Failed to start video generation');
                }

                const videoData = await videoResponse.json();
                setVideoJobId(videoData.id);
                setContent({
                    format: 'video',
                    topic: topic.trim(),
                    language: selectedLanguage,
                    data: scriptData.data
                });
                
                // Check if this is a fallback (audio-only) response
                if (videoData.fallback && videoData.status === 'done') {
                    setVideoStatus('audio-fallback');
                    setVideoUrl(null);
                    // Store the audio in content
                    setContent(prev => ({
                        ...prev,
                        audioFallback: videoData.audioBase64
                    }));
                    setLoading(false);
                    return;
                }
                
                // Start polling for video status
                pollIntervalRef.current = setInterval(() => {
                    pollVideoStatus(videoData.id);
                }, 5000); // Poll every 5 seconds
                
                setLoading(false);
                return;
            }

            // Regular content generation
            const response = await fetch(`${API_BASE}/learn/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic: topic.trim(),
                    format: selectedFormat,
                    language: selectedLanguage
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Failed to generate content');
            }

            const data = await response.json();
            setContent(data);
        } catch (err) {
            setError(err.message);
            setVideoStatus(null);
        } finally {
            setLoading(false);
        }
    };

    const renderContent = () => {
        if (!content) return null;

        switch (content.format) {
            case 'audio':
                return renderAudioContent();
            case 'video':
                return renderVideoContent();
            case 'mindmap':
                return renderMindMap();
            case 'flashcards':
                return renderFlashcards();
            case 'report':
                return renderReport();
            case 'quiz':
                return renderQuiz();
            default:
                return <pre className="text-sm text-gray-400">{JSON.stringify(content.data, null, 2)}</pre>;
        }
    };

    const renderVideoContent = () => (
        <div className="space-y-4">
            {/* Video Player or Status */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-violet-500/10 to-primary/10 border border-violet-500/20">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center">
                        <svg className="w-5 h-5 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={videoStatus === 'audio-fallback' ? "M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" : "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"} />
                        </svg>
                    </div>
                    <div>
                        <h4 className="text-white font-medium">
                            {videoStatus === 'audio-fallback' ? 'AI Audio Explanation' : 'AI Video Explanation'}
                        </h4>
                        <p className="text-xs text-gray-400">
                            {videoStatus === 'audio-fallback' ? 'Generated with ElevenLabs TTS' : 'Generated with D-ID AI Avatar'}
                        </p>
                    </div>
                </div>
                
                {/* Audio Fallback Mode */}
                {videoStatus === 'audio-fallback' && content.audioFallback ? (
                    <div className="space-y-4">
                        <div className="flex flex-col items-center justify-center py-8 px-4 rounded-lg bg-black/20">
                            {/* Animated Audio Visualizer */}
                            <div className="flex items-end gap-1 h-16 mb-4">
                                {[...Array(12)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="w-2 bg-gradient-to-t from-violet-500 to-primary rounded-full animate-pulse"
                                        style={{
                                            height: `${20 + Math.random() * 40}px`,
                                            animationDelay: `${i * 0.1}s`,
                                            animationDuration: '0.8s'
                                        }}
                                    />
                                ))}
                            </div>
                            <p className="text-sm text-gray-400 mb-4">Video unavailable • Audio generated instead</p>
                        </div>
                        <audio
                            ref={audioRef}
                            controls
                            className="w-full"
                            src={`data:audio/mpeg;base64,${content.audioFallback}`}
                        >
                            Your browser does not support audio.
                        </audio>
                    </div>
                ) : videoStatus === 'done' && videoUrl ? (
                    <div className="relative rounded-lg overflow-hidden bg-black">
                        <video
                            ref={videoRef}
                            controls
                            className="w-full rounded-lg"
                            src={videoUrl}
                            poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 225'%3E%3Crect fill='%231a1a2e' width='400' height='225'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%236366f1' font-size='20'%3EAI Video%3C/text%3E%3C/svg%3E"
                        >
                            Your browser does not support video.
                        </video>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 px-4 rounded-lg bg-black/20">
                        {/* Loading Animation */}
                        <div className="relative mb-4">
                            <div className="w-20 h-20 rounded-full border-4 border-violet-500/20 border-t-violet-500 animate-spin"></div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <svg className="w-8 h-8 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                            </div>
                        </div>
                        
                        <h5 className="text-white font-medium mb-1">
                            {videoStatus === 'generating' ? 'Creating Script...' : 
                             videoStatus === 'processing' ? 'Generating AI Video...' :
                             'Preparing Video...'}
                        </h5>
                        <p className="text-sm text-gray-400 text-center max-w-xs">
                            {videoStatus === 'generating' ? 
                                'Our AI is writing an engaging explanation for you.' :
                             videoStatus === 'processing' ? 
                                'D-ID is creating your personalized AI avatar video. This may take 1-2 minutes.' :
                                'Please wait while we prepare your content.'}
                        </p>
                        
                        {/* Progress Steps */}
                        <div className="flex items-center gap-2 mt-6">
                            <div className={`w-3 h-3 rounded-full ${videoStatus === 'generating' ? 'bg-violet-500 animate-pulse' : 'bg-emerald-500'}`}></div>
                            <div className={`w-8 h-0.5 ${videoStatus !== 'generating' ? 'bg-emerald-500' : 'bg-gray-600'}`}></div>
                            <div className={`w-3 h-3 rounded-full ${videoStatus === 'processing' ? 'bg-violet-500 animate-pulse' : videoStatus === 'done' ? 'bg-emerald-500' : 'bg-gray-600'}`}></div>
                            <div className={`w-8 h-0.5 ${videoStatus === 'done' ? 'bg-emerald-500' : 'bg-gray-600'}`}></div>
                            <div className={`w-3 h-3 rounded-full ${videoStatus === 'done' ? 'bg-emerald-500' : 'bg-gray-600'}`}></div>
                        </div>
                        <div className="flex items-center gap-6 mt-2 text-xs text-gray-500">
                            <span>Script</span>
                            <span>Video</span>
                            <span>Ready</span>
                        </div>
                    </div>
                )}
            </div>
            
            {/* Script Transcript */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-300">Video Script</h4>
                    <span className="text-xs text-gray-500 px-2 py-0.5 rounded bg-white/[0.05]">Transcript</span>
                </div>
                <p className="text-sm text-gray-400 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">{content.data}</p>
            </div>
        </div>
    );

    const renderAudioContent = () => (
        <div className="space-y-4">
            {content.audio && (
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                        </div>
                        <div>
                            <h4 className="text-white font-medium">Audio Overview</h4>
                            <p className="text-xs text-gray-400">Generated with ElevenLabs</p>
                        </div>
                    </div>
                    <audio
                        ref={audioRef}
                        controls
                        className="w-full"
                        src={`data:audio/mpeg;base64,${content.audio}`}
                    >
                        Your browser does not support audio.
                    </audio>
                </div>
            )}
            
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <h4 className="text-sm font-medium text-gray-300 mb-2">Script</h4>
                <p className="text-sm text-gray-400 whitespace-pre-wrap leading-relaxed">{content.data}</p>
            </div>
        </div>
    );

    const renderMindMap = () => {
        const data = content.data;
        return (
            <div className="p-6 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-auto">
                <div className="min-w-[600px]">
                    {/* Central node */}
                    <div className="flex flex-col items-center">
                        <div className="px-6 py-3 rounded-xl bg-primary text-white font-semibold text-center shadow-lg shadow-primary/30">
                            {data.central}
                        </div>
                        
                        {/* Branches */}
                        <div className="flex flex-wrap justify-center gap-8 mt-8">
                            {data.branches?.map((branch) => (
                                <div key={branch.id} className="flex flex-col items-center">
                                    {/* Branch connector */}
                                    <div className="w-px h-6 bg-gradient-to-b from-primary/50 to-white/20"></div>
                                    
                                    {/* Branch node */}
                                    <div className="px-4 py-2 rounded-lg bg-violet-500/20 border border-violet-500/30 text-violet-300 text-sm font-medium">
                                        {branch.label}
                                    </div>
                                    
                                    {/* Children */}
                                    {branch.children?.length > 0 && (
                                        <div className="flex flex-col gap-2 mt-3 pl-4 border-l border-white/10">
                                            {branch.children.map((child) => (
                                                <div key={child.id} className="px-3 py-1.5 rounded-md bg-white/[0.04] text-gray-400 text-xs">
                                                    {child.label}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderFlashcards = () => {
        const cards = content.data;
        const card = cards[currentCard];
        
        return (
            <div className="space-y-4">
                {/* Progress */}
                <div className="flex items-center justify-between text-sm text-gray-400">
                    <span>Card {currentCard + 1} of {cards.length}</span>
                    <div className="flex gap-1">
                        {cards.map((_, i) => (
                            <div
                                key={i}
                                className={`w-2 h-2 rounded-full ${i === currentCard ? 'bg-primary' : i < currentCard ? 'bg-emerald-500' : 'bg-white/10'}`}
                            />
                        ))}
                    </div>
                </div>
                
                {/* Card */}
                <div
                    onClick={() => setFlipped(!flipped)}
                    className="relative h-64 cursor-pointer"
                    style={{ perspective: '1000px' }}
                >
                    <div 
                        className="absolute inset-0 transition-transform duration-500"
                        style={{ 
                            transformStyle: 'preserve-3d',
                            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
                        }}
                    >
                        {/* Front */}
                        <div 
                            className="absolute inset-0 p-6 rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/10 border border-primary/30 flex flex-col items-center justify-center"
                            style={{ backfaceVisibility: 'hidden' }}
                        >
                            <span className="text-xs text-primary/60 uppercase tracking-wider mb-2">Question</span>
                            <p className="text-lg text-white text-center">{card.front}</p>
                            {card.hint && (
                                <p className="text-xs text-gray-500 mt-4">Hint: {card.hint}</p>
                            )}
                            <p className="text-xs text-gray-600 mt-4">Click to flip</p>
                        </div>
                        
                        {/* Back */}
                        <div 
                            className="absolute inset-0 p-6 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 flex flex-col items-center justify-center"
                            style={{ 
                                backfaceVisibility: 'hidden',
                                transform: 'rotateY(180deg)'
                            }}
                        >
                            <span className="text-xs text-emerald-400/60 uppercase tracking-wider mb-2">Answer</span>
                            <p className="text-lg text-white text-center">{card.back}</p>
                            <p className="text-xs text-gray-600 mt-4">Click to flip back</p>
                        </div>
                    </div>
                </div>
                
                {/* Navigation */}
                <div className="flex justify-between">
                    <button
                        onClick={() => { setCurrentCard(Math.max(0, currentCard - 1)); setFlipped(false); }}
                        disabled={currentCard === 0}
                        className="px-4 py-2 rounded-lg bg-white/[0.05] text-gray-400 hover:bg-white/[0.1] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                        ← Previous
                    </button>
                    <button
                        onClick={() => { setCurrentCard(Math.min(cards.length - 1, currentCard + 1)); setFlipped(false); }}
                        disabled={currentCard === cards.length - 1}
                        className="px-4 py-2 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                        Next →
                    </button>
                </div>
            </div>
        );
    };

    const renderReport = () => (
        <div className="prose prose-invert prose-sm max-w-none p-6 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-auto max-h-[500px]">
            <div className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                {content.data.split('\n').map((line, i) => {
                    if (line.startsWith('# ')) {
                        return <h1 key={i} className="text-2xl font-bold text-white mt-0 mb-4">{line.slice(2)}</h1>;
                    } else if (line.startsWith('## ')) {
                        return <h2 key={i} className="text-xl font-semibold text-white/90 mt-6 mb-3">{line.slice(3)}</h2>;
                    } else if (line.startsWith('### ')) {
                        return <h3 key={i} className="text-lg font-medium text-white/80 mt-4 mb-2">{line.slice(4)}</h3>;
                    } else if (line.startsWith('- ')) {
                        return <li key={i} className="text-gray-400 ml-4">{line.slice(2)}</li>;
                    } else if (line.trim() === '') {
                        return <br key={i} />;
                    } else {
                        return <p key={i} className="text-gray-400 mb-2">{line}</p>;
                    }
                })}
            </div>
        </div>
    );

    const renderQuiz = () => {
        const questions = content.data;
        
        const calculateScore = () => {
            let correct = 0;
            questions.forEach((q, i) => {
                if (quizAnswers[i] === q.correct) correct++;
            });
            return correct;
        };
        
        return (
            <div className="space-y-4">
                {questions.map((q, i) => (
                    <div key={q.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                        <p className="text-white font-medium mb-3">
                            <span className="text-primary mr-2">Q{i + 1}.</span>
                            {q.question}
                        </p>
                        <div className="space-y-2">
                            {q.options.map((opt, j) => {
                                const isSelected = quizAnswers[i] === j;
                                const isCorrect = j === q.correct;
                                const showResult = quizSubmitted;
                                
                                let bgClass = 'bg-white/[0.03] hover:bg-white/[0.06]';
                                if (showResult && isCorrect) bgClass = 'bg-emerald-500/20 border-emerald-500/40';
                                else if (showResult && isSelected && !isCorrect) bgClass = 'bg-rose-500/20 border-rose-500/40';
                                else if (isSelected) bgClass = 'bg-primary/20 border-primary/40';
                                
                                return (
                                    <button
                                        key={j}
                                        onClick={() => !quizSubmitted && setQuizAnswers(prev => ({ ...prev, [i]: j }))}
                                        disabled={quizSubmitted}
                                        className={`w-full p-3 rounded-lg text-left text-sm border border-white/[0.06] transition-all ${bgClass}`}
                                    >
                                        <span className="text-gray-500 mr-2">{String.fromCharCode(65 + j)}.</span>
                                        <span className="text-gray-300">{opt}</span>
                                        {showResult && isCorrect && (
                                            <span className="float-right text-emerald-400">✓</span>
                                        )}
                                        {showResult && isSelected && !isCorrect && (
                                            <span className="float-right text-rose-400">✗</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                        {quizSubmitted && q.explanation && (
                            <p className="mt-3 text-xs text-gray-500 p-2 bg-white/[0.02] rounded-lg">
                                💡 {q.explanation}
                            </p>
                        )}
                    </div>
                ))}
                
                {!quizSubmitted ? (
                    <button
                        onClick={() => setQuizSubmitted(true)}
                        disabled={Object.keys(quizAnswers).length !== questions.length}
                        className="w-full py-3 rounded-lg bg-primary text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-all"
                    >
                        Submit Quiz
                    </button>
                ) : (
                    <div className="p-4 rounded-xl bg-gradient-to-r from-primary/20 to-violet-500/20 border border-primary/30 text-center">
                        <p className="text-2xl font-bold text-white">{calculateScore()} / {questions.length}</p>
                        <p className="text-sm text-gray-400">
                            {calculateScore() === questions.length ? '🎉 Perfect Score!' :
                             calculateScore() >= questions.length * 0.7 ? '👏 Great Job!' :
                             '📚 Keep Learning!'}
                        </p>
                        <button
                            onClick={() => { setQuizAnswers({}); setQuizSubmitted(false); }}
                            className="mt-3 px-4 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20 transition-all"
                        >
                            Try Again
                        </button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => { cleanupPolling(); onClose(); }} />
            
            {/* Modal */}
            <div className="relative w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl bg-[#0d0d14] border border-white/[0.08] shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/[0.06]">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center">
                            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-white">Learn with AI</h2>
                            <p className="text-xs text-gray-500">Generate learning content in your preferred format & language</p>
                        </div>
                    </div>
                    <button onClick={() => { cleanupPolling(); onClose(); }} className="p-2 rounded-lg hover:bg-white/[0.06] text-gray-400 hover:text-white transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                
                {/* Content */}
                <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
                    {!content ? (
                        <div className="space-y-5">
                            {/* Topic Input */}
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-2">What do you want to learn?</label>
                                <input
                                    type="text"
                                    value={topic}
                                    onChange={(e) => setTopic(e.target.value)}
                                    placeholder="e.g., React Hooks, Machine Learning basics, REST APIs..."
                                    className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-white placeholder-gray-600 focus:border-primary/50 focus:outline-none transition-all"
                                />
                                
                                {/* Suggested Topics */}
                                {suggestedTopics.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {suggestedTopics.slice(0, 5).map((t, i) => (
                                            <button
                                                key={i}
                                                onClick={() => setTopic(t)}
                                                className="px-3 py-1 rounded-full bg-white/[0.04] text-gray-400 text-xs hover:bg-primary/20 hover:text-primary transition-all"
                                            >
                                                {t}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            
                            {/* Language Selector */}
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-2">Content Language</label>
                                <div className="grid grid-cols-5 gap-2">
                                    {LANGUAGES.map(lang => (
                                        <button
                                            key={lang.code}
                                            onClick={() => setSelectedLanguage(lang.code)}
                                            className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                                                selectedLanguage === lang.code
                                                    ? 'bg-primary text-white'
                                                    : 'bg-white/[0.03] text-gray-400 hover:bg-white/[0.06] border border-white/[0.06]'
                                            }`}
                                        >
                                            {lang.name.split(' ')[0]}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Format Selection */}
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-2">Choose Output Format</label>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {LEARNING_FORMATS.map(format => (
                                        <button
                                            key={format.id}
                                            onClick={() => setSelectedFormat(format.id)}
                                            className={`p-4 rounded-xl text-left transition-all ${
                                                selectedFormat === format.id
                                                    ? 'bg-primary/20 border-2 border-primary'
                                                    : 'bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1]'
                                            }`}
                                        >
                                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-2 ${
                                                selectedFormat === format.id ? 'bg-primary/30 text-primary' : 'bg-white/[0.05] text-gray-400'
                                            }`}>
                                                {format.icon}
                                            </div>
                                            <h3 className={`text-sm font-medium ${selectedFormat === format.id ? 'text-white' : 'text-gray-300'}`}>
                                                {format.name}
                                            </h3>
                                            <p className="text-xs text-gray-500 mt-0.5">{format.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            {error && (
                                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
                                    {error}
                                </div>
                            )}
                            
                            {/* Generate Button */}
                            <button
                                onClick={handleGenerate}
                                disabled={loading || !topic.trim() || !selectedFormat}
                                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-primary to-violet-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-all flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        Generating {selectedFormat}...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                        Generate Learning Content
                                    </>
                                )}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Back button */}
                            <button
                                onClick={() => { 
                                    cleanupPolling(); 
                                    setContent(null); 
                                    setVideoStatus(null);
                                    setVideoUrl(null);
                                }}
                                className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-all"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                Back to formats
                            </button>
                            
                            {/* Content header */}
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                                    {LEARNING_FORMATS.find(f => f.id === content.format)?.icon}
                                </div>
                                <div>
                                    <h3 className="text-white font-medium">{content.topic}</h3>
                                    <p className="text-xs text-gray-500">
                                        {LEARNING_FORMATS.find(f => f.id === content.format)?.name} • {LANGUAGES.find(l => l.code === content.language)?.name}
                                    </p>
                                </div>
                            </div>
                            
                            {/* Render content based on format */}
                            {renderContent()}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
