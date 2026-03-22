import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { careerAPI } from '../services/api';
import { getAllCareerPaths } from '../utils/progressPersistence';

const Navbar = ({ onLoginClick, user, onLogout, onBackToHome, onOpenChat, onOpenResume, onOpenMarketIntel, onOpenMarketObservatory, onOpenJobSearch, onOpenSettings, currentView, careerData, onViewRoadmap }) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [showUserMenu, setShowUserMenu] = useState(false);
    const [savedPathsCount, setSavedPathsCount] = useState(0);

    // Fetch saved career paths count from database
    useEffect(() => {
        const fetchPathsCount = async () => {
            if (!user) {
                setSavedPathsCount(0);
                return;
            }
            try {
                const response = await careerAPI.getCareerPaths();
                setSavedPathsCount(response.paths?.length || 0);
            } catch (err) {
                // Fallback to localStorage if API fails
                const localPaths = getAllCareerPaths();
                setSavedPathsCount(localPaths.length);
            }
        };

        fetchPathsCount();
    }, [user, careerData]); // Re-check when user logs in or careerData changes

    const navLinks = [
        { name: 'Features', href: '#features' },
        { name: 'How it Works', href: '#how-it-works' },
        { name: 'About Us', href: '#about' },
    ];

    const handleNavClick = (e, href) => {
        if (currentView !== 'home') {
            e.preventDefault();
            onBackToHome();
            // After returning home, scroll to section
            setTimeout(() => {
                const element = document.querySelector(href);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                }
            }, 100);
        }
    };

    return (
        <>
            {/* Main Navbar */}
            <nav className="fixed w-full z-50 top-0 left-0 bg-[#020206]/80 backdrop-blur-2xl border-b border-white/[0.06] shadow-lg shadow-black/20">
                <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between">

                    {/* Logo */}
                    <motion.a
                        href="#"
                        className="flex items-center gap-2.5"
                        onClick={(e) => {
                            e.preventDefault();
                            if (currentView !== 'home') onBackToHome();
                        }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                            <img src="/pluto.svg" alt="Pluto" className="w-8 h-8" />
                            <span className="text-base font-bold text-white/95 tracking-tight">Pluto</span>
                    </motion.a>

                    {/* Center Navigation Links */}
                    <div className="hidden md:flex items-center justify-center gap-8 absolute left-1/2 -translate-x-1/2">
                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.href}
                                className="text-sm text-gray-400 hover:text-white transition-colors duration-200 font-medium"
                                onClick={(e) => handleNavClick(e, link.href)}
                            >
                                {link.name}
                            </a>
                        ))}
                    </div>

                    {/* Right Side - Login/User Menu */}
                    <div className="hidden md:flex items-center gap-3 relative">
                        {user ? (
                            <div className="relative">
                                <button
                                    onClick={() => setShowUserMenu(!showUserMenu)}
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] transition-colors border border-white/[0.06]"
                                >
                                    <div className="w-7 h-7 rounded-full bg-primary/80 flex items-center justify-center text-white text-xs font-medium">
                                        {user.name?.charAt(0).toUpperCase() || 'U'}
                                    </div>
                                    <span className="text-sm text-gray-300 max-w-[100px] truncate">{user.name}</span>
                                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* User Dropdown Menu */}
                                <AnimatePresence>
                                    {showUserMenu && (
                                        <motion.div 
                                            className="absolute right-0 top-full mt-2 w-52 py-1.5 rounded-xl bg-[#12121a] border border-white/[0.08] shadow-xl"
                                            initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                            transition={{ duration: 0.15, ease: "easeOut" }}
                                        >
                                            {/* User Info */}
                                            <div className="px-4 py-3 border-b border-white/[0.06]">
                                                <p className="text-sm text-white/90 font-medium">{user.name}</p>
                                                <p className="text-xs text-gray-500 truncate">{user.email}</p>
                                            </div>
                                            
                                            {/* Menu Items */}
                                            <div className="py-1.5">
                                                <motion.button
                                                    onClick={() => {
                                                        setShowUserMenu(false);
                                                        onViewRoadmap();
                                                    }}
                                                    className="w-full text-left px-4 py-2.5 text-sm text-gray-400 hover:text-white hover:bg-white/[0.04] transition-colors flex items-center gap-3"
                                                    whileHover={{ x: 2 }}
                                                >
                                                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                                    </svg>
                                                    <span>My Career Paths</span>
                                                    {savedPathsCount > 0 && (
                                                        <span className="ml-auto text-xs text-gray-500 bg-white/[0.04] px-1.5 py-0.5 rounded">
                                                            {savedPathsCount}
                                                        </span>
                                                    )}
                                                </motion.button>

                                                <motion.button
                                                    onClick={() => {
                                                        setShowUserMenu(false);
                                                        onOpenMarketIntel();
                                                    }}
                                                    className="w-full text-left px-4 py-2.5 text-sm text-gray-400 hover:text-white hover:bg-white/[0.04] transition-colors flex items-center gap-3"
                                                    whileHover={{ x: 2 }}
                                                >
                                                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                                    </svg>
                                                    <span>Market Intel</span>
                                                    <span className="ml-auto text-xs text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                                        New
                                                    </span>
                                                </motion.button>

                                                <motion.button
                                                    onClick={() => {
                                                        setShowUserMenu(false);
                                                        onOpenMarketObservatory && onOpenMarketObservatory();
                                                    }}
                                                    className="w-full text-left px-4 py-2.5 text-sm text-gray-400 hover:text-white hover:bg-white/[0.04] transition-colors flex items-center gap-3"
                                                    whileHover={{ x: 2 }}
                                                >
                                                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                                    </svg>
                                                    <span>Market Observatory</span>
                                                    <span className="ml-auto text-xs text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
                                                        Live
                                                    </span>
                                                </motion.button>

                                                <motion.button
                                                    onClick={() => {
                                                        setShowUserMenu(false);
                                                        onOpenJobSearch && onOpenJobSearch();
                                                    }}
                                                    className="w-full text-left px-4 py-2.5 text-sm text-gray-400 hover:text-white hover:bg-white/[0.04] transition-colors flex items-center gap-3"
                                                    whileHover={{ x: 2 }}
                                                >
                                                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                    </svg>
                                                    <span>Job Search</span>
                                                    <span className="ml-auto text-xs text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
                                                        Live
                                                    </span>
                                                </motion.button>
                                                
                                                <motion.button
                                                    onClick={() => {
                                                        setShowUserMenu(false);
                                                        onOpenSettings?.();
                                                    }}
                                                    className="w-full text-left px-4 py-2.5 text-sm text-gray-400 hover:text-white hover:bg-white/[0.04] transition-colors flex items-center gap-3"
                                                    whileHover={{ x: 2 }}
                                                >
                                                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    </svg>
                                                    <span>Settings</span>
                                                </motion.button>
                                            </div>
                                            
                                            {/* Sign Out */}
                                            <div className="border-t border-white/[0.06] pt-1.5">
                                                <motion.button
                                                    onClick={() => {
                                                        setShowUserMenu(false);
                                                        onLogout();
                                                    }}
                                                    className="w-full text-left px-4 py-2.5 text-sm text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] transition-colors flex items-center gap-3"
                                                    whileHover={{ x: 2 }}
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                                    </svg>
                                                    <span>Sign Out</span>
                                                </motion.button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <button
                                onClick={onLoginClick}
                                className="px-5 py-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.15] hover:border-white/[0.25] text-white text-sm font-medium transition-all backdrop-blur-sm"
                            >
                                Login
                            </button>
                        )}
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        className="md:hidden text-gray-300 hover:text-white"
                        onClick={() => setMobileMenuOpen(true)}
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                </div>
            </nav>

            {/* Mobile Menu */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div 
                        className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center gap-8"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <motion.button
                            className="absolute top-6 right-6 text-gray-400 hover:text-white"
                            onClick={() => setMobileMenuOpen(false)}
                            whileHover={{ rotate: 90 }}
                            transition={{ duration: 0.2 }}
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </motion.button>

                        {/* User Info (Mobile) */}
                        {user && (
                            <motion.div 
                                className="text-center mb-4"
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 }}
                            >
                                <div className="w-16 h-16 mx-auto rounded-full bg-primary/80 flex items-center justify-center text-white text-2xl font-semibold mb-3">
                                    {user.name?.charAt(0).toUpperCase() || 'U'}
                                </div>
                                <p className="text-white/90 font-medium">{user.name}</p>
                                <p className="text-gray-500 text-sm">{user.email}</p>
                            </motion.div>
                        )}

                        {navLinks.map((link, index) => (
                            <motion.a
                                key={link.name}
                                href={link.href}
                                className="text-xl font-medium text-white hover:text-primary transition-colors"
                                onClick={(e) => {
                                    handleNavClick(e, link.href);
                                    setMobileMenuOpen(false);
                                }}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 + index * 0.05 }}
                                whileHover={{ scale: 1.05 }}
                            >
                                {link.name}
                            </motion.a>
                        ))}

                        {/* My Career Paths (Mobile) */}
                        {savedPathsCount > 0 && (
                            <motion.button
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                    onViewRoadmap();
                                }}
                                className="text-xl font-medium text-primary hover:text-primary/80 transition-colors flex items-center gap-2"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.25 }}
                                whileHover={{ scale: 1.05 }}
                            >
                                My Career Paths
                                <span className="bg-primary/20 text-primary text-sm px-2 py-0.5 rounded-full">
                                    {savedPathsCount}
                                </span>
                            </motion.button>
                        )}

                        {/* Market Intel (Mobile) */}
                        <motion.button
                            onClick={() => {
                                setMobileMenuOpen(false);
                                onOpenMarketIntel();
                            }}
                            className="text-xl font-medium text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-2"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.27 }}
                            whileHover={{ scale: 1.05 }}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                            </svg>
                            Market Intel
                            <span className="bg-emerald-500/20 text-emerald-400 text-xs px-2 py-0.5 rounded-full">
                                New
                            </span>
                        </motion.button>

                        {user ? (
                            <motion.button
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                    onLogout();
                                }}
                                className="mt-4 px-8 py-3 rounded-lg bg-red-500/10 text-red-400 font-medium border border-red-500/20"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                Sign Out
                            </motion.button>
                        ) : (
                            <motion.button
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                    onLoginClick();
                                }}
                                className="mt-4 px-8 py-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.15] hover:border-white/[0.25] text-white font-medium backdrop-blur-sm"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                Login
                            </motion.button>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Click outside to close user menu */}
            {showUserMenu && (
                <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowUserMenu(false)}
                />
            )}
        </>
    );
};

export default Navbar;
