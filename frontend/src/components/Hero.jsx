import React from 'react';
import { motion } from 'framer-motion';
import SolarSystemBackground from './SolarSystemBackground';

const Hero = ({ onStart, onOpenChat, onOpenResume }) => {
    // Animation variants
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.12,
                delayChildren: 0.3
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 25 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.7,
                ease: [0.22, 1, 0.36, 1]
            }
        }
    };

    const titleVariants = {
        hidden: { opacity: 0, y: 40 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.9,
                ease: [0.22, 1, 0.36, 1]
            }
        }
    };

    const floatingVariants = {
        initial: { y: 0 },
        animate: {
            y: [-8, 8, -8],
            transition: {
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut"
            }
        }
    };

    return (
        <section className="relative min-h-[100vh] flex items-center justify-center pt-24 pb-16 px-6 overflow-hidden">
            {/* Solar System Background - Full viewport immersive */}
            <SolarSystemBackground />

            <motion.div 
                className="max-w-5xl mx-auto text-center relative z-10"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                {/* Floating badge */}
                <motion.div 
                    className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white/[0.04] border border-white/[0.08] backdrop-blur-sm text-gray-300 text-sm font-medium mb-10 shadow-lg shadow-black/20"
                    variants={itemVariants}
                    whileHover={{ scale: 1.03, backgroundColor: 'rgba(255,255,255,0.06)' }}
                >
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                    </span>
                    <span className="bg-gradient-to-r from-gray-200 to-gray-400 bg-clip-text text-transparent">Powered by AI</span>
                </motion.div>

                {/* Main headline with floating animation */}
                <motion.div variants={floatingVariants} initial="initial" animate="animate">
                    <motion.h1 
                        className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tight mb-8 leading-[1.05]"
                        variants={titleVariants}
                    >
                        <span className="block text-white/95 drop-shadow-lg">Build your</span>
                        <motion.span 
                            className="block text-transparent bg-clip-text bg-gradient-to-r from-[#8b8fff] via-[#a78bfa] to-[#c084fc] drop-shadow-lg"
                            animate={{
                                backgroundPosition: ['0% 50%', '100% 50%', '0% 50%']
                            }}
                            transition={{
                                duration: 6,
                                repeat: Infinity,
                                ease: "linear"
                            }}
                            style={{ backgroundSize: '200% 200%' }}
                        >
                            Future Career
                        </motion.span>
                    </motion.h1>
                </motion.div>

                <motion.p 
                    className="text-lg md:text-xl text-gray-400 mb-14 max-w-2xl mx-auto leading-relaxed"
                    variants={itemVariants}
                >
                    Stop guessing which skills to learn. Our AI analyzes industry trends to build you a <span className="text-gray-300">personalized, data-driven roadmap</span> to your dream job.
                </motion.p>

                {/* CTA Buttons with glass morphism */}
                <motion.div 
                    className="flex flex-col sm:flex-row items-center justify-center gap-4"
                    variants={itemVariants}
                >
                    <motion.button
                        onClick={onStart}
                        className="btn-primary w-full sm:w-auto text-base px-10 py-4 rounded-2xl font-semibold shadow-xl shadow-primary/20 backdrop-blur-sm"
                        whileHover={{ scale: 1.03, boxShadow: '0 20px 40px -15px rgba(124,127,255,0.35)' }}
                        whileTap={{ scale: 0.98 }}
                    >
                        <span className="flex items-center gap-2">
                            Start Analysis
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                        </span>
                    </motion.button>
                    <motion.button
                        onClick={onOpenResume}
                        className="px-10 py-4 rounded-2xl bg-white/[0.05] border border-white/[0.1] backdrop-blur-sm text-gray-200 font-semibold transition-all hover:bg-white/[0.08] hover:border-white/[0.15] w-full sm:w-auto shadow-lg shadow-black/20"
                        whileHover={{ scale: 1.03, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        ATS Resume
                    </motion.button>
                    <motion.button
                        onClick={onOpenChat}
                        className="px-10 py-4 rounded-2xl bg-white/[0.05] border border-white/[0.1] backdrop-blur-sm text-gray-200 font-semibold transition-all hover:bg-white/[0.08] hover:border-white/[0.15] w-full sm:w-auto flex items-center justify-center gap-3 shadow-lg shadow-black/20"
                        whileHover={{ scale: 1.03, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        <span>Pluto Assistant</span>
                    </motion.button>
                </motion.div>

                {/* Trust Badges - redesigned with glass cards */}
                <motion.div 
                    className="mt-28 pt-14 border-t border-white/[0.06]"
                    variants={itemVariants}
                >
                    <p className="text-xs font-semibold text-gray-500 mb-8 uppercase tracking-[0.2em]">Trusted by professionals from</p>
                    <div className="flex flex-wrap justify-center gap-6 md:gap-10 items-center">
                        {[
                            { name: 'Microsoft', icon: 'microsoft' },
                            { name: 'Google', icon: 'google' },
                            { name: 'Amazon', icon: 'amazon' },
                            { name: 'Meta', icon: 'meta' }
                        ].map((logo, i) => (
                            <motion.div
                                key={logo.name}
                                className="flex flex-col items-center gap-3 group"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                whileHover={{ scale: 1.08, y: -4 }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ delay: 0.5 + i * 0.12, type: 'spring', stiffness: 200, damping: 15 }}
                            >
                                <div className="w-16 h-16 flex items-center justify-center rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-sm shadow-lg shadow-black/20 group-hover:bg-white/[0.06] group-hover:border-white/[0.12] transition-all duration-300">
                                    <img 
                                        src={`https://api.iconify.design/simple-icons/${logo.icon}.svg?color=%23d1d5db`}
                                        alt={`${logo.name} logo`}
                                        className="w-8 h-8 object-contain opacity-70 group-hover:opacity-100 transition-opacity duration-300"
                                    />
                                </div>
                                <span className="text-sm font-medium text-gray-500 group-hover:text-gray-300 transition-colors duration-300">{logo.name}</span>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>


            </motion.div>
        </section>
    );
};

export default Hero;