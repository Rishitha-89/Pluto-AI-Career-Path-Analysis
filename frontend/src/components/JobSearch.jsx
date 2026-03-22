/**
 * JobSearch Component
 * 
 * Real-time job search with advanced filtering, match scoring,
 * and integration with market intelligence data.
 * 
 * Features:
 * - Multi-platform job aggregation
 * - Skill-based match scoring
 * - Advanced filtering (country, work mode, salary, experience)
 * - Job saving and alerts
 * - Integration with Market Intel for salary benchmarks
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

// ============================================================================
// CUSTOM ICONS (Matching MarketIntel/Observatory Pattern)
// ============================================================================

const Icons = {
    back: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
    ),
    search: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
    ),
    filter: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
    ),
    mapPin: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    ),
    building: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
    ),
    dollar: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    clock: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    briefcase: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
    ),
    externalLink: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
    ),
    bookmark: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
    ),
    bookmarkFilled: (className) => (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
            <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
    ),
    bell: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
    ),
    refresh: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
    ),
    trending: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
    ),
    globe: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    laptop: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
    ),
    chevronDown: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
    ),
    chevronUp: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
        </svg>
    ),
    x: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
    ),
    sparkles: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
    ),
    zap: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
    ),
    check: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    sliders: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
    ),
    loader: (className) => (
        <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
    ),
    jobs: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
    ),
    remote: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    platforms: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
        </svg>
    ),
    home: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
    ),
    shuffle: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
        </svg>
    ),
    user: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
    ),
    calendar: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
    ),
    checkmark: (className) => (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
    )
};

// ============================================================================
// CUSTOM DROPDOWN COMPONENT
// ============================================================================

const CustomDropdown = ({ value, onChange, options, placeholder, icon: IconComponent, className = '' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = React.useRef(null);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find(opt => opt.value === value);

    return (
        <div ref={dropdownRef} className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-left hover:bg-white/10 hover:border-white/20 transition-all focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
            >
                <div className="flex items-center gap-2 min-w-0">
                    {IconComponent && <span className="flex-shrink-0 text-gray-400">{IconComponent('w-4 h-4')}</span>}
                    <span className={`truncate ${selectedOption ? 'text-white' : 'text-gray-500'}`}>
                        {selectedOption?.label || placeholder}
                    </span>
                </div>
                <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex-shrink-0"
                >
                    {Icons.chevronDown('w-4 h-4 text-gray-500')}
                </motion.div>
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute z-50 w-full mt-2 bg-gray-900 border border-white/10 rounded-xl shadow-xl overflow-hidden"
                    >
                        <div className="max-h-60 overflow-y-auto py-1 scrollbar-thin scrollbar-thumb-white/10">
                            {options.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(option.value);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                                        value === option.value
                                            ? 'bg-indigo-600/20 text-indigo-400'
                                            : 'text-gray-300 hover:bg-white/5'
                                    }`}
                                >
                                    {option.icon && <span className="flex-shrink-0">{option.icon('w-4 h-4')}</span>}
                                    <span className="truncate">{option.label}</span>
                                    {option.sublabel && (
                                        <span className="ml-auto text-xs text-gray-500">{option.sublabel}</span>
                                    )}
                                    {value === option.value && (
                                        <span className="ml-auto">{Icons.checkmark('w-4 h-4 text-indigo-400')}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

// Animation variants matching MarketIntel/Observatory
const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1 }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
};

const pulseVariants = {
    pulse: {
        scale: [1, 1.05, 1],
        opacity: [1, 0.8, 1],
        transition: { duration: 2, repeat: Infinity }
    }
};

// ============================================================================
// CONSTANTS
// ============================================================================

const WORK_MODE_OPTIONS = {
    remote: { icon: Icons.laptop, label: 'Remote' },
    hybrid: { icon: Icons.refresh, label: 'Hybrid' },
    onsite: { icon: Icons.building, label: 'On-site' },
    'on-site': { icon: Icons.building, label: 'On-site' }
};

const SOURCE_LOGOS = {
    linkedin: Icons.briefcase,
    linkedin_api: Icons.briefcase,
    indeed: Icons.search,
    indeed_api: Icons.search,
    indeed_rss: Icons.search,
    glassdoor: Icons.sparkles,
    naukri: Icons.globe,
    internshala: Icons.user,
    internshala_jobs: Icons.user,
    remoteok: Icons.globe,
    weworkremotely: Icons.laptop,
    wellfound: Icons.zap,
    aggregated: Icons.platforms,
    jsearch: Icons.search
};

// Helper to clean source name for display
const cleanSourceName = (source) => {
    if (!source) return 'Unknown';
    return source
        .replace(/_api$/i, '')
        .replace(/_rss$/i, '')
        .replace(/_jobs$/i, '')
        .replace(/^jsearch$/i, 'Indeed')
        .replace(/^aggregated$/i, 'Multi-Source')
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
};

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const MatchBadge = ({ score }) => {
    const getColors = (score) => {
        if (score >= 85) return { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' };
        if (score >= 70) return { bg: 'bg-indigo-500/20', text: 'text-indigo-400', border: 'border-indigo-500/30' };
        if (score >= 50) return { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30' };
        return { bg: 'bg-white/10', text: 'text-gray-400', border: 'border-white/10' };
    };

    const colors = getColors(score);

    return (
        <div className={`px-3 py-1.5 rounded-full ${colors.bg} ${colors.text} ${colors.border} border text-sm font-semibold flex items-center gap-1.5`}>
            {score >= 85 && Icons.sparkles('w-3.5 h-3.5')}
            {score}% Match
        </div>
    );
};

const FilterChip = ({ label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 ${
            active
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                : 'bg-white/5 text-gray-400 hover:bg-white/10 border border-white/5'
        }`}
    >
        {label}
    </button>
);

const SkillTag = ({ skill, matched }) => (
    <span
        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
            matched
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-white/5 text-gray-400 border border-white/10'
        }`}
    >
        {matched && Icons.check('w-3 h-3 inline mr-1')}
        {skill}
    </span>
);

const JobCard = ({ job, userSkills = [], onSave, onUnsave, isSaved }) => {
    const [expanded, setExpanded] = useState(false);
    
    // Normalize job data - handle both snake_case (DB) and camelCase (API) formats
    const normalizedJob = {
        id: job.id || job.externalId,
        title: job.title,
        company: job.company,
        location: job.location,
        country: job.country,
        source: job.source,
        workMode: job.workMode || job.work_mode,
        jobType: job.jobType || job.job_type,
        experienceLevel: job.experienceLevel || job.experience_level,
        salaryMin: job.salaryMin || job.salary_min,
        salaryMax: job.salaryMax || job.salary_max,
        currency: job.currency || job.salary_currency || 'USD',
        salaryDisplay: job.salaryDisplay || job.salary_display,
        skills: job.skills || [],
        description: job.description,
        applyUrl: job.applyUrl || job.apply_url,
        postedDate: job.postedDate || job.posted_date,
        matchScore: job.matchScore,
        isFeatured: job.isFeatured || job.is_featured,
        companyLogo: job.companyLogo || job.company_logo
    };
    
    const workMode = WORK_MODE_OPTIONS[normalizedJob.workMode?.toLowerCase()] || { icon: Icons.briefcase, label: normalizedJob.jobType || 'Full-time' };

    const matchedSkills = useMemo(() => {
        if (!userSkills.length || !normalizedJob.skills?.length) return [];
        return normalizedJob.skills.filter(skill =>
            userSkills.some(us => us.toLowerCase() === skill.toLowerCase())
        );
    }, [userSkills, normalizedJob.skills]);

    const formatSalary = () => {
        if (normalizedJob.salaryDisplay) return normalizedJob.salaryDisplay;
        if (normalizedJob.salaryMin && normalizedJob.salaryMax) {
            const currency = normalizedJob.currency;
            const formatNum = (n) => {
                if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
                if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
                return n.toString();
            };
            return `${currency} ${formatNum(normalizedJob.salaryMin)} - ${formatNum(normalizedJob.salaryMax)}`;
        }
        return null;
    };

    const postedDate = normalizedJob.postedDate ? new Date(normalizedJob.postedDate) : null;
    const daysAgo = postedDate ? Math.floor((Date.now() - postedDate) / (1000 * 60 * 60 * 24)) : null;

    return (
        <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-indigo-500/30 transition-all group">
            {/* Header */}
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-gray-400">{(SOURCE_LOGOS[normalizedJob.source?.toLowerCase()] || Icons.briefcase)('w-4 h-4')}</span>
                        <span className="text-xs text-gray-500 uppercase tracking-wide">{cleanSourceName(normalizedJob.source)}</span>
                        {normalizedJob.isFeatured && (
                            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs rounded-full flex items-center gap-1">
                                {Icons.zap('w-3 h-3')} Featured
                            </span>
                        )}
                    </div>
                    <h3 className="text-lg font-semibold text-white truncate group-hover:text-indigo-400 transition-colors">
                        {normalizedJob.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-2 text-gray-400 text-sm">
                        <span className="flex items-center gap-1">
                            {Icons.building('w-4 h-4')}
                            {normalizedJob.company || 'Company'}
                        </span>
                        <span className="flex items-center gap-1">
                            {Icons.mapPin('w-4 h-4')}
                            {normalizedJob.location || normalizedJob.country}
                        </span>
                    </div>
                </div>
                
                <div className="flex flex-col items-end gap-2">
                    {normalizedJob.matchScore && <MatchBadge score={normalizedJob.matchScore} />}
                    <button
                        onClick={() => isSaved ? onUnsave(normalizedJob.id) : onSave(normalizedJob.id, normalizedJob)}
                        className={`p-2 rounded-lg transition-all ${
                            isSaved
                                ? 'bg-indigo-500/20 text-indigo-400'
                                : 'bg-white/5 text-gray-500 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        {isSaved ? Icons.bookmarkFilled('w-5 h-5') : Icons.bookmark('w-5 h-5')}
                    </button>
                </div>
            </div>

            {/* Meta Row */}
            <div className="flex flex-wrap items-center gap-3 mt-4">
                <span className="flex items-center gap-1.5 text-sm text-gray-400 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
                    {workMode.icon('w-4 h-4')}
                    {workMode.label}
                </span>
                {normalizedJob.experienceLevel && (
                    <span className="flex items-center gap-1.5 text-sm text-gray-400 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
                        {Icons.briefcase('w-4 h-4')}
                        {normalizedJob.experienceLevel}
                    </span>
                )}
                {formatSalary() && (
                    <span className="flex items-center gap-1.5 text-sm text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                        {Icons.dollar('w-4 h-4')}
                        {formatSalary()}
                    </span>
                )}
                {daysAgo !== null && (
                    <span className="flex items-center gap-1.5 text-sm text-gray-500 ml-auto">
                        {Icons.clock('w-4 h-4')}
                        {daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : `${daysAgo}d ago`}
                    </span>
                )}
            </div>

            {/* Skills */}
            {normalizedJob.skills?.length > 0 && (
                <div className="mt-4">
                    <div className="flex flex-wrap gap-2">
                        {normalizedJob.skills.slice(0, expanded ? undefined : 5).map((skill, i) => (
                            <SkillTag
                                key={i}
                                skill={skill}
                                matched={matchedSkills.includes(skill)}
                            />
                        ))}
                        {!expanded && normalizedJob.skills.length > 5 && (
                            <button
                                onClick={() => setExpanded(true)}
                                className="text-xs text-indigo-400 hover:text-indigo-300"
                            >
                                +{normalizedJob.skills.length - 5} more
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Description Preview */}
            {normalizedJob.description && (
                <p className="mt-4 text-sm text-gray-500 line-clamp-2">
                    {normalizedJob.description}
                </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 mt-5 pt-4 border-t border-white/10">
                <a
                    href={normalizedJob.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                        if (!normalizedJob.applyUrl) {
                            e.preventDefault();
                            alert('No application link available for this job');
                        }
                    }}
                    className="flex-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 py-2.5 px-4 rounded-xl font-medium text-center transition-all flex items-center justify-center gap-2 border border-indigo-500/20"
                >
                    Apply Now
                    {Icons.externalLink('w-4 h-4')}
                </a>
                <button
                    onClick={() => setExpanded(!expanded)}
                    className="p-2.5 bg-white/5 rounded-xl text-gray-500 hover:bg-white/10 hover:text-white transition-all border border-white/5"
                >
                    {expanded ? Icons.chevronUp('w-5 h-5') : Icons.chevronDown('w-5 h-5')}
                </button>
            </div>
        </div>
    );
};

const FilterPanel = ({ filters, setFilters, filterOptions, onApply, onClear }) => {
    // Map work modes to SVG icons
    const workModeIcons = {
        remote: Icons.home,
        hybrid: Icons.shuffle,
        onsite: Icons.building
    };

    // Build country options with globe icon
    const countryOptions = useMemo(() => [
        { value: '', label: 'All Countries', icon: Icons.globe },
        ...(filterOptions?.countries?.map(c => ({
            value: c.code,
            label: c.name,
            icon: Icons.mapPin
        })) || [])
    ], [filterOptions?.countries]);

    // Build work mode options
    const workModeOptions = useMemo(() => [
        { value: '', label: 'All Modes', icon: Icons.briefcase },
        ...(filterOptions?.workModes?.map(m => ({
            value: m.value,
            label: m.label,
            icon: workModeIcons[m.value] || Icons.briefcase
        })) || [])
    ], [filterOptions?.workModes]);

    // Build experience options
    const experienceOptions = useMemo(() => [
        { value: '', label: 'All Levels', icon: Icons.user },
        ...(filterOptions?.experienceLevels?.map(l => ({
            value: l.value,
            label: l.label,
            sublabel: l.years,
            icon: Icons.user
        })) || [])
    ], [filterOptions?.experienceLevels]);

    // Build posted within options
    const postedOptions = useMemo(() => [
        { value: '', label: 'Any time', icon: Icons.calendar },
        ...(filterOptions?.postedWithin?.map(p => ({
            value: p.value.toString(),
            label: p.label,
            icon: Icons.clock
        })) || [])
    ], [filterOptions?.postedWithin]);

    return (
        <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-2xl bg-white/5 border border-white/10 p-6 mb-6 overflow-visible"
        >
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    {Icons.sliders('w-5 h-5 text-indigo-400')}
                    Advanced Filters
                </h3>
                <button
                    onClick={onClear}
                    className="text-sm text-gray-500 hover:text-white transition-colors"
                >
                    Clear all
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Country */}
                <div>
                    <label className="block text-sm text-gray-400 mb-2">Country</label>
                    <CustomDropdown
                        value={filters.country || ''}
                        onChange={(val) => setFilters({ ...filters, country: val })}
                        options={countryOptions}
                        placeholder="All Countries"
                        icon={Icons.globe}
                    />
                </div>

                {/* Work Mode */}
                <div>
                    <label className="block text-sm text-gray-400 mb-2">Work Mode</label>
                    <CustomDropdown
                        value={filters.workMode || ''}
                        onChange={(val) => setFilters({ ...filters, workMode: val })}
                        options={workModeOptions}
                        placeholder="All Modes"
                        icon={Icons.briefcase}
                    />
                </div>

                {/* Experience Level */}
                <div>
                    <label className="block text-sm text-gray-400 mb-2">Experience</label>
                    <CustomDropdown
                        value={filters.experienceLevel || ''}
                        onChange={(val) => setFilters({ ...filters, experienceLevel: val })}
                        options={experienceOptions}
                        placeholder="All Levels"
                        icon={Icons.user}
                    />
                </div>

                {/* Posted Within */}
                <div>
                    <label className="block text-sm text-gray-400 mb-2">Posted</label>
                    <CustomDropdown
                        value={filters.postedWithin || ''}
                        onChange={(val) => setFilters({ ...filters, postedWithin: val })}
                        options={postedOptions}
                        placeholder="Any time"
                        icon={Icons.calendar}
                    />
                </div>
            </div>

            <div className="flex justify-end mt-5">
                <button
                    onClick={onApply}
                    className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors"
                >
                    Apply Filters
                </button>
            </div>
        </motion.div>
    );
};

// Default trending roles when API doesn't return any
const DEFAULT_TRENDING_ROLES = [
    { role: 'React Developer', count: 2840 },
    { role: 'Data Scientist', count: 2156 },
    { role: 'DevOps Engineer', count: 1892 },
    { role: 'Full Stack Developer', count: 3421 },
    { role: 'Machine Learning Engineer', count: 1567 },
    { role: 'Cloud Architect', count: 1234 },
    { role: 'Product Manager', count: 1890 },
    { role: 'UI/UX Designer', count: 1456 }
];

const TrendingRoles = ({ roles, onSelect }) => {
    const displayRoles = roles?.length > 0 ? roles : DEFAULT_TRENDING_ROLES;
    
    return (
        <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                {Icons.trending('w-5 h-5 text-emerald-400')}
                Trending Roles
            </h3>
            <div className="space-y-2">
                {displayRoles.map((role, i) => (
                    <button
                        key={i}
                        onClick={() => onSelect(role.role)}
                        className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-left group border border-white/5"
                    >
                        <span className="text-gray-300 group-hover:text-white text-sm">{role.role}</span>
                        <span className="text-xs text-gray-500 bg-white/5 px-2 py-0.5 rounded-full border border-white/5">
                            {role.count?.toLocaleString() || '100+'}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
};

// Toast notification component
const Toast = ({ message, type, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 4000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const colors = {
        success: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400',
        error: 'bg-red-500/20 border-red-500/30 text-red-400',
        info: 'bg-indigo-500/20 border-indigo-500/30 text-indigo-400'
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={`fixed top-6 left-1/2 z-[100] px-6 py-3 rounded-xl border backdrop-blur-sm flex items-center gap-3 ${colors[type]}`}
        >
            {type === 'success' && Icons.check('w-5 h-5')}
            {type === 'error' && Icons.x('w-5 h-5')}
            {type === 'info' && Icons.bell('w-5 h-5')}
            <span className="font-medium">{message}</span>
            <button onClick={onClose} className="ml-2 hover:opacity-70">
                {Icons.x('w-4 h-4')}
            </button>
        </motion.div>
    );
};

const CreateAlertModal = ({ isOpen, onClose, query, filters, onSuccess, onError }) => {
    const [alertName, setAlertName] = useState('');
    const [frequency, setFrequency] = useState('daily');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const queryClient = useQueryClient();

    const handleSubmit = async () => {
        if (!query || !query.trim()) {
            onError?.('Please search for jobs first before creating an alert.');
            onClose();
            return;
        }
        
        setIsSubmitting(true);
        try {
            await api.post('/api/job-search/alerts', {
                name: alertName || `${query} jobs`,
                roleQuery: query.trim(),
                filters: filters || {},
                frequency
            });
            
            queryClient.invalidateQueries(['jobAlerts']);
            const message = frequency === 'instant' 
                ? 'Alert created! Check your email for matching jobs.' 
                : 'Job alert created successfully!';
            onSuccess?.(message);
            setAlertName('');
            setFrequency('daily');
            onClose();
        } catch (error) {
            console.error('Create alert error:', error);
            onError?.(error.message || 'Failed to create alert. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-md w-full"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                        {Icons.bell('w-5 h-5 text-indigo-400')}
                        Create Job Alert
                    </h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-white">
                        {Icons.x('w-5 h-5')}
                    </button>
                </div>

                <p className="text-gray-400 text-sm mb-4">
                    Get notified when new jobs matching "{query}" are posted.
                </p>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm text-gray-400 mb-2">Alert Name</label>
                        <input
                            type="text"
                            value={alertName}
                            onChange={(e) => setAlertName(e.target.value)}
                            placeholder={`${query} jobs`}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-gray-400 mb-2">Notification Frequency</label>
                        <div className="flex gap-2">
                            {['instant', 'daily', 'weekly'].map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setFrequency(f)}
                                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                                        frequency === f
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-white/5 text-gray-400 hover:bg-white/10'
                                    }`}
                                >
                                    {f.charAt(0).toUpperCase() + f.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex gap-3 mt-6">
                    <button
                        onClick={onClose}
                        className="flex-1 bg-white/5 text-white py-2.5 rounded-xl font-medium hover:bg-white/10 transition-colors border border-white/10"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {isSubmitting ? (
                            Icons.loader('w-4 h-4')
                        ) : (
                            Icons.bell('w-4 h-4')
                        )}
                        Create Alert
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const JobSearch = ({ onBack }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [submittedQuery, setSubmittedQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [showAlertModal, setShowAlertModal] = useState(false);
    const [filters, setFilters] = useState({});
    const [savedJobIds, setSavedJobIds] = useState(new Set());
    const [userSkills, setUserSkills] = useState([]);
    const [toast, setToast] = useState(null); // { message, type }

    const queryClient = useQueryClient();

    // Fetch filter options
    const { data: filterOptions } = useQuery({
        queryKey: ['jobFilters'],
        queryFn: async () => {
            const res = await api.get('/api/job-search/filters');
            return res.data.filters;
        },
        staleTime: 1000 * 60 * 60 // 1 hour
    });

    // Fetch trending roles
    const { data: trendingData } = useQuery({
        queryKey: ['trendingRoles', filters.country],
        queryFn: async () => {
            const res = await api.get('/api/job-search/trending', {
                params: { country: filters.country }
            });
            return res.data.roles;
        },
        staleTime: 1000 * 60 * 5 // 5 minutes
    });

    // Fetch job stats
    const { data: statsData } = useQuery({
        queryKey: ['jobStats', filters.country],
        queryFn: async () => {
            const res = await api.get('/api/job-search/stats', {
                params: { country: filters.country }
            });
            return res.data.stats;
        },
        staleTime: 1000 * 60 * 5
    });

    // Main job search query
    const { data: searchResults, isLoading, isFetching, refetch } = useQuery({
        queryKey: ['jobSearch', submittedQuery, filters],
        queryFn: async () => {
            // Build params object, filtering out undefined/empty values
            const rawParams = {
                q: submittedQuery,
                skills: filters.skills?.length ? filters.skills.join(',') : null,
                sources: filters.sources?.length ? filters.sources.join(',') : null,
                country: filters.country || null,
                workMode: filters.workMode || null,
                experienceLevel: filters.experienceLevel || null,
                postedWithin: filters.postedWithin || null
            };
            // Remove null/undefined values before passing to URLSearchParams
            const params = Object.fromEntries(
                Object.entries(rawParams).filter(([_, v]) => v != null)
            );
            const res = await api.get('/api/job-search/search', { params });
            return res.data;
        },
        enabled: !!submittedQuery,
        staleTime: 1000 * 60 * 2 // 2 minutes
    });

    // Fetch saved jobs
    const { data: savedJobs } = useQuery({
        queryKey: ['savedJobs'],
        queryFn: async () => {
            const res = await api.get('/api/job-search/saved');
            return res.data;
        },
        onSuccess: (data) => {
            if (data?.jobs) {
                setSavedJobIds(new Set(data.jobs.map(j => j.id)));
            }
        }
    });

    // Fetch user profile for skills
    useEffect(() => {
        const fetchUserProfile = async () => {
            try {
                const res = await api.get('/api/auth/me');
                if (res.data?.user?.skills) {
                    setUserSkills(res.data.user.skills);
                }
            } catch (e) {
                // Not logged in
            }
        };
        fetchUserProfile();
    }, []);

    // Save/unsave mutations
    const saveMutation = useMutation({
        mutationFn: ({ jobId, jobData }) => api.post(`/api/job-search/save/${jobId}`, { jobData }),
        onSuccess: (_, { jobId }) => {
            setSavedJobIds(prev => new Set([...prev, jobId]));
            queryClient.invalidateQueries(['savedJobs']);
            setToast({ message: 'Job saved!', type: 'success' });
        },
        onError: () => {
            setToast({ message: 'Failed to save job', type: 'error' });
        }
    });

    const unsaveMutation = useMutation({
        mutationFn: (jobId) => api.delete(`/api/job-search/save/${jobId}`),
        onSuccess: (_, jobId) => {
            setSavedJobIds(prev => {
                const next = new Set(prev);
                next.delete(jobId);
                return next;
            });
            queryClient.invalidateQueries(['savedJobs']);
            setToast({ message: 'Job removed from saved', type: 'info' });
        }
    });

    // Refresh mutation
    const refreshMutation = useMutation({
        mutationFn: (query) => api.post('/api/job-search/refresh', { query, country: filters.country || 'US' }),
        onSuccess: () => {
            refetch();
        }
    });

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            setSubmittedQuery(searchQuery.trim());
        }
    };

    const handleTrendingSelect = (role) => {
        setSearchQuery(role);
        setSubmittedQuery(role);
    };

    const clearFilters = () => {
        setFilters({});
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">
            {/* Header - Matching MarketObservatory style */}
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
                                    {Icons.jobs('w-6 h-6 text-indigo-400')}
                                    Job Search
                                </h1>
                                <p className="text-sm text-gray-500">Real-time aggregation from 8+ platforms</p>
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
                            
                            {/* Refresh button */}
                            <button
                                onClick={() => submittedQuery && refreshMutation.mutate(submittedQuery)}
                                disabled={!submittedQuery || refreshMutation.isPending}
                                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors disabled:opacity-50"
                            >
                                <motion.div
                                    animate={refreshMutation.isPending ? { rotate: 360 } : {}}
                                    transition={{ duration: 1, repeat: refreshMutation.isPending ? Infinity : 0, ease: 'linear' }}
                                >
                                    {Icons.refresh('w-5 h-5 text-gray-400')}
                                </motion.div>
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">

                {/* Search Bar */}
                <motion.form
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    onSubmit={handleSearch}
                    className="relative mb-6"
                >
                    <div className="flex gap-2">
                        <div className="flex-1 relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2">
                                {Icons.search('w-5 h-5 text-gray-500')}
                            </div>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search for jobs... (e.g., React Developer, Data Scientist)"
                                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-medium transition-all disabled:opacity-50 flex items-center gap-2 border border-white/10"
                        >
                            {isLoading ? Icons.loader('w-4 h-4') : Icons.search('w-4 h-4')}
                            <span className="hidden sm:inline">Search</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowFilters(!showFilters)}
                            className={`bg-white/5 text-white px-3 py-3 rounded-xl hover:bg-white/10 transition-all border border-white/10 ${showFilters ? 'ring-2 ring-indigo-500/50 bg-indigo-500/10' : ''}`}
                        >
                            {Icons.filter('w-4 h-4')}
                        </button>
                    </div>
                </motion.form>

                {/* Filters Panel */}
                <AnimatePresence>
                    {showFilters && (
                        <FilterPanel
                            filters={filters}
                            setFilters={setFilters}
                            filterOptions={filterOptions}
                            onApply={() => {
                                if (submittedQuery) refetch();
                            }}
                            onClear={clearFilters}
                        />
                    )}
                </AnimatePresence>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Sidebar */}
                    <div className="lg:col-span-3 space-y-6">
                        <TrendingRoles roles={trendingData} onSelect={handleTrendingSelect} />
                        
                        {/* Quick Actions */}
                        {submittedQuery && (
                            <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
                                <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                                <div className="space-y-2">
                                    <button
                                        onClick={() => setShowAlertModal(true)}
                                        className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-left border border-white/5"
                                    >
                                        {Icons.bell('w-5 h-5 text-indigo-400')}
                                        <span className="text-gray-300">Create Alert</span>
                                    </button>
                                    <button
                                        onClick={() => refreshMutation.mutate(submittedQuery)}
                                        disabled={refreshMutation.isPending}
                                        className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-left border border-white/5 disabled:opacity-50"
                                    >
                                        <motion.div
                                            animate={refreshMutation.isPending ? { rotate: 360 } : {}}
                                            transition={{ duration: 1, repeat: refreshMutation.isPending ? Infinity : 0, ease: 'linear' }}
                                        >
                                            {Icons.refresh('w-5 h-5 text-emerald-400')}
                                        </motion.div>
                                        <span className="text-gray-300">Refresh Results</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Results */}
                    <div className="lg:col-span-9">
                        {/* Results Header */}
                        {submittedQuery && (
                            <div className="flex items-center justify-between mb-4">
                                <div className="text-gray-400">
                                    {isLoading ? (
                                        <span className="flex items-center gap-2">
                                            {Icons.loader('w-4 h-4')}
                                            Searching...
                                        </span>
                                    ) : (
                                        <span>
                                            Found <span className="text-white font-semibold">{searchResults?.pagination?.total || 0}</span> jobs for "{submittedQuery}"
                                        </span>
                                    )}
                                </div>
                                {isFetching && !isLoading && (
                                    <span className="text-sm text-indigo-400 flex items-center gap-1">
                                        {Icons.loader('w-3 h-3')}
                                        Updating...
                                    </span>
                                )}
                            </div>
                        )}

                        {/* Job Cards */}
                        <div className="space-y-4">
                            {searchResults?.jobs?.map((job, index) => (
                                <motion.div
                                    key={job.id || job.externalId || `${job.title}-${job.company}`}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                >
                                    <JobCard
                                        job={job}
                                        userSkills={userSkills}
                                        isSaved={savedJobIds.has(job.id || job.externalId)}
                                        onSave={(id, jobData) => saveMutation.mutate({ jobId: id, jobData })}
                                        onUnsave={(id) => unsaveMutation.mutate(id)}
                                    />
                                </motion.div>
                            ))}

                        </div>

                        {/* Empty State */}
                        {!isLoading && submittedQuery && (!searchResults?.jobs || searchResults.jobs.length === 0) && (
                            <div className="text-center py-16">
                                <div className="text-6xl mb-4">🔍</div>
                                <h3 className="text-xl font-semibold text-white mb-2">No jobs found</h3>
                                <p className="text-gray-500 mb-6">Try adjusting your search or filters</p>
                                <button
                                    onClick={() => refreshMutation.mutate(submittedQuery)}
                                    className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors inline-flex items-center gap-2"
                                >
                                    {Icons.refresh('w-4 h-4')}
                                    Refresh from sources
                                </button>
                            </div>
                        )}

                        {/* Initial State */}
                        {!submittedQuery && (
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex flex-col items-center justify-center py-20 px-6"
                            >
                                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center mb-6">
                                    {Icons.jobs('w-10 h-10 text-indigo-400')}
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-3">Start your job search</h3>
                                <p className="text-gray-400 max-w-lg mx-auto text-center leading-relaxed">
                                    Search for any role or click on a trending role to get started.<br/>
                                    We aggregate listings from 8+ platforms in real-time.
                                </p>
                                <div className="flex items-center gap-2 mt-6 text-sm text-gray-500">
                                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                                        {Icons.globe('w-3.5 h-3.5')} LinkedIn
                                    </span>
                                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                                        Indeed
                                    </span>
                                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                                        Glassdoor
                                    </span>
                                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                                        +5 more
                                    </span>
                                </div>
                            </motion.div>
                        )}

                        {/* Pagination */}
                        {searchResults?.pagination?.totalPages > 1 && (
                            <div className="flex justify-center gap-2 mt-8">
                                {Array.from({ length: Math.min(5, searchResults.pagination.totalPages) }, (_, i) => (
                                    <button
                                        key={i + 1}
                                        onClick={() => {
                                            setFilters(prev => ({ ...prev, page: i + 1 }));
                                            refetch();
                                        }}
                                        className={`w-10 h-10 rounded-xl font-medium transition-all ${
                                            searchResults.pagination.page === i + 1
                                                ? 'bg-indigo-600 text-white'
                                                : 'bg-white/5 text-gray-400 hover:bg-white/10 border border-white/10'
                                        }`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Toast Notification */}
            <AnimatePresence>
                {toast && (
                    <Toast
                        message={toast.message}
                        type={toast.type}
                        onClose={() => setToast(null)}
                    />
                )}
            </AnimatePresence>

            {/* Alert Modal */}
            <AnimatePresence>
                {showAlertModal && (
                    <CreateAlertModal
                        isOpen={showAlertModal}
                        onClose={() => setShowAlertModal(false)}
                        query={submittedQuery}
                        filters={filters}
                        onSuccess={(message) => setToast({ message, type: 'success' })}
                        onError={(message) => setToast({ message, type: 'error' })}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default JobSearch;