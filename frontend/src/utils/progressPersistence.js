// Progress persistence utility for saving and restoring user progress

const STORAGE_KEYS = {
    FORM_DATA: 'career_advisor_form_data',
    CAREER_DATA: 'career_advisor_career_data',
    ALL_CAREER_PATHS: 'career_advisor_all_paths',
    ONBOARDING_COMPLETE: 'career_advisor_onboarding_complete',
    LAST_VIEW: 'career_advisor_last_view',
    SESSION_TIMESTAMP: 'career_advisor_session_timestamp'
};

// Save form data as user fills it
export const saveFormProgress = (formData) => {
    try {
        const data = {
            ...formData,
            timestamp: Date.now()
        };
        // Don't save the file object - it can't be serialized
        const { file, ...dataWithoutFile } = data;
        localStorage.setItem(STORAGE_KEYS.FORM_DATA, JSON.stringify(dataWithoutFile));
    } catch (error) {
        console.warn('Failed to save form progress:', error);
    }
};

// Load saved form data
export const loadFormProgress = () => {
    try {
        const data = localStorage.getItem(STORAGE_KEYS.FORM_DATA);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.warn('Failed to load form progress:', error);
        return null;
    }
};

// Clear form progress
export const clearFormProgress = () => {
    try {
        localStorage.removeItem(STORAGE_KEYS.FORM_DATA);
    } catch (error) {
        console.warn('Failed to clear form progress:', error);
    }
};

// Save career analysis results (keeps latest for quick access)
export const saveCareerData = (careerData) => {
    try {
        const data = {
            data: careerData,
            timestamp: Date.now()
        };
        localStorage.setItem(STORAGE_KEYS.CAREER_DATA, JSON.stringify(data));
        
        // Also add to all career paths
        addToAllCareerPaths(careerData);
    } catch (error) {
        console.warn('Failed to save career data:', error);
    }
};

// Add a new career path to the collection
export const addToAllCareerPaths = (careerData) => {
    try {
        const allPaths = getAllCareerPaths();
        const newPath = {
            id: Date.now().toString(),
            data: careerData,
            createdAt: Date.now(),
            title: careerData?.targetRole || careerData?.careerPath || 'Career Roadmap',
            userName: careerData?.name || 'User'
        };
        
        // Add new path at the beginning
        allPaths.unshift(newPath);
        
        // Keep only last 10 roadmaps to avoid storage limits
        const trimmedPaths = allPaths.slice(0, 10);
        
        localStorage.setItem(STORAGE_KEYS.ALL_CAREER_PATHS, JSON.stringify(trimmedPaths));
    } catch (error) {
        console.warn('Failed to add career path:', error);
    }
};

// Get all saved career paths
export const getAllCareerPaths = () => {
    try {
        const data = localStorage.getItem(STORAGE_KEYS.ALL_CAREER_PATHS);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.warn('Failed to load all career paths:', error);
        return [];
    }
};

// Delete a specific career path by ID
export const deleteCareerPath = (pathId) => {
    try {
        const allPaths = getAllCareerPaths();
        const filteredPaths = allPaths.filter(path => path.id !== pathId);
        localStorage.setItem(STORAGE_KEYS.ALL_CAREER_PATHS, JSON.stringify(filteredPaths));
        return filteredPaths;
    } catch (error) {
        console.warn('Failed to delete career path:', error);
        return getAllCareerPaths();
    }
};

// Load saved career data
export const loadCareerData = () => {
    try {
        const data = localStorage.getItem(STORAGE_KEYS.CAREER_DATA);
        if (!data) return null;
        
        const parsed = JSON.parse(data);
        // Check if data is older than 7 days
        const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in ms
        if (Date.now() - parsed.timestamp > maxAge) {
            clearCareerData();
            return null;
        }
        return parsed;
    } catch (error) {
        console.warn('Failed to load career data:', error);
        return null;
    }
};

// Clear career data
export const clearCareerData = () => {
    try {
        localStorage.removeItem(STORAGE_KEYS.CAREER_DATA);
    } catch (error) {
        console.warn('Failed to clear career data:', error);
    }
};

// Check if user has completed onboarding
export const hasCompletedOnboarding = () => {
    try {
        return localStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE) === 'true';
    } catch (error) {
        return false;
    }
};

// Mark onboarding as complete
export const setOnboardingComplete = () => {
    try {
        localStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
    } catch (error) {
        console.warn('Failed to save onboarding status:', error);
    }
};

// Save current view
export const saveCurrentView = (view) => {
    try {
        localStorage.setItem(STORAGE_KEYS.LAST_VIEW, view);
        localStorage.setItem(STORAGE_KEYS.SESSION_TIMESTAMP, Date.now().toString());
    } catch (error) {
        console.warn('Failed to save current view:', error);
    }
};

// Load last view
export const loadLastView = () => {
    try {
        const lastView = localStorage.getItem(STORAGE_KEYS.LAST_VIEW);
        const timestamp = localStorage.getItem(STORAGE_KEYS.SESSION_TIMESTAMP);
        
        if (!lastView || !timestamp) return null;
        
        // Only restore view if within 30 minutes
        const maxAge = 30 * 60 * 1000; // 30 minutes
        if (Date.now() - parseInt(timestamp) > maxAge) {
            return null;
        }
        
        return lastView;
    } catch (error) {
        return null;
    }
};

// Get all saved progress for welcome back modal
export const getSavedProgress = () => {
    const formData = loadFormProgress();
    const careerData = loadCareerData();
    
    if (!formData && !careerData) return null;
    
    return {
        formData: formData ? { name: formData.name, skills: formData.skills, interests: formData.interests } : null,
        careerData: careerData?.data || null,
        timestamp: Math.max(formData?.timestamp || 0, careerData?.timestamp || 0)
    };
};

// Clear all progress
export const clearAllProgress = () => {
    clearFormProgress();
    clearCareerData();
    try {
        localStorage.removeItem(STORAGE_KEYS.LAST_VIEW);
        localStorage.removeItem(STORAGE_KEYS.SESSION_TIMESTAMP);
    } catch (error) {
        console.warn('Failed to clear all progress:', error);
    }
};

// Export storage keys for direct access if needed
export { STORAGE_KEYS };
