import React, { useRef } from 'react';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';

const Features = () => {
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { once: true, margin: "-100px" });
    const iconsRef = useRef([]);

    // Parallax effect for section
    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ["start end", "end start"]
    });
    const backgroundY = useTransform(scrollYProgress, [0, 1], ['-5%', '5%']);

    // Icon animation on hover - simplified
    const animateIcon = (index, entering) => {
        // Animation is handled by framer-motion whileHover
    };

    const features = [
        {
            title: "AI Analysis",
            desc: "Advanced algorithms parse your resume to understand your exact skill set.",
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
            )
        },
        {
            title: "Smart Roadmap",
            desc: "Get a week-by-week learning plan tailored to your career goals.",
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
            )
        },
        {
            title: "Gap Analysis",
            desc: "Identify exactly what skills you're missing for your dream role.",
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
            )
        }
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.15
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.6,
                ease: [0.22, 1, 0.36, 1]
            }
        }
    };

    return (
        <section id="features" className="py-24 relative overflow-hidden" ref={sectionRef}>
            {/* Ambient background elements */}
            <motion.div 
                className="absolute inset-0 pointer-events-none"
                style={{ y: backgroundY }}
            >
                <div className="absolute top-0 left-1/4 w-[500px] h-[400px] bg-purple-900/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px] bg-blue-900/5 rounded-full blur-[100px]" />
            </motion.div>

            <div className="max-w-4xl mx-auto px-6 relative z-10">
                <motion.div 
                    className="text-center mb-14"
                    initial={{ opacity: 0, y: 20 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6 }}
                >
                    <motion.span 
                        className="inline-block px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-gray-400 mb-4 uppercase tracking-widest"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={isInView ? { opacity: 1, scale: 1 } : {}}
                        transition={{ delay: 0.2 }}
                    >
                        Features
                    </motion.span>
                    <h2 className="text-2xl md:text-3xl font-bold text-white/95 mb-3">
                        Why Choose <span className="text-primary">Pluto</span>?
                    </h2>
                    <p className="text-gray-400 text-base max-w-lg mx-auto">
                        We build your entire career strategy using real-time market data.
                    </p>
                </motion.div>

                <motion.div 
                    className="grid md:grid-cols-3 gap-5"
                    variants={containerVariants}
                    initial="hidden"
                    animate={isInView ? "visible" : "hidden"}
                >
                    {features.map((feature, i) => (
                        <motion.div 
                            key={i} 
                            className="group p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm hover:bg-white/[0.05] hover:border-white/[0.1] transition-all duration-300 text-center"
                            variants={itemVariants}
                            whileHover={{ y: -6, transition: { duration: 0.25 } }}
                            onMouseEnter={() => animateIcon(i, true)}
                            onMouseLeave={() => animateIcon(i, false)}
                        >
                            <motion.div 
                                ref={el => iconsRef.current[i] = el}
                                className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-gray-300 mb-5 mx-auto group-hover:bg-white/[0.1] group-hover:border-white/[0.12] transition-all duration-300"
                                whileHover={{ scale: 1.08 }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                            >
                                {feature.icon}
                            </motion.div>
                            <h3 className="text-base font-semibold text-white/90 mb-2">{feature.title}</h3>
                            <p className="text-sm text-gray-500 leading-relaxed">
                                {feature.desc}
                            </p>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
};

export default Features;
