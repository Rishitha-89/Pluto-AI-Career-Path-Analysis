import React, { useRef } from 'react';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';

const HowItWorks = () => {
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { once: true, margin: "-100px" });
    const iconRefs = useRef([]);

    // Parallax effect
    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ["start end", "end start"]
    });
    const backgroundY = useTransform(scrollYProgress, [0, 1], ['-10%', '10%']);

    const steps = [
        {
            num: "01",
            title: "Upload Profile",
            desc: "Upload your CV or link your GitHub. Our AI scans your experience in seconds.",
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
            )
        },
        {
            num: "02",
            title: "Get Analyzed",
            desc: "We compare your profile against million of job descriptions to find gaps.",
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
            )
        },
        {
            num: "03",
            title: "Follow Roadmap",
            desc: "Receive a personalized, week-by-week plan to master missing skills.",
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
            )
        }
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.15,
                delayChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 25 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] }
        }
    };

    const animateIcon = (index) => {
        // Animation is handled by framer-motion whileHover
    };

    return (
        <motion.section
            id="how-it-works"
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
                <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] bg-violet-900/5 rounded-full blur-[100px]" />
                <div className="absolute bottom-1/4 left-1/4 w-[350px] h-[350px] bg-blue-900/5 rounded-full blur-[100px]" />
            </motion.div>

            <div className="max-w-4xl mx-auto px-6 relative z-10">
                <motion.div className="text-center mb-14" variants={itemVariants}>
                    <motion.span
                        className="inline-block px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-gray-400 mb-4 uppercase tracking-widest"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={isInView ? { opacity: 1, scale: 1 } : {}}
                        transition={{ delay: 0.2 }}
                    >
                        Process
                    </motion.span>
                    <h2 className="text-2xl md:text-3xl font-bold text-white/95 mb-3">
                        How It Works
                    </h2>
                    <p className="text-gray-400 text-base max-w-lg mx-auto">
                        Three simple steps to your dream career.
                    </p>
                </motion.div>

                <div className="grid md:grid-cols-3 gap-5">
                    {steps.map((step, i) => (
                        <motion.div
                            key={i}
                            className="group relative p-6 rounded-2xl border border-white/[0.06] bg-white/[0.02] backdrop-blur-sm hover:bg-white/[0.05] hover:border-white/[0.1] transition-all duration-300"
                            variants={itemVariants}
                            whileHover={{ y: -6, transition: { duration: 0.25 } }}
                            onHoverStart={() => animateIcon(i)}
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <motion.div
                                    ref={el => iconRefs.current[i] = el}
                                    className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-gray-300 group-hover:bg-white/[0.1] group-hover:border-white/[0.12] transition-all duration-300"
                                    whileHover={{ scale: 1.08 }}
                                    transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                                >
                                    {step.icon}
                                </motion.div>
                                <span className="text-xs font-mono text-gray-600 tracking-wider">{step.num}</span>
                            </div>
                            <h4 className="text-base font-semibold text-white/90 mb-2">{step.title}</h4>
                            <p className="text-sm text-gray-500 leading-relaxed">{step.desc}</p>

                            {/* Connection line for desktop */}
                            {i < steps.length - 1 && (
                                <div className="hidden md:block absolute top-1/2 -right-2.5 w-5 border-t border-dashed border-white/[0.06]" />
                            )}
                        </motion.div>
                    ))}
                </div>
            </div>
        </motion.section>
    );
};

export default HowItWorks;
