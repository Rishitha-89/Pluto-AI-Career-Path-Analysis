/**
 * API Service for AI Career Advisor
 * Handles all communication with the backend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Helper to get auth token
const getAuthToken = () => localStorage.getItem('authToken');

// Helper for API requests
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = getAuthToken();

    const headers = {
        ...options.headers,
    };

    // Don't set Content-Type for FormData (let browser set it with boundary)
    if (!(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(url, {
            ...options,
            headers,
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || data.error || 'API request failed');
        }

        return data;
    } catch (error) {
        console.error(`API Error [${endpoint}]:`, error);
        throw error;
    }
}

// Axios-like wrapper for easy HTTP methods
const api = {
    async get(endpoint, config = {}) {
        let url = endpoint;
        if (config.params) {
            const params = new URLSearchParams(config.params);
            url = `${endpoint}?${params}`;
        }
        const data = await apiRequest(url, { method: 'GET', ...config });
        return { data };
    },
    
    async post(endpoint, body = {}, config = {}) {
        const data = await apiRequest(endpoint, {
            method: 'POST',
            body: body instanceof FormData ? body : JSON.stringify(body),
            ...config
        });
        return { data };
    },
    
    async put(endpoint, body = {}, config = {}) {
        const data = await apiRequest(endpoint, {
            method: 'PUT',
            body: JSON.stringify(body),
            ...config
        });
        return { data };
    },
    
    async delete(endpoint, config = {}) {
        const data = await apiRequest(endpoint, { method: 'DELETE', ...config });
        return { data };
    },
    
    async patch(endpoint, body = {}, config = {}) {
        const data = await apiRequest(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(body),
            ...config
        });
        return { data };
    }
};

// =============================================
// AUTH API
// =============================================

export const authAPI = {
    /**
     * Register a new user
     */
    async register(name, email, password) {
        const data = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password }),
        });

        if (data.token) {
            localStorage.setItem('authToken', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
        }

        return data;
    },

    /**
     * Login user
     */
    async login(email, password) {
        const data = await apiRequest('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        if (data.token) {
            localStorage.setItem('authToken', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
        }

        return data;
    },

    /**
     * Logout user
     */
    logout() {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
    },

    /**
     * Get current user
     */
    async getCurrentUser() {
        return apiRequest('/api/auth/me');
    },

    /**
     * Update user profile
     */
    async updateProfile(profileData) {
        return apiRequest('/api/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData),
        });
    },

    /**
     * Check if user is logged in
     */
    isLoggedIn() {
        return !!getAuthToken();
    },

    /**
     * Get stored user data
     */
    getStoredUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },
};

// =============================================
// CAREER API
// =============================================

export const careerAPI = {
    /**
     * Analyze career path with profile data and optional resume
     */
    async analyzeCareer(profileData, resumeFile = null) {
        const formData = new FormData();

        formData.append('name', profileData.name || '');
        formData.append('skills', profileData.skills || '');
        formData.append('interests', profileData.interests || '');
        formData.append('github', profileData.github || '');

        if (resumeFile) {
            formData.append('resume', resumeFile);
        }

        return apiRequest('/api/career/analyze', {
            method: 'POST',
            body: formData,
        });
    },

    /**
     * Generate ATS-friendly resume (PDF + DOCX)
     */
    async generateATSResume(profileData, resumeFile = null, model = null) {
        const formData = new FormData();
        formData.append('profile', JSON.stringify(profileData));
        if (resumeFile) formData.append('resume', resumeFile);
        if (model) formData.append('model', model);

        return apiRequest('/api/career/resume/ats', {
            method: 'POST',
            body: formData,
        });
    },

    /**
     * Get all saved career paths for current user
     */
    async getCareerPaths() {
        return apiRequest('/api/career/paths');
    },

    /**
     * Get a specific career path by ID
     */
    async getCareerPath(id) {
        return apiRequest(`/api/career/paths/${id}`);
    },

    /**
     * Update progress on a career path
     */
    async updateProgress(id, progressData) {
        return apiRequest(`/api/career/paths/${id}/progress`, {
            method: 'PUT',
            body: JSON.stringify(progressData),
        });
    },

    /**
     * Chat with AI career advisor
     */
    async chat(message, conversationId = null) {
        return apiRequest('/api/career/chat', {
            method: 'POST',
            body: JSON.stringify({ message, conversationId }),
        });
    },

    /**
     * Get learning resources
     */
    async getResources(role = null, skills = null) {
        const params = new URLSearchParams();
        if (role) params.append('role', role);
        if (skills) params.append('skills', skills);

        const queryString = params.toString();
        return apiRequest(`/api/career/resources${queryString ? '?' + queryString : ''}`);
    },

    /**
     * Get all saved ATS resumes for current user
     */
    async getResumes() {
        return apiRequest('/api/career/resumes');
    },

    /**
     * Get a specific ATS resume by ID (includes files)
     */
    async getResume(id) {
        return apiRequest(`/api/career/resumes/${id}`);
    },

    /**
     * Get list of supported countries for market intelligence
     */
    async getMarketIntelCountries() {
        return apiRequest('/api/career/market-intel/countries');
    },

    /**
     * Get market intelligence for skills with country support
     */
    async getMarketIntel(skills, country = 'us') {
        return apiRequest('/api/career/market-intel', {
            method: 'POST',
            body: JSON.stringify({ skills, country }),
        });
    },

    /**
     * Validate skills
     */
    async validateSkills(skills) {
        return apiRequest('/api/career/validate-skills', {
            method: 'POST',
            body: JSON.stringify({ skills }),
        });
    },

    /**
     * Get exchange rates
     */
    async getExchangeRates() {
        return apiRequest('/api/career/exchange-rates');
    },

    /**
     * Aggregate job listings
     */
    async aggregateJobs(role, country = 'IN') {
        return apiRequest('/api/career/jobs-aggregate', {
            method: 'POST',
            body: JSON.stringify({ role, country }),
        });
    },

    // =============================================
    // MARKET OBSERVABILITY
    // =============================================

    /**
     * Get full market observability data
     */
    async getObservabilityData(skills = []) {
        const params = skills.length > 0 ? `?skills=${skills.join(',')}` : '';
        return apiRequest(`/api/career/observability${params}`);
    },

    /**
     * Get GitHub trending data
     */
    async getGitHubTrends() {
        return apiRequest('/api/career/observability/github');
    },

    /**
     * Get Stack Overflow trends
     */
    async getStackOverflowTrends() {
        return apiRequest('/api/career/observability/stackoverflow');
    },

    /**
     * Get layoff/hiring data
     */
    async getLayoffData() {
        return apiRequest('/api/career/observability/layoffs');
    },

    /**
     * Get market alerts
     */
    async getMarketAlerts(skills = []) {
        const params = skills.length > 0 ? `?skills=${skills.join(',')}` : '';
        return apiRequest(`/api/career/observability/alerts${params}`);
    },

    /**
     * Get demand curves for skills
     */
    async getDemandCurves(skills = []) {
        const params = skills.length > 0 ? `?skills=${skills.join(',')}` : '';
        return apiRequest(`/api/career/observability/demand${params}`);
    },

    /**
     * Fetch GitHub projects for inspiration
     */
    async fetchGitHubProjects(topics, keywords = null) {
        return apiRequest('/api/career/github-projects', {
            method: 'POST',
            body: JSON.stringify({ topics, keywords }),
        });
    },
};

// =============================================
// STATUS API
// =============================================

export const statusAPI = {
    /**
     * Check API health
     */
    async getStatus() {
        return apiRequest('/api/status');
    },

    /**
     * Check if backend is available
     */
    async isBackendAvailable() {
        try {
            await fetch(`${API_BASE_URL}/api/status`);
            return true;
        } catch {
            return false;
        }
    },
};

// =============================================
// SKILLS API - Skill Verification & Assessments
// =============================================

export const skillsAPI = {
    /**
     * Get all available career paths (dynamic)
     */
    async getAvailableCareers() {
        return apiRequest('/api/skills/careers');
    },

    /**
     * Get all skill categories
     */
    async getCategories() {
        return apiRequest('/api/skills/categories');
    },

    /**
     * Get available assessments
     */
    async getAvailableAssessments() {
        return apiRequest('/api/skills/assessment/available');
    },

    /**
     * Get skill assessment questions
     */
    async getAssessment(skill, level = 'intermediate') {
        return apiRequest(`/api/skills/assessment/${skill}?level=${level}`);
    },

    /**
     * Submit assessment answers for evaluation
     */
    async evaluateAssessment(skill, answers, level = 'intermediate') {
        return apiRequest(`/api/skills/assessment/${skill}/evaluate`, {
            method: 'POST',
            body: JSON.stringify({ answers, level }),
        });
    },

    /**
     * Get a quick quiz for a skill (5 questions)
     */
    async getQuickQuiz(skill) {
        return apiRequest(`/api/skills/quick-quiz/${skill}`);
    },

    /**
     * Validate claimed skills
     */
    async validateSkills(skills) {
        return apiRequest('/api/skills/validate', {
            method: 'POST',
            body: JSON.stringify({ skills }),
        });
    },
};

// =============================================
// JOBS API - Job Application Tracking
// =============================================

export const jobsAPI = {
    /**
     * Get all job applications
     */
    async getApplications(filters = {}) {
        const params = new URLSearchParams();
        if (filters.status) params.append('status', filters.status);
        if (filters.company) params.append('company', filters.company);
        if (filters.limit) params.append('limit', filters.limit);
        
        const queryString = params.toString();
        return apiRequest(`/api/jobs/applications${queryString ? '?' + queryString : ''}`);
    },

    /**
     * Get a specific job application
     */
    async getApplication(id) {
        return apiRequest(`/api/jobs/applications/${id}`);
    },

    /**
     * Create a new job application
     */
    async createApplication(applicationData) {
        return apiRequest('/api/jobs/applications', {
            method: 'POST',
            body: JSON.stringify(applicationData),
        });
    },

    /**
     * Update a job application
     */
    async updateApplication(id, applicationData) {
        return apiRequest(`/api/jobs/applications/${id}`, {
            method: 'PUT',
            body: JSON.stringify(applicationData),
        });
    },

    /**
     * Update application status
     */
    async updateStatus(id, status) {
        return apiRequest(`/api/jobs/applications/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    },

    /**
     * Delete a job application
     */
    async deleteApplication(id) {
        return apiRequest(`/api/jobs/applications/${id}`, {
            method: 'DELETE',
        });
    },

    /**
     * Add interview to an application
     */
    async addInterview(applicationId, interviewData) {
        return apiRequest(`/api/jobs/applications/${applicationId}/interviews`, {
            method: 'POST',
            body: JSON.stringify(interviewData),
        });
    },

    /**
     * Update an interview
     */
    async updateInterview(interviewId, interviewData) {
        return apiRequest(`/api/jobs/interviews/${interviewId}`, {
            method: 'PATCH',
            body: JSON.stringify(interviewData),
        });
    },

    /**
     * Get upcoming interviews
     */
    async getUpcomingInterviews() {
        return apiRequest('/api/jobs/interviews/upcoming');
    },

    /**
     * Get job application analytics
     */
    async getAnalytics() {
        return apiRequest('/api/jobs/analytics');
    },

    /**
     * Get available status types
     */
    async getStatusTypes() {
        return apiRequest('/api/jobs/status-types');
    },

    /**
     * Bulk import applications
     */
    async bulkImport(applications) {
        return apiRequest('/api/jobs/applications/bulk', {
            method: 'POST',
            body: JSON.stringify({ applications }),
        });
    },
};

// =============================================
// MEMORY API - Supermemory Integration
// =============================================

export const memoryAPI = {
    /**
     * Get memory insights and profile summary
     */
    async getInsights() {
        return apiRequest('/api/career/memory/insights');
    },

    /**
     * Get personalized greeting based on memory
     */
    async getGreeting() {
        return apiRequest('/api/career/memory/greeting');
    },

    /**
     * Get user's memory profile with context
     */
    async getProfile(query = '') {
        const params = query ? `?query=${encodeURIComponent(query)}` : '';
        return apiRequest(`/api/career/memory/profile${params}`);
    },

    /**
     * Search user's memories
     */
    async search(query, limit = 5) {
        return apiRequest('/api/career/memory/search', {
            method: 'POST',
            body: JSON.stringify({ query, limit }),
        });
    },

    /**
     * Store a custom memory
     */
    async store(content, type = 'custom', metadata = {}) {
        return apiRequest('/api/career/memory/store', {
            method: 'POST',
            body: JSON.stringify({ content, type, metadata }),
        });
    },

    /**
     * Store a career goal
     */
    async storeGoal(goal, options = {}) {
        return apiRequest('/api/career/memory/goal', {
            method: 'POST',
            body: JSON.stringify({
                goal,
                targetDate: options.targetDate,
                priority: options.priority,
                description: options.description,
                actionItems: options.actionItems || [],
            }),
        });
    },

    /**
     * Get all career goals
     */
    async getGoals() {
        return apiRequest('/api/career/memory/goals');
    },

    /**
     * Store learning progress
     */
    async storeLearning(data) {
        return apiRequest('/api/career/memory/learning', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    /**
     * Get learning history
     */
    async getLearning() {
        return apiRequest('/api/career/memory/learning');
    },

    /**
     * Check memory service health
     */
    async checkHealth() {
        return apiRequest('/api/career/memory/health');
    },
};

// =============================================
// JOB SEARCH API
// =============================================

export const jobSearchAPI = {
    /**
     * Search jobs with filters
     */
    async search(query, filters = {}, page = 1, limit = 20) {
        const params = new URLSearchParams({
            q: query,
            page: page.toString(),
            limit: limit.toString(),
            ...(filters.country && { country: filters.country }),
            ...(filters.workMode && { workMode: filters.workMode }),
            ...(filters.experienceLevel && { experienceLevel: filters.experienceLevel }),
            ...(filters.salaryMin && { salaryMin: filters.salaryMin.toString() }),
            ...(filters.salaryMax && { salaryMax: filters.salaryMax.toString() }),
            ...(filters.skills?.length && { skills: filters.skills.join(',') }),
            ...(filters.sources?.length && { sources: filters.sources.join(',') }),
            ...(filters.postedWithin && { postedWithin: filters.postedWithin.toString() }),
            ...(filters.sortBy && { sortBy: filters.sortBy }),
            ...(filters.sortOrder && { sortOrder: filters.sortOrder }),
        });
        return apiRequest(`/api/job-search/search?${params}`);
    },

    /**
     * Get personalized job recommendations
     */
    async getRecommended(limit = 20, minMatchScore = 50) {
        const params = new URLSearchParams({
            limit: limit.toString(),
            minMatchScore: minMatchScore.toString(),
        });
        return apiRequest(`/api/job-search/recommended?${params}`);
    },

    /**
     * Get trending job roles
     */
    async getTrending(country = null) {
        const params = country ? `?country=${country}` : '';
        return apiRequest(`/api/job-search/trending${params}`);
    },

    /**
     * Get job statistics
     */
    async getStats(country = null) {
        const params = country ? `?country=${country}` : '';
        return apiRequest(`/api/job-search/stats${params}`);
    },

    /**
     * Get available filter options
     */
    async getFilters() {
        return apiRequest('/api/job-search/filters');
    },

    /**
     * Get platform search URLs
     */
    async getPlatformUrls(query, country = 'IN', location = '') {
        const params = new URLSearchParams({ q: query, country, location });
        return apiRequest(`/api/job-search/platforms?${params}`);
    },

    /**
     * Get salary data for a role
     */
    async getSalaryData(role, country = 'IN') {
        return apiRequest(`/api/job-search/salary/${encodeURIComponent(role)}?country=${country}`);
    },

    /**
     * Save a job
     */
    async saveJob(jobId, notes = '') {
        return apiRequest(`/api/job-search/save/${jobId}`, {
            method: 'POST',
            body: JSON.stringify({ notes }),
        });
    },

    /**
     * Remove a saved job
     */
    async unsaveJob(jobId) {
        return apiRequest(`/api/job-search/save/${jobId}`, {
            method: 'DELETE',
        });
    },

    /**
     * Get saved jobs
     */
    async getSavedJobs(page = 1, limit = 20) {
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        return apiRequest(`/api/job-search/saved?${params}`);
    },

    /**
     * Create a job alert
     */
    async createAlert(alertData) {
        return apiRequest('/api/job-search/alerts', {
            method: 'POST',
            body: JSON.stringify(alertData),
        });
    },

    /**
     * Get user's job alerts
     */
    async getAlerts() {
        return apiRequest('/api/job-search/alerts');
    },

    /**
     * Delete a job alert
     */
    async deleteAlert(alertId) {
        return apiRequest(`/api/job-search/alerts/${alertId}`, {
            method: 'DELETE',
        });
    },

    /**
     * Trigger a manual job refresh
     */
    async refresh(query, country = 'US') {
        return apiRequest('/api/job-search/refresh', {
            method: 'POST',
            body: JSON.stringify({ query, country }),
        });
    },

    /**
     * Aggregate jobs from all sources (real-time)
     */
    async aggregate(query, country = 'US', workMode = null, limit = 30) {
        return apiRequest('/api/job-search/aggregate', {
            method: 'POST',
            body: JSON.stringify({ query, country, workMode, limit }),
        });
    },

    /**
     * Get scheduler status
     */
    async getSchedulerStatus() {
        return apiRequest('/api/job-search/scheduler/status');
    },
};

// Export axios-like api object as default for TanStack Query compatibility
export { api };

export default api;