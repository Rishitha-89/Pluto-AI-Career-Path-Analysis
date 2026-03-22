const express = require('express');
const router = express.Router();
const { 
    generateLearningContent, 
    generateAudio, 
    generateVideo,
    checkVideoStatus,
    SUPPORTED_LANGUAGES 
} = require('../services/learningService');
const { rateLimit, validateRequest } = require('../middleware/routeSecurity');
const { guardPromptInjection } = require('../middleware/validation');

// Get supported languages
router.get('/languages', (req, res) => {
    const languages = Object.entries(SUPPORTED_LANGUAGES).map(([code, info]) => ({
        code,
        name: info.name
    }));
    res.json({ languages });
});

// Generate learning content
router.post('/generate', 
    rateLimit('learning'),
    guardPromptInjection(['topic']),
    async (req, res) => {
    try {
        const { topic, format, language = 'en' } = req.body;
        
        if (!topic || !format) {
            return res.status(400).json({ error: 'Topic and format are required' });
        }
        
        const validFormats = ['audio', 'mindmap', 'flashcards', 'report', 'quiz', 'slides'];
        if (!validFormats.includes(format)) {
            return res.status(400).json({ 
                error: `Invalid format. Supported: ${validFormats.join(', ')}` 
            });
        }
        
        console.log(`📚 Generating ${format} content for "${topic}" in ${language}`);
        
        const content = await generateLearningContent(topic, format, language);
        
        // If audio format, also generate TTS
        if (format === 'audio' && content.data) {
            try {
                console.log('🎧 Generating audio with ElevenLabs...');
                const audioBase64 = await generateAudio(content.data, language);
                content.audio = audioBase64;
                console.log('✅ Audio generated successfully');
            } catch (audioError) {
                console.error('Audio generation failed:', audioError.message);
                content.audioError = 'Audio generation failed. Text content is still available.';
            }
        }
        
        res.json(content);
        
    } catch (error) {
        console.error('Learning content error:', error);
        res.status(500).json({ error: error.message || 'Failed to generate learning content' });
    }
});

// Generate video (async - returns job ID or fallback to audio)
router.post('/video', 
    rateLimit('video'),
    guardPromptInjection(['script']),
    async (req, res) => {
    try {
        const { script, language = 'en' } = req.body;
        
        if (!script) {
            return res.status(400).json({ error: 'Script is required' });
        }
        
        console.log('🎬 Starting video generation with D-ID...');
        
        try {
            const result = await generateVideo(script, language);
            res.json(result);
        } catch (didError) {
            // D-ID failed - fallback to audio-only mode
            console.log('⚠️ D-ID failed, falling back to audio mode:', didError.message);
            
            try {
                console.log('🎧 Generating audio fallback...');
                const audioBase64 = await generateAudio(script.substring(0, 3000), language);
                
                res.json({
                    id: 'audio-fallback-' + Date.now(),
                    status: 'done',
                    fallback: true,
                    audioBase64: audioBase64,
                    message: 'Video generation unavailable. Audio generated instead.'
                });
            } catch (audioError) {
                throw new Error('Both video and audio generation failed');
            }
        }
        
    } catch (error) {
        console.error('Video generation error:', error);
        res.status(500).json({ error: error.message || 'Failed to start video generation' });
    }
});

// Check video status
router.get('/video/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const status = await checkVideoStatus(id);
        res.json(status);
    } catch (error) {
        console.error('Video status error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Generate audio only (for text-to-speech)
router.post('/audio', async (req, res) => {
    try {
        const { text, language = 'en' } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }
        
        console.log('🎧 Generating audio...');
        const audioBase64 = await generateAudio(text, language);
        
        res.json({ 
            audio: audioBase64,
            format: 'mp3',
            encoding: 'base64'
        });
        
    } catch (error) {
        console.error('Audio error:', error);
        res.status(500).json({ error: error.message || 'Failed to generate audio' });
    }
});

// ============================================
// TOPIC LEARNING RESOURCES
// ============================================

const { 
    fetchAllResources, 
    generateTopicsForWeek 
} = require('../services/topicScraper');

// Get learning resources for a specific topic
router.get('/resources/:topic', async (req, res) => {
    try {
        const { topic } = req.params;
        
        if (!topic) {
            return res.status(400).json({ error: 'Topic is required' });
        }

        console.log(`📖 Fetching learning resources for: "${topic}"`);
        const resources = await fetchAllResources(decodeURIComponent(topic));
        
        res.json({
            success: true,
            topic: decodeURIComponent(topic),
            resources
        });
    } catch (error) {
        console.error('Resources fetch error:', error);
        res.status(500).json({ error: error.message || 'Failed to fetch resources' });
    }
});

// Generate topics for a week in the roadmap
router.post('/topics', (req, res) => {
    try {
        const { weekTitle, weekDescription, weekIndex } = req.body;
        
        if (!weekTitle) {
            return res.status(400).json({ error: 'Week title is required' });
        }

        const topics = generateTopicsForWeek(weekTitle, weekDescription, weekIndex || 0);
        
        res.json({
            success: true,
            weekTitle,
            topics
        });
    } catch (error) {
        console.error('Topics generation error:', error);
        res.status(500).json({ error: error.message || 'Failed to generate topics' });
    }
});

module.exports = router;
