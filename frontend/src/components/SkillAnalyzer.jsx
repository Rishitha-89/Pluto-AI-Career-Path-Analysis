import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { careerAPI, skillsAPI } from '../services/api';
import { saveFormProgress, loadFormProgress, clearFormProgress } from '../utils/progressPersistence';

const SkillAnalyzer = ({ onAnalyze }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [loadingStep, setLoadingStep] = useState(0);
    const [careerPaths, setCareerPaths] = useState([]);
    const [loadingCareers, setLoadingCareers] = useState(true);
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { once: true, margin: "-100px" });
    const [formData, setFormData] = useState({
        name: '',
        github: '',
        skills: '',
        interests: '',
        file: null
    });

    // Load saved form data and available career paths on mount
    useEffect(() => {
        // Load saved form progress
        const savedProgress = loadFormProgress();
        if (savedProgress) {
            setFormData(prev => ({
                ...prev,
                name: savedProgress.name || '',
                github: savedProgress.github || '',
                skills: savedProgress.skills || '',
                interests: savedProgress.interests || prev.interests
            }));
        }

        const fetchCareerPaths = async () => {
            try {
                const response = await skillsAPI.getAvailableCareers();
                // API returns { success, count, careers } - extract careers array
                const careersArray = response?.careers || response || [];
                setCareerPaths(Array.isArray(careersArray) ? careersArray : []);
                if (careersArray.length > 0) {
                    setFormData(prev => ({ ...prev, interests: careersArray[0].name }));
                }
            } catch (err) {
                console.error('Failed to load career paths:', err);
                // Fallback to default careers if API fails
                const fallbackCareers = [
                    { key: 'fullstack', name: 'Full Stack Development', category: 'development' },
                    { key: 'data_science', name: 'Data Science & AI', category: 'data' },
                    { key: 'cloud', name: 'Cloud Computing', category: 'infrastructure' },
                    { key: 'cybersecurity', name: 'Cybersecurity', category: 'security' },
                    { key: 'product_manager', name: 'Product Management', category: 'management' },
                    { key: 'devops', name: 'DevOps Engineering', category: 'infrastructure' },
                    { key: 'mobile', name: 'Mobile Development', category: 'development' },
                    { key: 'ml_engineer', name: 'Machine Learning', category: 'data' }
                ];
                setCareerPaths(fallbackCareers);
                setFormData(prev => ({ ...prev, interests: fallbackCareers[0].name }));
            } finally {
                setLoadingCareers(false);
            }
        };
        fetchCareerPaths();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        const newFormData = { ...formData, [name]: value };
        setFormData(newFormData);
        // Auto-save progress (debounced would be better but keeping simple)
        saveFormProgress(newFormData);
    };

    const handleFileChange = (e) => {
        setFormData(prev => ({ ...prev, file: e.target.files[0] }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setLoadingStep(0);

        try {
            // Simulate step progression for UX
            const stepInterval = setInterval(() => {
                setLoadingStep(prev => Math.min(prev + 1, 3));
            }, 1000);

            // Call the real API
            const result = await careerAPI.analyzeCareer(
                {
                    name: formData.name,
                    skills: formData.skills,
                    interests: formData.interests,
                    github: formData.github
                },
                formData.file
            );

            clearInterval(stepInterval);
            setLoadingStep(4); // Complete
            
            // Clear form progress on successful submission
            clearFormProgress();

            // Small delay to show completion state
            setTimeout(() => {
                setLoading(false);
                onAnalyze(result);
            }, 500);

        } catch (err) {
            setLoading(false);
            setError(err.message || 'Failed to analyze profile. Please try again.');
        }
    };

    if (loading) {
        const steps = [
            { label: 'Parsing Resume', complete: loadingStep > 0 },
            { label: 'Extracting Skills', complete: loadingStep > 1 },
            { label: 'Analyzing with AI', complete: loadingStep > 2 },
            { label: 'Generating Roadmap', complete: loadingStep > 3 }
        ];

        return (
            <motion.div 
                className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
            >
                <div className="relative w-20 h-20 mb-8">
                    <div className="absolute inset-0 border-2 border-white/[0.06] rounded-full"></div>
                    <motion.div 
                        className="absolute inset-0 border-2 border-t-primary border-r-transparent border-b-transparent border-l-transparent rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    ></motion.div>
                </div>
                <motion.h3 
                    className="text-xl font-semibold text-white/90 mb-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    Analyzing Profile...
                </motion.h3>
                <motion.p 
                    className="text-gray-500 text-sm mb-8"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                >
                    Azure OpenAI is extracting skills and matching career paths.
                </motion.p>

                <div className="w-full max-w-sm space-y-3">
                    {steps.map((step, index) => (
                        <motion.div 
                            key={index} 
                            className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.4 + index * 0.1 }}
                        >
                            <motion.div 
                                className={`w-5 h-5 rounded-md flex items-center justify-center ${step.complete
                                    ? 'bg-emerald-500/10 text-emerald-400'
                                    : loadingStep === index
                                        ? 'bg-primary/10 text-primary'
                                        : 'bg-white/[0.03] text-gray-600'
                                }`}
                                animate={step.complete ? { scale: [1, 1.2, 1] } : {}}
                                transition={{ duration: 0.3 }}
                            >
                                {step.complete ? (
                                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                ) : (
                                    <span className="text-[10px] font-medium">{index + 1}</span>
                                )}
                            </motion.div>
                            <span className={`text-sm flex-1 text-left ${step.complete ? 'text-emerald-400' : loadingStep === index ? 'text-primary' : 'text-gray-500'
                                }`}>
                                {step.label}
                            </span>
                            {loadingStep === index && (
                                <motion.span 
                                    className="text-xs text-gray-500"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: [0.5, 1, 0.5] }}
                                    transition={{ repeat: Infinity, duration: 1.5 }}
                                >
                                    Processing...
                                </motion.span>
                            )}
                            {step.complete && (
                                <motion.span 
                                    className="text-xs text-emerald-400"
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                >
                                    Done
                                </motion.span>
                            )}
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        );
    }

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
                delayChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
        }
    };

    return (
        <motion.section 
            id="analyzer" 
            className="py-20 px-6"
            ref={sectionRef}
            initial="hidden"
            animate={isInView ? "visible" : "hidden"}
            variants={containerVariants}
        >
            <div className="max-w-3xl mx-auto">
                <motion.div className="text-center mb-10" variants={itemVariants}>
                    <h2 className="text-2xl md:text-3xl font-bold text-white/90 mb-3">Build Your Profile</h2>
                    <p className="text-gray-500">Let our AI understand your current standing to guide you better.</p>
                </motion.div>

                <AnimatePresence mode="wait">
                    {error && (
                        <motion.div 
                            className="mb-6 p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-center"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                        >
                            <p className="font-medium text-sm">Error</p>
                            <p className="text-xs mt-1">{error}</p>
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.form 
                    onSubmit={handleSubmit} 
                    className="glass-card p-6 md:p-8 space-y-5"
                    variants={itemVariants}
                >
                    <div className="grid md:grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-gray-400">Full Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="John Doe"
                                className="input-field"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-gray-400">GitHub / Portfolio URL</label>
                            <input
                                type="url"
                                name="github"
                                value={formData.github}
                                onChange={handleChange}
                                placeholder="github.com/johndoe"
                                className="input-field"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-300">Key Skills (comma separated)</label>
                        <input
                            type="text"
                            name="skills"
                            value={formData.skills}
                            onChange={handleChange}
                            placeholder="React, Python, Java, SQL..."
                            className="input-field"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-300">Area of Interest</label>
                        <select
                            name="interests"
                            value={formData.interests}
                            onChange={handleChange}
                            className="input-field appearance-none cursor-pointer"
                            disabled={loadingCareers}
                        >
                            {loadingCareers ? (
                                <option>Loading career paths...</option>
                            ) : (
                                <>
                                    {/* Group careers by category */}
                                    {Object.entries(
                                        careerPaths.reduce((acc, career) => {
                                            const category = career.category || 'other';
                                            if (!acc[category]) acc[category] = [];
                                            acc[category].push(career);
                                            return acc;
                                        }, {})
                                    ).map(([category, careers]) => (
                                        <optgroup key={category} label={category.charAt(0).toUpperCase() + category.slice(1)}>
                                            {careers.map(career => (
                                                <option key={career.key} value={career.name}>
                                                    {career.name}
                                                </option>
                                            ))}
                                        </optgroup>
                                    ))}
                                </>
                            )}
                        </select>
                        <p className="text-xs text-gray-500 mt-1">
                            {careerPaths.length} career paths available
                        </p>
                    </div>

                    <div className="pt-4 border-t border-white/10">
                        <label className="block text-sm font-medium text-gray-300 mb-4">Upload Resume (PDF) - Optional</label>
                        <div className="border-2 border-dashed border-gray-700 rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer group hover:bg-white/5 relative">
                            <input
                                type="file"
                                onChange={handleFileChange}
                                accept=".pdf"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                                    <svg className="w-6 h-6 text-gray-400 group-hover:text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                                </div>
                                <p className="text-sm text-gray-400">
                                    {formData.file ? <span className="text-primary font-medium">{formData.file.name}</span> : <span>Click to upload or drag and drop</span>}
                                </p>
                                <p className="text-xs text-gray-500">PDF files up to 5MB</p>
                            </div>
                        </div>
                    </div>

                    <button type="submit" className="btn-primary w-full mt-4 group">
                        <motion.span 
                            className="flex items-center justify-center gap-2"
                            whileHover={{ x: 5 }}
                        >
                            Generate Career Roadmap
                            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>
                        </motion.span>
                    </button>
                </motion.form>
            </div>
        </motion.section>
    );
};

export default SkillAnalyzer;
