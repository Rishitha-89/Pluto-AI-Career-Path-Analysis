import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { memoryAPI } from '../services/api';
import './Chatbot.css';

const API_BASE = 'http://localhost:3000/api';

// LLM models available for user selection; rotation remains private server-side.
const LLM_MODELS = [
    { id: 'auto', name: 'Auto (Smart Rotation)', icon: 'auto', description: 'Automatically selects the best available model' },
    { id: 'github-gpt4.1', name: 'GPT-4.1', icon: 'gpt', description: 'GitHub Models - Primary' },
    { id: 'ollama-gpt-oss-120b', name: 'GPT-OSS 120B', icon: 'brain', description: 'Ollama Cloud - Large' },
    { id: 'ollama-gpt-oss-20b', name: 'GPT-OSS 20B', icon: 'bolt', description: 'Ollama Cloud - Fast' },
    { id: 'ollama-deepseek', name: 'DeepSeek V3.1 671B', icon: 'search', description: 'Ollama Cloud - Reasoning' },
    { id: 'ollama-qwen-coder', name: 'Qwen3 Coder 480B', icon: 'code', description: 'Ollama Cloud - Coding' },
    { id: 'ollama-qwen-vl', name: 'Qwen3 VL 235B', icon: 'eye', description: 'Ollama Cloud - Vision' },
    { id: 'ollama-minimax', name: 'MiniMax M2', icon: 'target', description: 'Ollama Cloud - Balanced' },
    { id: 'ollama-glm', name: 'GLM 4.6', icon: 'globe', description: 'Ollama Cloud - Multilingual' },
    { id: 'ollama-gemini', name: 'Gemini 3 Flash', icon: 'spark', description: 'Ollama Cloud - Preview' },
    { id: 'ollama-llama', name: 'Llama 3.2 1B', icon: 'llama', description: 'Local Fallback' }
];

// Suggested prompts for career guidance
const SUGGESTED_PROMPTS = [
    "What skills should I learn to become a Machine Learning Engineer?",
    "Create a 6-month roadmap for Full Stack Development",
    "Compare salaries for Data Scientists in India vs US",
    "What are the hottest tech skills in 2026?",
    "Review my resume and suggest improvements",
    "How do I transition from Backend to DevOps?"
];

// Default welcome message for non-authenticated users
const DEFAULT_WELCOME = "Hi! I'm Pluto — your AI career advisor. I can help you with:\n\n• Roadmaps and skill planning\n• Salary insights\n• Learning resources\n• Job market trends\n\nHow can I help you today?";

export default function Chatbot({ onBackToHome, user }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedModel, setSelectedModel] = useState('auto');
    const [isModelSelectorOpen, setIsModelSelectorOpen] = useState(false);
    const [llmStatus, setLlmStatus] = useState(null);
    const [memoryStatus, setMemoryStatus] = useState({ hasMemory: false, facts: [] });
    const [conversationId, setConversationId] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // Scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Initialize chat with personalized greeting
    useEffect(() => {
        initializeChat();
    }, [user]);

    // Fetch LLM status on mount
    useEffect(() => {
        fetchLLMStatus();
    }, []);

    const initializeChat = async () => {
        // Try to get personalized greeting if user is logged in
        if (user) {
            try {
                const greeting = await memoryAPI.getGreeting();
                if (greeting.success) {
                    setMemoryStatus({
                        hasMemory: greeting.hasMemory,
                        facts: greeting.facts || []
                    });
                    setMessages([{
                        id: 'welcome',
                        role: 'assistant',
                        content: greeting.greeting || DEFAULT_WELCOME,
                        timestamp: new Date().toISOString(),
                        model: 'system',
                        hasMemory: greeting.hasMemory
                    }]);
                    return;
                }
            } catch (error) {
                console.warn('Failed to get personalized greeting:', error);
            }
        }
        
        // Default welcome message
        setMessages([{
            id: 'welcome',
            role: 'assistant',
            content: DEFAULT_WELCOME,
            timestamp: new Date().toISOString(),
            model: 'system'
        }]);
    };

    const fetchLLMStatus = async () => {
        try {
            const response = await fetch(`${API_BASE}/llm/status`);
            const data = await response.json();
            // Only keep minimal health info; no provider names shown in UI.
            setLlmStatus({ healthy: data.healthy, stats: data.stats });
        } catch (error) {
            console.error('Failed to fetch LLM status:', error);
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage = {
            id: Date.now().toString(),
            role: 'user',
            content: input.trim(),
            timestamp: new Date().toISOString()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // Include auth token if available
            const token = localStorage.getItem('authToken');
            const headers = {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            };

            const response = await fetch(`${API_BASE}/career/chat`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    message: userMessage.content,
                    model: selectedModel,
                    conversationId
                })
            });

            const data = await response.json();

            // Update conversation ID for continuity
            if (data.conversationId) {
                setConversationId(data.conversationId);
            }

            // Update memory status from response
            if (data.hasMemory !== undefined) {
                setMemoryStatus(prev => ({ ...prev, hasMemory: data.hasMemory }));
            }

            const assistantMessage = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: data.message || data.response || 'I apologize, but I encountered an issue. Please try again.',
                timestamp: new Date().toISOString(),
                // Do not surface provider/provider names; rotation stays private.
                tokensUsed: data.tokensUsed,
                responseTime: data.responseTime,
                hasMemory: data.hasMemory
            };

            setMessages(prev => [...prev, assistantMessage]);

            // Refresh LLM status after each request
            fetchLLMStatus();

        } catch (error) {
            console.error('Chat error:', error);
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: '❌ Sorry, I encountered a connection error. Please check if the server is running and try again.',
                timestamp: new Date().toISOString(),
                model: 'error',
                isError: true
            }]);
        } finally {
            setIsLoading(false);
            inputRef.current?.focus();
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const useSuggestedPrompt = (prompt) => {
        setInput(prompt);
        inputRef.current?.focus();
    };

    const clearChat = () => {
        setConversationId(null); // Reset conversation ID for fresh context
        setMessages([{
            id: 'welcome-new',
            role: 'assistant',
            content: memoryStatus.hasMemory 
                ? "Chat cleared! But don't worry — I still remember your career profile. How can I help you today?" 
                : "Chat cleared! How can I help you with your career today?",
            timestamp: new Date().toISOString(),
            model: 'system'
        }]);
    };

    const getModelInfo = (modelId) => {
        return LLM_MODELS.find(m => m.id === modelId) || LLM_MODELS[0];
    };

    const formatContent = (content) => {
        // Convert markdown-like formatting to JSX
        return content.split('\n').map((line, i) => (
            <span key={i}>
                {line}
                {i < content.split('\n').length - 1 && <br />}
            </span>
        ));
    };

    return (
        <div className="chatbot-container">
            {/* Header */}
            <div className="chatbot-header">
                {/* Back Button */}
                <div className="header-left">
                    {onBackToHome && (
                        <button onClick={onBackToHome} className="back-btn">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                            Back to Home
                        </button>
                    )}
                </div>

                {/* Center Title */}
                <div className="header-center">
                    <div className="chatbot-avatar">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                    </div>
                    <div className="header-info">
                        <h2>Pluto Assistant</h2>
                        <p className="status-text">
                            {llmStatus ? (
                                <span className="status-online">
                                    Online
                                    {memoryStatus.hasMemory && (
                                        <span className="memory-indicator" title="Memory active - I remember our past conversations">
                                            <svg className="w-3 h-3 inline ml-1" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                                            </svg>
                                        </span>
                                    )}
                                </span>
                            ) : (
                                <span className="status-loading">Connecting...</span>
                            )}
                        </p>
                    </div>
                </div>
                <div className="header-actions">
                    <button
                        className="model-selector-btn"
                        onClick={() => setIsModelSelectorOpen(!isModelSelectorOpen)}
                        title="Choose AI model"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        {getModelInfo(selectedModel).name}
                        <span className="dropdown-arrow">▼</span>
                    </button>
                    <button className="clear-chat-btn" onClick={clearChat} title="Clear chat">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Model Selector Dropdown */}
            {isModelSelectorOpen && (
                <div className="model-selector-dropdown">
                    <div className="model-selector-header">
                        <h3>Select AI Model</h3>
                        <button onClick={() => setIsModelSelectorOpen(false)}>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    <div className="model-list">
                        {LLM_MODELS.map(model => (
                            <div
                                key={model.id}
                                className={`model-option ${selectedModel === model.id ? 'selected' : ''}`}
                                onClick={() => {
                                    setSelectedModel(model.id);
                                    setIsModelSelectorOpen(false);
                                }}
                            >
                                <span className="model-icon">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                </span>
                                <div className="model-info">
                                    <span className="model-name">{model.name}</span>
                                    <span className="model-description">{model.description}</span>
                                </div>
                                {selectedModel === model.id && (
                                    <span className="check-mark">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Messages Area */}
            <div className="chatbot-messages">
                <AnimatePresence mode="popLayout">
                    {messages.map((message, index) => (
                        <motion.div
                            key={message.id}
                            className={`message ${message.role} ${message.isError ? 'error' : ''}`}
                            initial={{ opacity: 0, y: 20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ 
                                duration: 0.3, 
                                delay: index === messages.length - 1 ? 0 : 0,
                                ease: [0.16, 1, 0.3, 1]
                            }}
                        >
                            {message.role === 'assistant' && (
                                <div className="message-avatar">
                                    {message.isError ? (
                                        <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    ) : (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                    )}
                                </div>
                            )}
                            <div className="message-content">
                                <div className="message-text">
                                    {formatContent(message.content)}
                                </div>
                                <div className="message-meta">
                                    <span className="message-time">
                                        {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    {/* Model/provider info intentionally hidden */}
                                    {message.responseTime && (
                                        <span className="message-time-taken">
                                            {message.responseTime}ms
                                        </span>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                <AnimatePresence>
                    {isLoading && (
                        <motion.div 
                            className="message assistant loading"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                        >
                            <div className="message-avatar">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div className="message-content">
                                <div className="typing-indicator">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div ref={messagesEndRef} />
            </div>

            {/* Suggested Prompts (show when few messages) */}
            <AnimatePresence>
                {messages.length < 3 && (
                    <motion.div 
                        className="suggested-prompts"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ duration: 0.3 }}
                    >
                        <p className="suggested-label">Try asking:</p>
                        <div className="prompts-grid">
                            {SUGGESTED_PROMPTS.map((prompt, i) => (
                                <motion.button
                                    key={i}
                                    className="prompt-chip"
                                    onClick={() => useSuggestedPrompt(prompt)}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: i * 0.05 }}
                                    whileHover={{ scale: 1.02, y: -2 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    {prompt}
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Input Area */}
            <motion.div 
                className="chatbot-input-area"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
            >
                <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask me anything about your career..."
                    disabled={isLoading}
                    rows={1}
                />
                <motion.button
                    className="send-btn"
                    onClick={sendMessage}
                    disabled={!input.trim() || isLoading}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                >
                    {isLoading ? (
                        <span className="loading-spinner">
                            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                            </svg>
                        </span>
                    ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                    )}
                </motion.button>
            </motion.div>

            {/* Minimal status only; no rotation stats shown */}
        </div>
    );
}
