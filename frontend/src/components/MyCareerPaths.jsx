import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { careerAPI } from '../services/api';
import { getAllCareerPaths, deleteCareerPath } from '../utils/progressPersistence';

const MyCareerPaths = ({ onSelectPath, onBack, onNewAnalysis }) => {
    const [paths, setPaths] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    const [deleteConfirm, setDeleteConfirm] = React.useState(null);
    const [resumes, setResumes] = React.useState([]);
    const [loadingResumes, setLoadingResumes] = React.useState(true);

    // Animation variants
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.08
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.4,
                ease: [0.22, 1, 0.36, 1]
            }
        },
        exit: {
            opacity: 0,
            x: -20,
            transition: { duration: 0.2 }
        }
    };

    // Fetch career paths and resumes from database
    React.useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setLoadingResumes(true);
            setError(null);
            try {
                const [pathsResp, resumesResp] = await Promise.all([
                    careerAPI.getCareerPaths(),
                    careerAPI.getResumes().catch(() => ({ resumes: [] }))
                ]);

                const dbPaths = (pathsResp.paths || []).map(path => ({
                    id: path.id,
                    title: path.analysis?.targetRole || path.input?.interests || 'Career Roadmap',
                    userName: path.input?.name || 'User',
                    createdAt: new Date(path.createdAt).getTime(),
                    data: {
                        ...path.analysis,
                        name: path.input?.name,
                        skills: path.input?.skills,
                        interests: path.input?.interests,
                        github: path.input?.github
                    },
                    progress: path.progress
                }));
                setPaths(dbPaths);

                const dbResumes = (resumesResp.resumes || []).map(r => ({
                    id: r.id,
                    fullName: r.resume?.fullName || 'Candidate',
                    headline: r.resume?.headline || '',
                    targetRole: r.resume?.targetRole || '',
                    createdAt: new Date(r.createdAt).getTime(),
                }));
                setResumes(dbResumes);
            } catch (err) {
                console.error('Failed to fetch data:', err);
                const localPaths = getAllCareerPaths();
                setPaths(localPaths);
                if (localPaths.length === 0) {
                    setError('Could not load career paths. Please try again.');
                }
            } finally {
                setLoading(false);
                setLoadingResumes(false);
            }
        };

        fetchData();
    }, []);

    const handleDelete = async (pathId) => {
        try {
            // For now, just remove from local state
            // TODO: Add API endpoint for deleting career paths
            setPaths(prev => prev.filter(p => p.id !== pathId));
            // Also remove from localStorage fallback
            deleteCareerPath(pathId);
            setDeleteConfirm(null);
        } catch (err) {
            console.error('Failed to delete path:', err);
        }
    };

    const formatDate = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getTimeAgo = (timestamp) => {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < 60) return 'just now';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        if (days < 7) return `${days}d ago`;
        return formatDate(timestamp);
    };

    const handleDownloadResume = async (id, type = 'pdf') => {
        try {
            const result = await careerAPI.getResume(id);
            const base64 = type === 'pdf' ? result.files.pdf : result.files.docx;
            const filename = type === 'pdf' ? result.files.pdfFilename : result.files.docxFilename;
            const mime = type === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
            const blob = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
            const url = URL.createObjectURL(new Blob([blob], { type: mime }));
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Failed to download resume:', err);
            alert('Failed to download resume. Please try again.');
        }
    };

    return (
        <motion.section 
            className="py-20 px-6 min-h-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
        >
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <motion.div 
                    className="flex items-start justify-between mb-8 gap-4"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                    <div>
                        <motion.button
                            onClick={onBack}
                            className="flex items-center gap-2 text-gray-500 hover:text-white text-sm mb-3 transition-colors"
                            whileHover={{ x: -3 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                            </svg>
                            Back to Home
                        </motion.button>
                        <h1 className="text-2xl font-bold text-white/90">My Career Roadmaps</h1>
                        <p className="text-gray-500 text-sm mt-1">
                            {loading 
                                ? "Loading your roadmaps..."
                                : paths.length === 0 
                                    ? "You haven't created any roadmaps yet" 
                                    : `${paths.length} roadmap${paths.length === 1 ? '' : 's'} saved`
                            }
                        </p>
                    </div>
                    <motion.button
                        onClick={onNewAnalysis}
                        className="btn-primary flex items-center gap-2 mt-8 shrink-0"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                        </svg>
                        New Roadmap
                    </motion.button>
                </motion.div>

                {/* Loading State */}
                <AnimatePresence>
                    {loading && (
                        <motion.div 
                            className="glass-card p-12 text-center"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                        >
                            <motion.div 
                                className="w-12 h-12 mx-auto mb-4 rounded-full border-2 border-primary/30 border-t-primary"
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            />
                            <p className="text-gray-500 text-sm">Loading your career roadmaps...</p>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Error State */}
                {error && !loading && paths.length === 0 && (
                    <div className="glass-card p-8 text-center">
                        <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <p className="text-gray-400 text-sm mb-4">{error}</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="text-primary text-sm hover:underline"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {/* Empty State */}
                {!loading && paths.length === 0 && !error && (
                    <motion.div 
                        className="glass-card p-12 text-center"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        <motion.div 
                            className="w-16 h-16 mx-auto mb-6 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-gray-500"
                            whileHover={{ scale: 1.05, rotate: 5 }}
                        >
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </motion.div>
                        <h3 className="text-lg font-semibold text-white/90 mb-2">No roadmaps yet</h3>
                        <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
                            Create your first personalized career roadmap by analyzing your skills and goals.
                        </p>
                        <motion.button 
                            onClick={onNewAnalysis} 
                            className="btn-primary"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            Create Your First Roadmap
                        </motion.button>
                    </motion.div>
                )}

                {/* Career Paths List */}
                {!loading && paths.length > 0 && (
                    <motion.div 
                        className="space-y-4"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        <AnimatePresence>
                            {paths.map((path, index) => (
                                <motion.div
                                    key={path.id}
                                    className="glass-card p-5 hover:bg-white/[0.02] transition-colors group"
                                    variants={itemVariants}
                                    layout
                                    whileHover={{ scale: 1.01, y: -2 }}
                                    whileTap={{ scale: 0.99 }}
                                >
                            <div className="flex items-start justify-between gap-4">
                                {/* Main Content */}
                                <div 
                                    className="flex-1 cursor-pointer"
                                    onClick={() => onSelectPath(path.data)}
                                >
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-white/90 group-hover:text-primary transition-colors">
                                                {path.title}
                                            </h3>
                                            <p className="text-xs text-gray-500">
                                                {path.userName} • {getTimeAgo(path.createdAt)}
                                            </p>
                                        </div>
                                    </div>
                                    
                                    {/* Skills Preview */}
                                    {path.data?.skills && (
                                        <div className="flex flex-wrap gap-1.5 mt-3">
                                            {(Array.isArray(path.data.skills) 
                                                ? path.data.skills 
                                                : path.data.skills.split(',')
                                            ).slice(0, 5).map((skill, idx) => (
                                                <span 
                                                    key={idx}
                                                    className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06] text-xs text-gray-400"
                                                >
                                                    {typeof skill === 'string' ? skill.trim() : skill}
                                                </span>
                                            ))}
                                            {(Array.isArray(path.data.skills) 
                                                ? path.data.skills.length 
                                                : path.data.skills.split(',').length
                                            ) > 5 && (
                                                <span className="px-2 py-0.5 text-xs text-gray-500">
                                                    +{(Array.isArray(path.data.skills) 
                                                        ? path.data.skills.length 
                                                        : path.data.skills.split(',').length
                                                    ) - 5} more
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2">
                                    <motion.button
                                        onClick={() => onSelectPath(path.data)}
                                        className="relative group px-4 py-2 rounded-xl font-medium text-sm
                                            bg-gradient-to-r from-white/[0.08] to-white/[0.04]
                                            backdrop-blur-xl border border-white/[0.15]
                                            text-white shadow-lg shadow-black/20
                                            transition-all duration-300 ease-out
                                            hover:from-white/[0.15] hover:to-white/[0.08]
                                            hover:border-purple-500/40 hover:shadow-purple-500/20
                                            flex items-center gap-2"
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                        View
                                    </motion.button>
                                    
                                    <AnimatePresence mode="wait">
                                        {deleteConfirm === path.id ? (
                                            <motion.div 
                                                className="flex items-center gap-1"
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.9 }}
                                            >
                                                <motion.button
                                                    onClick={() => handleDelete(path.id)}
                                                    className="px-2 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-xs font-medium hover:bg-red-500/30 transition-colors"
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                >
                                                    Confirm
                                                </motion.button>
                                                <motion.button
                                                    onClick={() => setDeleteConfirm(null)}
                                                    className="px-2 py-1.5 rounded-lg bg-white/5 text-gray-400 text-xs hover:bg-white/10 transition-colors"
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                >
                                                    Cancel
                                                </motion.button>
                                            </motion.div>
                                        ) : (
                                            <motion.button
                                                onClick={() => setDeleteConfirm(path.id)}
                                                className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                                                title="Delete"
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </motion.button>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                        </AnimatePresence>
                    </motion.div>
                )}

                {/* Info Note */}
                {!loading && paths.length > 0 && (
                    <motion.p 
                        className="text-center text-xs text-gray-600 mt-8"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                    >
                        Your career roadmaps are stored securely in the cloud.
                    </motion.p>
                )}

                {/* ATS Resumes Section */}
                <div className="mt-12">
                    <h2 className="text-xl font-semibold text-white/90 mb-2">My ATS Resumes</h2>
                    <p className="text-gray-500 text-sm mb-4">
                        {loadingResumes
                            ? 'Loading your resumes...'
                            : resumes.length === 0
                                ? 'No ATS resumes saved yet'
                                : `${resumes.length} resume${resumes.length === 1 ? '' : 's'} saved`}
                    </p>

                    {!loadingResumes && resumes.length > 0 && (
                        <motion.div className="space-y-3" variants={containerVariants} initial="hidden" animate="visible">
                            {resumes.map((r) => (
                                <motion.div key={r.id} className="glass-card p-5 flex items-center justify-between" variants={itemVariants}>
                                    <div>
                                        <div className="text-white/90 font-medium">{r.fullName}</div>
                                        <div className="text-xs text-gray-500">{r.headline || r.targetRole} • {getTimeAgo(r.createdAt)}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <motion.button onClick={() => handleDownloadResume(r.id, 'pdf')} className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                            Download PDF
                                        </motion.button>
                                        <motion.button onClick={() => handleDownloadResume(r.id, 'docx')} className="px-3 py-1.5 rounded-lg bg-white/5 text-gray-300 text-xs font-medium hover:bg-white/10" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                            Download DOCX
                                        </motion.button>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                    )}
                </div>
            </div>
        </motion.section>
    );
};

export default MyCareerPaths;
