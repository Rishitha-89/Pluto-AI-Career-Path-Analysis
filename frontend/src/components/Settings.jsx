import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

// SVG Icons
const Icons = {
    bookmark: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>,
    bell: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>,
    trash: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>,
    briefcase: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
    mapPin: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    building: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
    externalLink: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>,
    arrowLeft: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>,
    user: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
    mail: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
    clock: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    check: (cls) => <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>,
    loader: (cls) => <svg className={`${cls} animate-spin`} fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>,
};

// Toast Component
const Toast = ({ message, type = 'success', onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 4000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const bgColor = {
        success: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400',
        error: 'bg-red-500/20 border-red-500/30 text-red-400',
        info: 'bg-blue-500/20 border-blue-500/30 text-blue-400'
    }[type];

    return (
        <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={`fixed top-4 left-1/2 px-6 py-3 rounded-xl border ${bgColor} backdrop-blur-lg shadow-xl z-50`}
        >
            {message}
        </motion.div>
    );
};

// Tab Navigation
const TabNav = ({ activeTab, setActiveTab }) => {
    const tabs = [
        { id: 'saved', label: 'Saved Jobs', icon: Icons.bookmark },
        { id: 'alerts', label: 'Job Alerts', icon: Icons.bell },
        { id: 'profile', label: 'Profile', icon: Icons.user },
    ];

    return (
        <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
                        activeTab === tab.id
                            ? 'bg-indigo-600 text-white'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                >
                    {tab.icon('w-4 h-4')}
                    <span className="hidden sm:inline">{tab.label}</span>
                </button>
            ))}
        </div>
    );
};

// Saved Job Card
const SavedJobCard = ({ job, onRemove, isRemoving }) => {
    const formatDate = (date) => {
        if (!date) return '';
        return new Date(date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-indigo-500/30 transition-all group"
        >
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-white truncate group-hover:text-indigo-400 transition-colors">
                        {job.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-2 text-gray-400 text-sm">
                        <span className="flex items-center gap-1">
                            {Icons.building('w-4 h-4')}
                            {job.company || 'Company'}
                        </span>
                        <span className="flex items-center gap-1">
                            {Icons.mapPin('w-4 h-4')}
                            {job.location || job.country}
                        </span>
                    </div>
                    {job.saved_at && (
                        <p className="text-xs text-gray-500 mt-2">
                            Saved on {formatDate(job.saved_at)}
                        </p>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {job.apply_url && (
                        <a
                            href={job.apply_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                        >
                            {Icons.externalLink('w-4 h-4')}
                        </a>
                    )}
                    <button
                        onClick={() => onRemove(job.id)}
                        disabled={isRemoving}
                        className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                    >
                        {isRemoving ? Icons.loader('w-4 h-4') : Icons.trash('w-4 h-4')}
                    </button>
                </div>
            </div>

            {/* Skills */}
            {job.skills?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                    {(typeof job.skills === 'string' ? JSON.parse(job.skills) : job.skills).slice(0, 5).map((skill, i) => (
                        <span
                            key={i}
                            className="px-2.5 py-1 rounded-full text-xs bg-white/5 text-gray-400 border border-white/10"
                        >
                            {skill}
                        </span>
                    ))}
                </div>
            )}
        </motion.div>
    );
};

// Alert Card
const AlertCard = ({ alert, onDelete, isDeleting }) => {
    const frequencyLabels = {
        instant: { label: 'Instant', color: 'text-emerald-400 bg-emerald-500/20' },
        daily: { label: 'Daily', color: 'text-blue-400 bg-blue-500/20' },
        weekly: { label: 'Weekly', color: 'text-purple-400 bg-purple-500/20' },
    };

    const freq = frequencyLabels[alert.frequency] || frequencyLabels.daily;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-indigo-500/30 transition-all"
        >
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                    <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold text-white">
                            {alert.name || alert.role_query}
                        </h3>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${freq.color}`}>
                            {freq.label}
                        </span>
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-gray-400 text-sm">
                        <span className="flex items-center gap-1">
                            {Icons.briefcase('w-4 h-4')}
                            {alert.role_query}
                        </span>
                        {alert.filters?.country && (
                            <span className="flex items-center gap-1">
                                {Icons.mapPin('w-4 h-4')}
                                {alert.filters.country}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                        Created {new Date(alert.created_at).toLocaleDateString()}
                    </p>
                </div>

                <button
                    onClick={() => onDelete(alert.id)}
                    disabled={isDeleting}
                    className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                >
                    {isDeleting ? Icons.loader('w-4 h-4') : Icons.trash('w-4 h-4')}
                </button>
            </div>

            {/* Filters */}
            {alert.filters && Object.keys(alert.filters).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                    {Object.entries(alert.filters).map(([key, value]) => value && (
                        <span
                            key={key}
                            className="px-2.5 py-1 rounded-full text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                        >
                            {key}: {value}
                        </span>
                    ))}
                </div>
            )}
        </motion.div>
    );
};

// Profile Section
const ProfileSection = ({ user }) => {
    return (
        <div className="space-y-6">
            <div className="p-6 rounded-xl bg-white/5 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    {Icons.user('w-5 h-5 text-indigo-400')}
                    Account Information
                </h3>
                <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white">
                            {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div>
                            <h4 className="text-white font-medium">{user?.name || 'User'}</h4>
                            <p className="text-gray-400 text-sm">{user?.email}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="p-6 rounded-xl bg-white/5 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    {Icons.mail('w-5 h-5 text-indigo-400')}
                    Email Preferences
                </h3>
                <div className="space-y-3">
                    <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10 cursor-pointer hover:border-indigo-500/30 transition-colors">
                        <span className="text-gray-300">Job alert emails</span>
                        <div className="relative">
                            <input type="checkbox" defaultChecked className="sr-only peer" />
                            <div className="w-10 h-5 bg-gray-700 rounded-full peer-checked:bg-indigo-600 transition-colors"></div>
                            <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full transition-all peer-checked:left-5"></div>
                        </div>
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10 cursor-pointer hover:border-indigo-500/30 transition-colors">
                        <span className="text-gray-300">Weekly career insights</span>
                        <div className="relative">
                            <input type="checkbox" defaultChecked className="sr-only peer" />
                            <div className="w-10 h-5 bg-gray-700 rounded-full peer-checked:bg-indigo-600 transition-colors"></div>
                            <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full transition-all peer-checked:left-5"></div>
                        </div>
                    </label>
                </div>
            </div>

            <div className="p-6 rounded-xl bg-white/5 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    {Icons.clock('w-5 h-5 text-indigo-400')}
                    Account Stats
                </h3>
                <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-white/5 text-center">
                        <p className="text-2xl font-bold text-indigo-400">{user?.skills?.length || 0}</p>
                        <p className="text-sm text-gray-400">Skills tracked</p>
                    </div>
                    <div className="p-4 rounded-lg bg-white/5 text-center">
                        <p className="text-2xl font-bold text-emerald-400">
                            {new Date(user?.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                        </p>
                        <p className="text-sm text-gray-400">Member since</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Main Settings Component
const Settings = ({ onBack, user }) => {
    const [activeTab, setActiveTab] = useState('saved');
    const [toast, setToast] = useState(null);
    const [removingJobId, setRemovingJobId] = useState(null);
    const [deletingAlertId, setDeletingAlertId] = useState(null);
    
    const queryClient = useQueryClient();

    // Fetch saved jobs
    const { data: savedJobsData, isLoading: loadingSavedJobs } = useQuery({
        queryKey: ['savedJobs'],
        queryFn: async () => {
            const res = await api.get('/api/job-search/saved');
            return res.data;
        },
        enabled: activeTab === 'saved'
    });

    // Fetch job alerts
    const { data: alertsData, isLoading: loadingAlerts } = useQuery({
        queryKey: ['jobAlerts'],
        queryFn: async () => {
            const res = await api.get('/api/job-search/alerts');
            return res.data;
        },
        enabled: activeTab === 'alerts'
    });

    // Remove saved job
    const handleRemoveJob = async (jobId) => {
        setRemovingJobId(jobId);
        try {
            await api.delete(`/api/job-search/save/${jobId}`);
            queryClient.invalidateQueries(['savedJobs']);
            setToast({ message: 'Job removed from saved', type: 'success' });
        } catch (error) {
            setToast({ message: 'Failed to remove job', type: 'error' });
        } finally {
            setRemovingJobId(null);
        }
    };

    // Delete alert
    const handleDeleteAlert = async (alertId) => {
        setDeletingAlertId(alertId);
        try {
            await api.delete(`/api/job-search/alerts/${alertId}`);
            queryClient.invalidateQueries(['jobAlerts']);
            setToast({ message: 'Alert deleted', type: 'success' });
        } catch (error) {
            setToast({ message: 'Failed to delete alert', type: 'error' });
        } finally {
            setDeletingAlertId(null);
        }
    };

    const savedJobs = savedJobsData?.jobs || [];
    const alerts = alertsData?.alerts || [];

    return (
        <div className="min-h-screen bg-[#0a0a0f] text-white">
            {/* Toast */}
            <AnimatePresence>
                {toast && (
                    <Toast
                        message={toast.message}
                        type={toast.type}
                        onClose={() => setToast(null)}
                    />
                )}
            </AnimatePresence>

            {/* Header */}
            <header className="sticky top-0 z-40 bg-[#0a0a0f]/80 backdrop-blur-xl border-b border-white/10">
                <div className="max-w-5xl mx-auto px-4 py-4">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onBack}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                        >
                            {Icons.arrowLeft('w-5 h-5')}
                        </button>
                        <h1 className="text-xl font-bold">Settings</h1>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-5xl mx-auto px-4 py-8">
                {/* Tab Navigation */}
                <TabNav activeTab={activeTab} setActiveTab={setActiveTab} />

                {/* Tab Content */}
                <div className="mt-8">
                    <AnimatePresence mode="wait">
                        {activeTab === 'saved' && (
                            <motion.div
                                key="saved"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                            >
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                                        {Icons.bookmark('w-5 h-5 text-indigo-400')}
                                        Saved Jobs ({savedJobs.length})
                                    </h2>
                                </div>

                                {loadingSavedJobs ? (
                                    <div className="flex items-center justify-center py-16">
                                        {Icons.loader('w-8 h-8 text-indigo-400')}
                                    </div>
                                ) : savedJobs.length === 0 ? (
                                    <div className="text-center py-16">
                                        <div className="text-6xl mb-4">📑</div>
                                        <h3 className="text-xl font-semibold text-white mb-2">No saved jobs yet</h3>
                                        <p className="text-gray-400">Jobs you save will appear here</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <AnimatePresence>
                                            {savedJobs.map(job => (
                                                <SavedJobCard
                                                    key={job.id}
                                                    job={job}
                                                    onRemove={handleRemoveJob}
                                                    isRemoving={removingJobId === job.id}
                                                />
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {activeTab === 'alerts' && (
                            <motion.div
                                key="alerts"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                            >
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                                        {Icons.bell('w-5 h-5 text-indigo-400')}
                                        Job Alerts ({alerts.length})
                                    </h2>
                                </div>

                                {loadingAlerts ? (
                                    <div className="flex items-center justify-center py-16">
                                        {Icons.loader('w-8 h-8 text-indigo-400')}
                                    </div>
                                ) : alerts.length === 0 ? (
                                    <div className="text-center py-16">
                                        <div className="text-6xl mb-4">🔔</div>
                                        <h3 className="text-xl font-semibold text-white mb-2">No job alerts</h3>
                                        <p className="text-gray-400">Create alerts from the job search to get notified</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <AnimatePresence>
                                            {alerts.map(alert => (
                                                <AlertCard
                                                    key={alert.id}
                                                    alert={alert}
                                                    onDelete={handleDeleteAlert}
                                                    isDeleting={deletingAlertId === alert.id}
                                                />
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {activeTab === 'profile' && (
                            <motion.div
                                key="profile"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                            >
                                <ProfileSection user={user} />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>
        </div>
    );
};

export default Settings;
