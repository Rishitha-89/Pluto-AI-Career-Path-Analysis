import React, { useState } from 'react';

const Onboarding = ({ onComplete, onSkip }) => {
    const [currentStep, setCurrentStep] = useState(0);

    const steps = [
        {
            icon: (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            ),
            title: "Have Your Resume Ready",
            description: "Upload your PDF resume for AI-powered skill extraction. Our system analyzes your experience to build a personalized profile.",
            tip: "Don't have a resume? No problem! You can manually enter your skills."
        },
        {
            icon: (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
            ),
            title: "Know Your Tech Stack",
            description: "List the programming languages, frameworks, and tools you're comfortable with. Be honest - this helps us identify real gaps.",
            tip: "Include both technical skills (React, Python) and soft skills (Leadership, Communication)"
        },
        {
            icon: (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
            ),
            title: "Choose Your Dream Role",
            description: "Select the career path you're aiming for. We'll analyze the gap between where you are and where you want to be.",
            tip: "Not sure? Start with 'Full Stack Development' - it's versatile and in-demand!"
        },
        {
            icon: (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
            ),
            title: "Get Your Personalized Roadmap",
            description: "Our AI analyzes your profile using 10 different models and generates a week-by-week learning plan tailored just for you.",
            tip: "Your progress is auto-saved. Come back anytime to continue!"
        }
    ];

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            onComplete();
        }
    };

    const handlePrev = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const currentStepData = steps[currentStep];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-bg/95 backdrop-blur-xl">
            <div className="relative w-full max-w-md">
                {/* Skip button */}
                <button 
                    onClick={onSkip}
                    className="absolute -top-10 right-0 text-gray-600 hover:text-gray-400 text-xs transition-colors flex items-center gap-1"
                >
                    Skip
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                </button>

                {/* Card */}
                <div className="glass-card p-6 text-center">
                    {/* Progress bar */}
                    <div className="flex gap-1.5 mb-6">
                        {steps.map((_, index) => (
                            <div
                                key={index}
                                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                                    index <= currentStep 
                                        ? 'bg-primary' 
                                        : 'bg-white/10'
                                }`}
                            />
                        ))}
                    </div>

                    {/* Step indicator */}
                    <div className="text-xs text-gray-500 mb-5">
                        Step {currentStep + 1} of {steps.length}
                    </div>

                    {/* Icon */}
                    <div className="w-14 h-14 mx-auto mb-5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-primary">
                        {currentStepData.icon}
                    </div>

                    {/* Content */}
                    <h2 className="text-lg font-semibold text-white/90 mb-3">{currentStepData.title}</h2>
                    <p className="text-sm text-gray-500 mb-5 leading-relaxed">{currentStepData.description}</p>

                    {/* Tip box */}
                    <div className="bg-white/[0.02] border border-white/[0.04] rounded-lg p-3 mb-6">
                        <div className="flex items-start gap-2.5">
                            <svg className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            <p className="text-xs text-gray-400 text-left">{currentStepData.tip}</p>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div className="flex gap-3">
                        {currentStep > 0 && (
                            <button
                                onClick={handlePrev}
                                className="flex-1 py-2.5 rounded-lg border border-white/[0.06] text-gray-400 hover:bg-white/[0.02] hover:text-white transition-colors text-sm"
                            >
                                Back
                            </button>
                        )}
                        <button
                            onClick={handleNext}
                            className="flex-1 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                        >
                            {currentStep === steps.length - 1 ? "Get Started" : "Continue"}
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Onboarding;
