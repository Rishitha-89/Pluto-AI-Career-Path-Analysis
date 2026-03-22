const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { generateToken, hashPassword, comparePassword, authenticateToken } = require('../middleware/auth');
const { query, isConnected } = require('../config/db');
const { bruteForceProtection, endpointRateLimit } = require('../middleware/guardrails');

// In-memory user store for demo mode (when DB is not connected)
const demoUsers = new Map();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', 
    endpointRateLimit('register', 5, 3600000), // 5 registrations per hour per IP
    async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validation
        if (!name || !email || !password) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Name, email, and password are required'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Password must be at least 6 characters'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Invalid email format'
            });
        }

        const hashedPassword = await hashPassword(password);
        const emailLower = email.toLowerCase();

        let newUser;

        if (isConnected()) {
            // Check if user already exists
            const existingUser = await query(
                'SELECT id FROM users WHERE email = $1',
                [emailLower]
            );

            if (existingUser.rows.length > 0) {
                return res.status(409).json({
                    error: 'User exists',
                    message: 'An account with this email already exists'
                });
            }

            // Create user in PostgreSQL
            const result = await query(
                `INSERT INTO users (email, name, password, created_at, updated_at)
                 VALUES ($1, $2, $3, NOW(), NOW())
                 RETURNING id, email, name, github, skills, interests, resume_uploaded, created_at`,
                [emailLower, name, hashedPassword]
            );

            newUser = result.rows[0];
            newUser.profile = {
                skills: newUser.skills || [],
                interests: newUser.interests || [],
                github: newUser.github,
                resumeUploaded: newUser.resume_uploaded
            };
        } else {
            // Demo mode - use in-memory store
            if (demoUsers.has(emailLower)) {
                return res.status(409).json({
                    error: 'User exists',
                    message: 'An account with this email already exists'
                });
            }

            const userId = uuidv4();
            const now = new Date().toISOString();

            newUser = {
                id: userId,
                name,
                email: emailLower,
                password: hashedPassword,
                createdAt: now,
                updatedAt: now,
                profile: {
                    skills: [],
                    interests: [],
                    github: null,
                    resumeUploaded: false
                }
            };

            demoUsers.set(emailLower, newUser);
        }

        // Generate token
        const token = generateToken(newUser);

        // Return user data (without password)
        const { password: _, ...userWithoutPassword } = newUser;

        res.status(201).json({
            message: 'Registration successful',
            user: userWithoutPassword,
            token
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to register user'
        });
    }
});

/**
 * POST /api/auth/login
 * Login user
 */
router.post('/login', 
    bruteForceProtection({ maxAttempts: 5, lockoutDuration: 900000 }), // 5 attempts, 15 min lockout
    async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Validation error',
                message: 'Email and password are required'
            });
        }

        const emailLower = email.toLowerCase();
        let user = null;

        if (isConnected()) {
            const result = await query(
                `SELECT id, email, name, password, github, skills, interests, resume_uploaded, created_at
                 FROM users WHERE email = $1`,
                [emailLower]
            );

            if (result.rows.length > 0) {
                user = result.rows[0];
                user.profile = {
                    skills: user.skills || [],
                    interests: user.interests || [],
                    github: user.github,
                    resumeUploaded: user.resume_uploaded
                };
            }
        } else {
            // Demo mode
            user = demoUsers.get(emailLower) || null;
        }

        if (!user) {
            return res.status(401).json({
                error: 'Authentication failed',
                message: 'Invalid email or password'
            });
        }

        const isValidPassword = await comparePassword(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                error: 'Authentication failed',
                message: 'Invalid email or password'
            });
        }

        // Generate token
        const token = generateToken(user);

        // Return user data (without password)
        const { password: _, ...userWithoutPassword } = user;

        res.json({
            message: 'Login successful',
            user: userWithoutPassword,
            token
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to login'
        });
    }
});

/**
 * GET /api/auth/me
 * Get current user profile
 */
router.get('/me', authenticateToken, async (req, res) => {
    try {
        let user = null;

        if (isConnected()) {
            const result = await query(
                `SELECT id, email, name, github, skills, interests, resume_uploaded, created_at
                 FROM users WHERE id = $1`,
                [req.user.id]
            );

            if (result.rows.length > 0) {
                user = result.rows[0];
                user.profile = {
                    skills: user.skills || [],
                    interests: user.interests || [],
                    github: user.github,
                    resumeUploaded: user.resume_uploaded
                };
            }
        } else {
            // Demo mode - find user by id
            for (const u of demoUsers.values()) {
                if (u.id === req.user.id) {
                    user = u;
                    break;
                }
            }
        }

        if (!user) {
            return res.status(404).json({
                error: 'Not found',
                message: 'User not found'
            });
        }

        const { password: _, ...userWithoutPassword } = user;
        res.json({ user: userWithoutPassword });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to get user profile'
        });
    }
});

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const { name, skills, interests, github } = req.body;

        let user = null;

        if (isConnected()) {
            // Prepare skills and interests arrays
            const skillsArray = skills
                ? (Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim()))
                : null;
            const interestsArray = interests
                ? (Array.isArray(interests) ? interests : interests.split(',').map(s => s.trim()))
                : null;

            // Build dynamic update query
            const updates = [];
            const values = [];
            let paramCount = 1;

            if (name) {
                updates.push(`name = $${paramCount++}`);
                values.push(name);
            }
            if (skillsArray) {
                updates.push(`skills = $${paramCount++}`);
                values.push(skillsArray);
            }
            if (interestsArray) {
                updates.push(`interests = $${paramCount++}`);
                values.push(interestsArray);
            }
            if (github !== undefined) {
                updates.push(`github = $${paramCount++}`);
                values.push(github);
            }

            updates.push(`updated_at = NOW()`);
            values.push(req.user.id);

            const result = await query(
                `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount}
                 RETURNING id, email, name, github, skills, interests, resume_uploaded`,
                values
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            user = result.rows[0];
            user.profile = {
                skills: user.skills || [],
                interests: user.interests || [],
                github: user.github,
                resumeUploaded: user.resume_uploaded
            };
        } else {
            // Demo mode
            for (const [email, u] of demoUsers.entries()) {
                if (u.id === req.user.id) {
                    if (name) u.name = name;
                    if (skills) u.profile.skills = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());
                    if (interests) u.profile.interests = Array.isArray(interests) ? interests : interests.split(',').map(s => s.trim());
                    if (github) u.profile.github = github;
                    u.updatedAt = new Date().toISOString();
                    user = u;
                    break;
                }
            }
        }

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const { password: _, ...userWithoutPassword } = user;
        res.json({
            message: 'Profile updated successfully',
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            error: 'Server error',
            message: 'Failed to update profile'
        });
    }
});

/**
 * GET /api/auth/google/callback
 * Handle Google OAuth callback
 */
router.get('/google/callback', async (req, res) => {
    try {
        const { code, state } = req.query;

        if (!code) {
            return res.status(400).json({ error: 'No authorization code provided' });
        }

        // Exchange code for token
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: process.env.GOOGLE_CLIENT_ID,
                client_secret: process.env.GOOGLE_CLIENT_SECRET,
                redirect_uri: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/google/callback`,
                grant_type: 'authorization_code'
            })
        });

        if (!tokenResponse.ok) {
            throw new Error('Failed to exchange authorization code');
        }

        const tokens = await tokenResponse.json();

        // Get user info
        const userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
            headers: { Authorization: `Bearer ${tokens.access_token}` }
        });

        const userInfo = await userInfoResponse.json();

        // Create or update user
        const { email, name, picture } = userInfo;
        const emailLower = email.toLowerCase();
        let user;

        if (isConnected()) {
            // Check if user exists
            let result = await query('SELECT * FROM users WHERE email = $1', [emailLower]);

            if (result.rows.length === 0) {
                // Create new user
                result = await query(
                    'INSERT INTO users (id, name, email, profile_picture, oauth_provider, created_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING *',
                    [uuidv4(), name, emailLower, picture, 'google']
                );
            }

            user = result.rows[0];
        } else {
            // Demo mode
            if (!demoUsers.has(emailLower)) {
                demoUsers.set(emailLower, {
                    id: uuidv4(),
                    name,
                    email: emailLower,
                    profile_picture: picture,
                    oauth_provider: 'google',
                    created_at: new Date().toISOString()
                });
            }
            user = demoUsers.get(emailLower);
        }

        // Generate token
        const token = generateToken({ id: user.id, email: user.email });

        // Redirect to frontend with token
        res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}?token=${token}&user=${encodeURIComponent(JSON.stringify(user))}`);

    } catch (error) {
        console.error('Google OAuth error:', error);
        res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}?error=oauth_failed`);
    }
});

/**
 * GET /api/auth/microsoft/callback
 * Handle Microsoft OAuth callback
 */
router.get('/microsoft/callback', async (req, res) => {
    try {
        const { code, state } = req.query;

        if (!code) {
            return res.status(400).json({ error: 'No authorization code provided' });
        }

        // Exchange code for token
        const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: process.env.MICROSOFT_CLIENT_ID,
                client_secret: process.env.MICROSOFT_CLIENT_SECRET,
                redirect_uri: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/microsoft/callback`,
                grant_type: 'authorization_code'
            })
        });

        if (!tokenResponse.ok) {
            throw new Error('Failed to exchange authorization code');
        }

        const tokens = await tokenResponse.json();

        // Get user info
        const userInfoResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
            headers: { Authorization: `Bearer ${tokens.access_token}` }
        });

        const userInfo = await userInfoResponse.json();

        // Create or update user
        const email = userInfo.userPrincipalName || userInfo.mail;
        const name = userInfo.displayName;
        const emailLower = email.toLowerCase();
        let user;

        if (isConnected()) {
            // Check if user exists
            let result = await query('SELECT * FROM users WHERE email = $1', [emailLower]);

            if (result.rows.length === 0) {
                // Create new user
                result = await query(
                    'INSERT INTO users (id, name, email, oauth_provider, created_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING *',
                    [uuidv4(), name, emailLower, 'microsoft']
                );
            }

            user = result.rows[0];
        } else {
            // Demo mode
            if (!demoUsers.has(emailLower)) {
                demoUsers.set(emailLower, {
                    id: uuidv4(),
                    name,
                    email: emailLower,
                    oauth_provider: 'microsoft',
                    created_at: new Date().toISOString()
                });
            }
            user = demoUsers.get(emailLower);
        }

        // Generate token
        const token = generateToken({ id: user.id, email: user.email });

        // Redirect to frontend with token
        res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}?token=${token}&user=${encodeURIComponent(JSON.stringify(user))}`);

    } catch (error) {
        console.error('Microsoft OAuth error:', error);
        res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}?error=oauth_failed`);
    }
});

// Export demo users for other routes (in demo mode)
router.getDemoUsers = () => demoUsers;

module.exports = router;
