import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { careerAPI } from '../services/api';

// SVG Icon Components
const Icons = {
    code: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>,
    bolt: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
    cube: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>,
    server: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" /></svg>,
    chip: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>,
    chart: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
    cloud: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>,
    container: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>,
    database: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>,
    cog: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    sparkles: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>,
    fire: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" /></svg>,
    search: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
    trending: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>,
    lightbulb: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>,
    pencil: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>,
    folder: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>,
    currency: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    briefcase: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
    warning: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
    globe: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>,
    building: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
    rocket: (className) => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.75 4.5L21 12l-7.25 7.5M3 12h18" /></svg>,
    check: (className) => <svg className={className} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>,
};

const COUNTRIES = [
    { code: 'us', name: 'United States', flag: '🇺🇸', currencySymbol: '$' },
    { code: 'uk', name: 'United Kingdom', flag: '🇬🇧', currencySymbol: '£' },
    { code: 'canada', name: 'Canada', flag: '🇨🇦', currencySymbol: 'CA$' },
    { code: 'germany', name: 'Germany', flag: '🇩🇪', currencySymbol: '€' },
    { code: 'india', name: 'India', flag: '🇮🇳', currencySymbol: '₹' },
    { code: 'australia', name: 'Australia', flag: '🇦🇺', currencySymbol: 'A$' },
    { code: 'singapore', name: 'Singapore', flag: '🇸🇬', currencySymbol: 'S$' },
    { code: 'uae', name: 'UAE', flag: '🇦🇪', currencySymbol: 'AED' },
    { code: 'netherlands', name: 'Netherlands', flag: '🇳🇱', currencySymbol: '€' },
    { code: 'france', name: 'France', flag: '🇫🇷', currencySymbol: '€' },
    { code: 'remote', name: 'Remote / Global', flag: '🌍', currencySymbol: '$' },
];

const POPULAR_SKILLS = [
    { name: 'Python', iconKey: 'code', category: 'Languages' },
    { name: 'JavaScript', iconKey: 'bolt', category: 'Languages' },
    { name: 'React', iconKey: 'cube', category: 'Frontend' },
    { name: 'Node.js', iconKey: 'server', category: 'Backend' },
    { name: 'Machine Learning', iconKey: 'chip', category: 'AI/ML' },
    { name: 'AWS', iconKey: 'cloud', category: 'Cloud' },
    { name: 'Docker', iconKey: 'container', category: 'DevOps' },
    { name: 'Kubernetes', iconKey: 'cog', category: 'DevOps' },
    { name: 'TypeScript', iconKey: 'code', category: 'Languages' },
    { name: 'Go', iconKey: 'bolt', category: 'Languages' },
    { name: 'Rust', iconKey: 'fire', category: 'Languages' },
    { name: 'LangChain', iconKey: 'sparkles', category: 'AI/ML' },
    { name: 'PyTorch', iconKey: 'fire', category: 'AI/ML' },
    { name: 'Next.js', iconKey: 'cube', category: 'Frontend' },
    { name: 'PostgreSQL', iconKey: 'database', category: 'Database' },
    { name: 'GraphQL', iconKey: 'cube', category: 'Backend' },
];

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.06, delayChildren: 0.1 }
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

export default function MarketIntel({ onBack }) {
    const [skills, setSkills] = useState('');
    const [selectedSkills, setSelectedSkills] = useState([]);
    const [selectedCountry, setSelectedCountry] = useState('us');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [loadingStep, setLoadingStep] = useState(0);
    const [showCountryDropdown, setShowCountryDropdown] = useState(false);

    const selectedCountryData = COUNTRIES.find(c => c.code === selectedCountry) || COUNTRIES[0];

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (showCountryDropdown && !e.target.closest('.country-selector')) {
                setShowCountryDropdown(false);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [showCountryDropdown]);

    const toggleSkill = (skill) => {
        setSelectedSkills(prev => 
            prev.includes(skill) 
                ? prev.filter(s => s !== skill)
                : [...prev, skill]
        );
    };

    const handleAnalyze = async () => {
        const allSkills = [
            ...selectedSkills,
            ...skills.split(',').map(s => s.trim()).filter(Boolean)
        ];

        if (allSkills.length === 0) {
            setError('Please select or enter at least one skill');
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);
        setLoadingStep(0);

        try {
            const stepInterval = setInterval(() => {
                setLoadingStep(prev => Math.min(prev + 1, 4));
            }, 700);

            const response = await careerAPI.getMarketIntel(allSkills, selectedCountry);
            
            clearInterval(stepInterval);
            setLoadingStep(5);

            setTimeout(() => {
                if (response.success) {
                    setResult(response);
                } else {
                    setError(response.message || 'Failed to get market intelligence');
                }
                setLoading(false);
            }, 300);
        } catch (err) {
            setError(err.message || 'Failed to analyze skills');
            setLoading(false);
        }
    };

    const getDemandStyle = (demand) => {
        const score = typeof demand === 'number' ? demand : 50;
        if (score >= 90) return { label: 'Very High', color: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/30' };
        if (score >= 75) return { label: 'High', color: 'text-green-400', bg: 'bg-green-500/15', border: 'border-green-500/30' };
        if (score >= 60) return { label: 'Moderate', color: 'text-yellow-400', bg: 'bg-yellow-500/15', border: 'border-yellow-500/30' };
        if (score >= 40) return { label: 'Low', color: 'text-orange-400', bg: 'bg-orange-500/15', border: 'border-orange-500/30' };
        return { label: 'Niche', color: 'text-gray-400', bg: 'bg-gray-500/15', border: 'border-gray-500/30' };
    };

    const getGrowthStyle = (growth) => {
        if (growth >= 40) return { label: 'Explosive', color: 'text-emerald-400', icon: '🚀' };
        if (growth >= 25) return { label: 'Rapid', color: 'text-green-400', icon: '📈' };
        if (growth >= 15) return { label: 'Strong', color: 'text-teal-400', icon: '↗' };
        if (growth >= 5) return { label: 'Steady', color: 'text-blue-400', icon: '→' };
        return { label: 'Stable', color: 'text-gray-400', icon: '–' };
    };

    const formatNumber = (num) => {
        if (!num) return '0';
        if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
        if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
        return num.toLocaleString();
    };

    const formatSalary = (amount, symbol = '$') => {
        if (!amount) return 'N/A';
        if (amount >= 1000000) return `${symbol}${(amount / 1000000).toFixed(1)}M`;
        if (amount >= 1000) return `${symbol}${Math.round(amount / 1000)}K`;
        return `${symbol}${amount.toLocaleString()}`;
    };

    // Loading State
    if (loading) {
        const steps = [
            { label: 'Validating skills...', iconKey: 'search' },
            { label: `Fetching ${selectedCountryData.name} job data...`, iconKey: 'globe' },
            { label: 'Analyzing market trends...', iconKey: 'trending' },
            { label: 'Processing salary data...', iconKey: 'currency' },
            { label: 'Generating insights...', iconKey: 'lightbulb' }
        ];

        return (
            <motion.div 
                className="min-h-[80vh] flex flex-col items-center justify-center text-center px-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
            >
                <div className="relative w-20 h-20 mb-8">
                    <div className="absolute inset-0 border-2 border-white/[0.06] rounded-full"></div>
                    <motion.div 
                        className="absolute inset-0 border-2 border-t-primary border-r-transparent border-b-transparent border-l-transparent rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        {Icons[steps[Math.min(loadingStep, 4)].iconKey]('w-7 h-7 text-primary')}
                    </div>
                </div>

                <h3 className="text-lg font-semibold text-white/90 mb-2">
                    Analyzing {selectedCountryData.flag} {selectedCountryData.name} Market
                </h3>
                <p className="text-gray-500 text-sm mb-6">Gathering real-time data...</p>

                <div className="flex flex-col gap-2 w-full max-w-xs">
                    {steps.map((step, idx) => (
                        <motion.div
                            key={step.label}
                            className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition-all ${
                                loadingStep > idx 
                                    ? 'bg-emerald-500/10 text-emerald-400' 
                                    : loadingStep === idx 
                                        ? 'bg-primary/10 text-white' 
                                        : 'text-gray-600'
                            }`}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 }}
                        >
                            {loadingStep > idx ? (
                                Icons.check('w-4 h-4')
                            ) : loadingStep === idx ? (
                                <motion.div 
                                    className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full"
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                                />
                            ) : (
                                <div className="w-4 h-4 rounded-full border border-gray-700" />
                            )}
                            <span>{step.label}</span>
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        );
    }

    return (
        <section className="min-h-screen pt-24 pb-16 px-6">
            <motion.div 
                className="max-w-5xl mx-auto"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                {/* Header */}
                <motion.div variants={itemVariants} className="flex items-center gap-4 mb-8">
                    <motion.button
                        onClick={onBack}
                        className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] transition-all"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                    </motion.button>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-white/95">
                            Market Intelligence
                        </h1>
                        <p className="text-gray-500 text-sm mt-0.5">Real-time demand, salary & trend analysis</p>
                    </div>
                </motion.div>

                {/* Input Card */}
                <motion.div
                    variants={itemVariants}
                    className="glass-card p-6 md:p-8 mb-6"
                >
                    {/* Country Selector */}
                    <div className="mb-6">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
                            {Icons.globe('w-4 h-4 text-gray-400')}
                            Select Market Region
                        </label>
                        <div className="relative country-selector">
                            <button
                                onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                                className="w-full md:w-auto min-w-[260px] px-4 py-3 bg-white/[0.03] border border-white/[0.08] rounded-xl text-left flex items-center justify-between gap-3 hover:bg-white/[0.05] hover:border-white/[0.12] transition-all"
                            >
                                <span className="flex items-center gap-3">
                                    <span className="text-xl">{selectedCountryData.flag}</span>
                                    <span className="text-white">{selectedCountryData.name}</span>
                                    <span className="text-xs text-gray-500 bg-white/[0.05] px-2 py-0.5 rounded">{selectedCountryData.currencySymbol}</span>
                                </span>
                                <svg className={`w-4 h-4 text-gray-400 transition-transform ${showCountryDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>
                            
                            <AnimatePresence>
                                {showCountryDropdown && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10, scale: 0.98 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10, scale: 0.98 }}
                                        transition={{ duration: 0.15 }}
                                        className="absolute z-50 mt-2 w-full md:w-[300px] bg-[#0d0d12] border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden"
                                    >
                                        <div className="max-h-[320px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">
                                            {COUNTRIES.map(country => (
                                                <button
                                                    key={country.code}
                                                    onClick={() => {
                                                        setSelectedCountry(country.code);
                                                        setShowCountryDropdown(false);
                                                    }}
                                                    className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-white/[0.05] transition-colors ${
                                                        selectedCountry === country.code ? 'bg-primary/10 text-primary' : 'text-gray-300'
                                                    }`}
                                                >
                                                    <span className="text-lg">{country.flag}</span>
                                                    <span className="flex-1 text-left">{country.name}</span>
                                                    <span className="text-xs text-gray-500">{country.currencySymbol}</span>
                                                    {selectedCountry === country.code && (
                                                        Icons.check('w-4 h-4')
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Quick Select Skills */}
                    <div className="mb-6">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
                            {Icons.bolt('w-4 h-4 text-primary')}
                            Quick Select Skills
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {POPULAR_SKILLS.map(skill => (
                                <motion.button
                                    key={skill.name}
                                    onClick={() => toggleSkill(skill.name)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                                        selectedSkills.includes(skill.name)
                                            ? 'bg-primary/20 text-primary border border-primary/30'
                                            : 'bg-white/[0.03] text-gray-400 border border-white/[0.06] hover:bg-white/[0.05] hover:text-gray-300'
                                    }`}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    {Icons[skill.iconKey]('w-3.5 h-3.5 opacity-70')}
                                    {skill.name}
                                </motion.button>
                            ))}
                        </div>
                    </div>

                    {/* Custom Input */}
                    <div className="mb-6">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
                            {Icons.pencil('w-4 h-4 text-gray-400')}
                            Or Type Skills (comma separated)
                        </label>
                        <input
                            type="text"
                            value={skills}
                            onChange={(e) => setSkills(e.target.value)}
                            placeholder="e.g., FastAPI, Terraform, Redis, Svelte..."
                            className="w-full px-4 py-3.5 bg-white/[0.03] border border-white/[0.06] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-primary/40 focus:ring-1 focus:ring-primary/20 transition-all"
                        />
                    </div>

                    {/* Selected Preview */}
                    <AnimatePresence>
                        {selectedSkills.length > 0 && (
                            <motion.div 
                                className="mb-6 p-4 bg-primary/5 border border-primary/15 rounded-xl"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-primary text-sm font-medium">{selectedSkills.length} skill{selectedSkills.length > 1 ? 's' : ''} selected</span>
                                    <button 
                                        onClick={() => setSelectedSkills([])}
                                        className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                                    >
                                        Clear all
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedSkills.map(skill => (
                                        <span key={skill} className="px-2 py-1 bg-primary/15 text-primary/80 rounded text-xs">
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Error */}
                    <AnimatePresence>
                        {error && (
                            <motion.div 
                                className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3"
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                            >
                                {Icons.warning('w-5 h-5 text-red-400')}
                                <span className="text-red-400 text-sm">{error}</span>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* CTA */}
                    <motion.button
                        onClick={handleAnalyze}
                        disabled={loading}
                        className="btn-primary w-full py-4 text-base flex items-center justify-center gap-3 disabled:opacity-50"
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                    >
                        {Icons.trending('w-5 h-5')}
                        <span>Analyze {selectedCountryData.name} Market</span>
                    </motion.button>
                </motion.div>

                {/* Results */}
                <AnimatePresence>
                    {result && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="space-y-6"
                        >
                            {/* Country & Summary Header */}
                            <div className="glass-card p-6">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                    <div className="flex items-center gap-3">
                                        <span className="text-3xl">{selectedCountryData.flag}</span>
                                        <div>
                                            <h2 className="text-lg font-semibold text-white">{result.country?.name || selectedCountryData.name} Market Insights</h2>
                                            <p className="text-gray-500 text-sm">Real-time data • {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {result.cached && (
                                            <span className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-lg text-xs">Cached</span>
                                        )}
                                        <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-lg text-xs">
                                            {result.skills?.length || 0} skills analyzed
                                        </span>
                                    </div>
                                </div>

                                {/* Stats Grid */}
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                    <div className="p-4 bg-purple-500/5 border border-purple-500/20 rounded-xl">
                                        <div className="flex items-center gap-2 text-purple-400 mb-2">
                                            {Icons.chart('w-5 h-5')}
                                            <span className="text-xs font-medium uppercase tracking-wider">Demand</span>
                                        </div>
                                        <div className="text-2xl font-bold text-white">{result.summary?.averageDemand || 85}%</div>
                                        <div className="text-xs text-gray-500">{result.summary?.demandLevel || 'High'}</div>
                                    </div>
                                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                                        <div className="flex items-center gap-2 text-emerald-400 mb-2">
                                            {Icons.trending('w-5 h-5')}
                                            <span className="text-xs font-medium uppercase tracking-wider">Growth</span>
                                        </div>
                                        <div className="text-2xl font-bold text-white">+{result.summary?.averageGrowth || 12}%</div>
                                        <div className="text-xs text-gray-500">{result.summary?.growthTrend || 'YoY'}</div>
                                    </div>
                                    <div className="p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl">
                                        <div className="flex items-center gap-2 text-blue-400 mb-2">
                                            {Icons.briefcase('w-5 h-5')}
                                            <span className="text-xs font-medium uppercase tracking-wider">Open Jobs</span>
                                        </div>
                                        <div className="text-2xl font-bold text-white">{formatNumber(result.summary?.totalJobOpenings)}</div>
                                        <div className="text-xs text-gray-500">Active listings</div>
                                    </div>
                                    <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                                        <div className="flex items-center gap-2 text-amber-400 mb-2">
                                            {Icons.currency('w-5 h-5')}
                                            <span className="text-xs font-medium uppercase tracking-wider">Salary</span>
                                        </div>
                                        <div className="text-2xl font-bold text-white">
                                            {result.summary?.salaryRange?.formatted || formatSalary(result.summary?.salaryRange?.median, selectedCountryData.currencySymbol)}
                                        </div>
                                        <div className="text-xs text-gray-500">Median ({result.country?.currency || 'USD'})</div>
                                    </div>
                                </div>
                            </div>

                            {/* Hot & Emerging Skills */}
                            {(result.hotSkills?.length > 0 || result.emergingSkills?.length > 0) && (
                                <div className="grid md:grid-cols-2 gap-6">
                                    {result.hotSkills?.length > 0 && (
                                        <div className="glass-card p-6">
                                            <h3 className="flex items-center gap-2 text-base font-semibold text-white mb-4">
                                                <span className="w-7 h-7 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
                                                    {Icons.fire('w-4 h-4 text-orange-400')}
                                                </span>
                                                Hot Skills
                                            </h3>
                                            <div className="flex flex-wrap gap-2">
                                                {result.hotSkills.map(skill => (
                                                    <span key={skill} className="px-3 py-1.5 bg-orange-500/10 text-orange-300 rounded-lg text-sm border border-orange-500/20">
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {result.emergingSkills?.length > 0 && (
                                        <div className="glass-card p-6">
                                            <h3 className="flex items-center gap-2 text-base font-semibold text-white mb-4">
                                                <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                                                    {Icons.sparkles('w-4 h-4 text-emerald-400')}
                                                </span>
                                                Emerging Skills
                                            </h3>
                                            <div className="flex flex-wrap gap-2">
                                                {result.emergingSkills.map(skill => (
                                                    <span key={skill} className="px-3 py-1.5 bg-emerald-500/10 text-emerald-300 rounded-lg text-sm border border-emerald-500/20">
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Skill Details */}
                            {result.skills?.length > 0 && (
                                <div className="glass-card p-6">
                                    <h3 className="flex items-center gap-2 text-base font-semibold text-white mb-5">
                                        <span className="w-7 h-7 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
                                            {Icons.chart('w-4 h-4 text-primary')}
                                        </span>
                                        Skill-by-Skill Analysis
                                    </h3>
                                    <div className="space-y-3">
                                        {result.skills.map((skill, idx) => {
                                            const demandStyle = getDemandStyle(skill.demand);
                                            const growthStyle = getGrowthStyle(skill.growthRate);
                                            const currencySymbol = skill.currencySymbol || selectedCountryData.currencySymbol;
                                            
                                            return (
                                                <motion.div
                                                    key={skill.skill}
                                                    className="p-4 bg-white/[0.02] rounded-xl border border-white/[0.04] hover:border-white/[0.08] transition-all"
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ delay: idx * 0.05 }}
                                                >
                                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center text-white font-semibold text-sm border border-primary/20">
                                                                {skill.skill?.charAt(0)?.toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-medium text-white capitalize">{skill.skill}</h4>
                                                                <p className="text-sm text-gray-500">
                                                                    {formatNumber(skill.jobOpenings)} jobs • {formatSalary(skill.salary?.median, currencySymbol)} median
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-3 flex-wrap">
                                                            <span className={`px-3 py-1.5 rounded-lg text-xs font-medium ${demandStyle.bg} ${demandStyle.color} border ${demandStyle.border}`}>
                                                                {skill.demand}% Demand
                                                            </span>
                                                            <span className={`text-sm ${growthStyle.color} flex items-center gap-1`}>
                                                                <span>{growthStyle.icon}</span>
                                                                <span>+{skill.growthRate}%</span>
                                                            </span>
                                                        </div>
                                                    </div>
                                                    
                                                    {/* Expandable details */}
                                                    {(skill.hotRoles?.length > 0 || skill.topCompanies?.length > 0) && (
                                                        <div className="mt-4 pt-4 border-t border-white/[0.04] grid md:grid-cols-2 gap-4">
                                                            {skill.hotRoles?.length > 0 && (
                                                                <div>
                                                                    <p className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
                                                                        {Icons.briefcase('w-3 h-3')}
                                                                        Popular Roles
                                                                    </p>
                                                                    <div className="flex flex-wrap gap-1.5">
                                                                        {skill.hotRoles.slice(0, 3).map(role => (
                                                                            <span key={role} className="px-2 py-1 bg-white/[0.04] text-gray-400 rounded text-xs">
                                                                                {role}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                            {skill.topCompanies?.length > 0 && (
                                                                <div>
                                                                    <p className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
                                                                        {Icons.building('w-3 h-3')}
                                                                        Top Companies Hiring
                                                                    </p>
                                                                    <div className="flex flex-wrap gap-1.5">
                                                                        {skill.topCompanies.slice(0, 4).map(company => (
                                                                            <span key={company} className="px-2 py-1 bg-white/[0.04] text-gray-400 rounded text-xs">
                                                                                {company}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    {/* Salary Range Bar */}
                                                    {skill.salary?.min && skill.salary?.max && (
                                                        <div className="mt-4 pt-4 border-t border-white/[0.04]">
                                                            <p className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
                                                                {Icons.currency('w-3 h-3')}
                                                                Salary Range ({result.country?.currency || 'USD'})
                                                            </p>
                                                            <div className="flex items-center gap-3">
                                                                <span className="text-xs text-gray-400">{formatSalary(skill.salary.min, currencySymbol)}</span>
                                                                <div className="flex-1 h-2 bg-white/[0.05] rounded-full overflow-hidden">
                                                                    <div 
                                                                        className="h-full bg-gradient-to-r from-primary/50 to-primary rounded-full"
                                                                        style={{ width: `${Math.min(100, (skill.salary.median / skill.salary.max) * 100)}%` }}
                                                                    />
                                                                </div>
                                                                <span className="text-xs text-gray-400">{formatSalary(skill.salary.max, currencySymbol)}</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Recommendations */}
                            {result.recommendations?.length > 0 && (
                                <div className="glass-card p-6">
                                    <h3 className="flex items-center gap-2 text-base font-semibold text-white mb-5">
                                        <span className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
                                            {Icons.lightbulb('w-4 h-4 text-violet-400')}
                                        </span>
                                        Career Recommendations
                                    </h3>
                                    <div className="space-y-3">
                                        {result.recommendations.map((rec, idx) => (
                                            <div 
                                                key={idx}
                                                className={`p-4 rounded-xl border ${
                                                    rec.priority === 'high' 
                                                        ? 'bg-amber-500/5 border-amber-500/20' 
                                                        : rec.priority === 'medium'
                                                            ? 'bg-blue-500/5 border-blue-500/20'
                                                            : 'bg-white/[0.02] border-white/[0.06]'
                                                }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                                        rec.priority === 'high' 
                                                            ? 'bg-amber-500/20 text-amber-400' 
                                                            : rec.priority === 'medium'
                                                                ? 'bg-blue-500/20 text-blue-400'
                                                                : 'bg-gray-500/20 text-gray-400'
                                                    }`}>
                                                        {rec.priority?.toUpperCase() || 'TIP'}
                                                    </span>
                                                    <p className="text-gray-300 text-sm flex-1">{rec.message}</p>
                                                </div>
                                                {rec.suggestedSkills?.length > 0 && (
                                                    <div className="mt-3 ml-12 flex flex-wrap gap-2">
                                                        {rec.suggestedSkills.map(skill => (
                                                            <span key={skill} className="px-2 py-1 bg-primary/10 text-primary rounded text-xs">
                                                                + {skill}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Data Sources */}
                            <div className="text-center text-xs text-gray-600 py-4 space-y-1">
                                {result.dataSource && <p className="text-gray-500">{result.dataSource}</p>}
                                <p>Last updated: {result.lastUpdated ? new Date(result.lastUpdated).toLocaleString() : new Date().toLocaleString()}</p>
                            </div>

                            {/* Reset */}
                            <div className="flex justify-center">
                                <motion.button
                                    onClick={() => {
                                        setResult(null);
                                        setSelectedSkills([]);
                                        setSkills('');
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    className="px-6 py-2.5 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-xl text-gray-400 text-sm transition-all flex items-center gap-2"
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    Analyze Different Skills
                                </motion.button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </section>
    );
}
