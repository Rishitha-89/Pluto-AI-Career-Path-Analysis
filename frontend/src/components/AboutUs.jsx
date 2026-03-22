import React, { useRef, useEffect, useState } from 'react';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';

const AboutUs = () => {
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { once: true, margin: "-100px" });
    const [animatedStats, setAnimatedStats] = useState([
        { value: "0", label: "Users Helped", target: 10000 },
        { value: "0", label: "Career Paths", target: 500 },
        { value: "0", label: "Accuracy", target: 98 }
    ]);

    // Parallax effect
    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ["start end", "end start"]
    });
    const backgroundY = useTransform(scrollYProgress, [0, 1], ['-5%', '5%']);

    const stats = [
        { value: "10K+", label: "Users Helped", target: 10000, icon: "👥" },
        { value: "500+", label: "Career Paths", target: 500, icon: "🎯" },
        { value: "98%", label: "Accuracy", target: 98, icon: "✨" }
    ];

    useEffect(() => {
        if (isInView) {
            // Simple counter animation without anime.js
            stats.forEach((stat, index) => {
                let startTime = null;
                const duration = 2000;
                const delay = index * 200;
                
                const animateValue = (timestamp) => {
                    if (!startTime) startTime = timestamp;
                    const elapsed = timestamp - startTime - delay;
                    
                    if (elapsed < 0) {
                        requestAnimationFrame(animateValue);
                        return;
                    }
                    
                    const progress = Math.min(elapsed / duration, 1);
                    // easeOutExpo
                    const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                    const currentValue = Math.round(eased * stat.target);
                    
                    setAnimatedStats(prev => {
                        const newStats = [...prev];
                        if (stat.label === "Users Helped") {
                            newStats[index] = { ...newStats[index], value: currentValue >= 1000 ? `${(currentValue / 1000).toFixed(currentValue >= 10000 ? 0 : 1)}K+` : `${currentValue}` };
                        } else if (stat.label === "Accuracy") {
                            newStats[index] = { ...newStats[index], value: `${currentValue}%` };
                        } else {
                            newStats[index] = { ...newStats[index], value: `${currentValue}+` };
                        }
                        return newStats;
                    });
                    
                    if (progress < 1) {
                        requestAnimationFrame(animateValue);
                    }
                };
                
                requestAnimationFrame(animateValue);
            });
        }
    }, [isInView]);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.12,
                delayChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 25 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] }
        }
    };

    return (
        <motion.section 
            id="about" 
            className="py-24 relative overflow-hidden"
            ref={sectionRef}
            initial="hidden"
            animate={isInView ? "visible" : "hidden"}
            variants={containerVariants}
        >
            {/* Background ambient */}
            <motion.div 
                className="absolute inset-0 pointer-events-none"
                style={{ y: backgroundY }}
            >
                <div className="absolute top-1/3 left-1/3 w-[450px] h-[350px] bg-emerald-900/5 rounded-full blur-[100px]" />
                <div className="absolute bottom-1/3 right-1/3 w-[400px] h-[300px] bg-purple-900/5 rounded-full blur-[100px]" />
            </motion.div>

            <div className="w-full max-w-3xl mx-auto px-6 relative z-10">
                <div className="flex flex-col items-center w-full">
                    <motion.span 
                        className="px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-gray-400 mb-4 uppercase tracking-widest"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={isInView ? { opacity: 1, scale: 1 } : {}}
                        transition={{ delay: 0.2 }}
                    >
                        Our Story
                    </motion.span>
                    <motion.h2 
                        className="text-2xl md:text-3xl font-bold text-white/95 mb-4 text-center"
                        variants={itemVariants}
                    >
                        About <span className="text-primary">Pluto</span>
                    </motion.h2>
                    <motion.p 
                        className="text-gray-400 text-base leading-relaxed mb-10 max-w-xl text-center"
                        variants={itemVariants}
                    >
                        Pluto is built by a team passionate about bridging the gap between education and employment. We leverage Microsoft Azure's powerful AI capabilities to provide personalized career guidance to students and professionals worldwide.
                    </motion.p>
                    <motion.div 
                        className="inline-flex items-center gap-4 p-3 rounded-2xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md"
                        variants={itemVariants}
                    >
                        {animatedStats.map((stat, i) => (
                            <div 
                                key={i} 
                                className="px-8 py-5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] transition-colors duration-300 text-center"
                            >
                                <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                                <div className="text-sm text-gray-400">{stat.label}</div>
                            </div>
                        ))}
                    </motion.div>
                </div>
            </div>
        </motion.section>
    );
};

export default AboutUs;
