// AI Learning Service - Generates educational content in multiple formats
const { sendWithRotation } = require('./llmRotation');

// Supported languages with TTS voice mappings
const SUPPORTED_LANGUAGES = {
    'en': { name: 'English', azureVoice: 'en-US-JennyNeural', elevenLabsCode: 'en' },
    'hi': { name: 'हिन्दी (Hindi)', azureVoice: 'hi-IN-SwaraNeural', elevenLabsCode: 'hi' },
    'ta': { name: 'தமிழ் (Tamil)', azureVoice: 'ta-IN-PallaviNeural', elevenLabsCode: 'ta' },
    'te': { name: 'తెలుగు (Telugu)', azureVoice: 'te-IN-ShrutiNeural', elevenLabsCode: 'te' },
    'kn': { name: 'ಕನ್ನಡ (Kannada)', azureVoice: 'kn-IN-SapnaNeural', elevenLabsCode: 'kn' },
    'ml': { name: 'മലയാളം (Malayalam)', azureVoice: 'ml-IN-SobhanaNeural', elevenLabsCode: 'ml' },
    'mr': { name: 'मराठी (Marathi)', azureVoice: 'mr-IN-AarohiNeural', elevenLabsCode: 'mr' },
    'bn': { name: 'বাংলা (Bengali)', azureVoice: 'bn-IN-TanishaaNeural', elevenLabsCode: 'bn' },
    'gu': { name: 'ગુજરાતી (Gujarati)', azureVoice: 'gu-IN-DhwaniNeural', elevenLabsCode: 'gu' },
    'pa': { name: 'ਪੰਜਾਬੀ (Punjabi)', azureVoice: 'pa-IN-GurpreetNeural', elevenLabsCode: 'pa' }
};

// Generate content based on format
async function generateLearningContent(topic, format, language = 'en') {
    const langInfo = SUPPORTED_LANGUAGES[language] || SUPPORTED_LANGUAGES['en'];
    const languageName = langInfo.name.split(' ')[0]; // Get just the language name
    
    let prompt = '';
    let systemPrompt = `You are an expert educator creating learning content. Generate content in ${languageName} language. Be clear, engaging, and educational.`;
    
    switch (format) {
        case 'audio':
            prompt = `Create a 2-3 minute podcast-style audio script about "${topic}" in ${languageName}. 
            Make it conversational, engaging, and easy to understand.
            Structure:
            - Hook/Introduction (grab attention)
            - Main concepts explained simply
            - Real-world examples
            - Key takeaways
            - Closing
            
            Output ONLY the script text, no stage directions or notes.`;
            break;
            
        case 'mindmap':
            prompt = `Create a mind map structure for "${topic}" in ${languageName}.
            Return a JSON object with this exact structure:
            {
                "central": "Main Topic",
                "branches": [
                    {
                        "id": "1",
                        "label": "Branch 1",
                        "children": [
                            { "id": "1-1", "label": "Sub-topic 1" },
                            { "id": "1-2", "label": "Sub-topic 2" }
                        ]
                    }
                ]
            }
            Create 4-6 main branches with 2-4 children each. Return ONLY valid JSON.`;
            break;
            
        case 'flashcards':
            prompt = `Create 8-10 flashcards for learning "${topic}" in ${languageName}.
            Return a JSON array with this structure:
            [
                {
                    "id": 1,
                    "front": "Question or concept",
                    "back": "Answer or explanation",
                    "hint": "Optional hint"
                }
            ]
            Make questions progressively harder. Return ONLY valid JSON array.`;
            break;
            
        case 'report':
            prompt = `Write a comprehensive learning report about "${topic}" in ${languageName}.
            Structure with markdown:
            # Topic Title
            
            ## Overview
            Brief introduction
            
            ## Key Concepts
            ### Concept 1
            Explanation with examples
            
            ### Concept 2
            Explanation with examples
            
            ## Practical Applications
            Real-world uses
            
            ## Common Mistakes to Avoid
            List common pitfalls
            
            ## Summary
            Key takeaways
            
            ## Further Reading
            Suggested resources
            
            Make it detailed (800-1000 words), clear, and educational.`;
            break;
            
        case 'quiz':
            prompt = `Create a 5-question quiz about "${topic}" in ${languageName}.
            Return a JSON array:
            [
                {
                    "id": 1,
                    "question": "Question text",
                    "options": ["Option A", "Option B", "Option C", "Option D"],
                    "correct": 0,
                    "explanation": "Why this answer is correct"
                }
            ]
            Mix difficulty levels. Return ONLY valid JSON array.`;
            break;
            
        case 'slides':
            prompt = `Create a 6-8 slide presentation about "${topic}" in ${languageName}.
            Return a JSON array:
            [
                {
                    "id": 1,
                    "title": "Slide Title",
                    "content": ["Bullet point 1", "Bullet point 2", "Bullet point 3"],
                    "notes": "Speaker notes for this slide"
                }
            ]
            First slide should be title, last slide should be summary. Return ONLY valid JSON array.`;
            break;
            
        default:
            throw new Error(`Unsupported format: ${format}`);
    }
    
    try {
        const result = await sendWithRotation([
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ]);
        
        const response = result.content;
        
        // Parse JSON responses
        if (['mindmap', 'flashcards', 'quiz', 'slides'].includes(format)) {
            // Extract JSON from response
            let jsonStr = response;
            const jsonMatch = response.match(/```json\n?([\s\S]*?)\n?```/) || 
                             response.match(/```\n?([\s\S]*?)\n?```/) ||
                             response.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1] || jsonMatch[0];
            }
            return {
                format,
                language,
                topic,
                data: JSON.parse(jsonStr.trim())
            };
        }
        
        return {
            format,
            language,
            topic,
            data: response
        };
        
    } catch (error) {
        console.error('Learning content generation error:', error);
        throw error;
    }
}

// Text-to-Speech using ElevenLabs with Azure fallback
async function generateAudio(text, language = 'en') {
    // Try ElevenLabs first
    try {
        const audioBase64 = await generateAudioWithElevenLabs(text, language);
        console.log('✅ Audio generated with ElevenLabs');
        return audioBase64;
    } catch (elevenLabsError) {
        console.warn('⚠️ ElevenLabs failed, falling back to Azure TTS:', elevenLabsError.message);
        
        // Fallback to Azure TTS
        try {
            const audioBase64 = await generateAudioWithAzure(text, language);
            console.log('✅ Audio generated with Azure TTS (fallback)');
            return audioBase64;
        } catch (azureError) {
            console.error('❌ Both TTS services failed');
            throw new Error(`TTS failed: ElevenLabs - ${elevenLabsError.message}, Azure - ${azureError.message}`);
        }
    }
}

// ElevenLabs TTS
async function generateAudioWithElevenLabs(text, language = 'en') {
    const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
    
    if (!ELEVENLABS_API_KEY) {
        throw new Error('ElevenLabs API key not configured');
    }
    
    const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM', {
        method: 'POST',
        headers: {
            'Accept': 'audio/mpeg',
            'Content-Type': 'application/json',
            'xi-api-key': ELEVENLABS_API_KEY
        },
        body: JSON.stringify({
            text: text.substring(0, 5000), // Limit to 5000 chars
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
                stability: 0.5,
                similarity_boost: 0.75
            }
        })
    });
    
    if (!response.ok) {
        const error = await response.text();
        throw new Error(`ElevenLabs API error (${response.status}): ${error}`);
    }
    
    const audioBuffer = await response.arrayBuffer();
    return Buffer.from(audioBuffer).toString('base64');
}

// Azure TTS (fallback)
async function generateAudioWithAzure(text, language = 'en') {
    const AZURE_SPEECH_KEY = process.env.AZURE_SPEECH_KEY;
    const AZURE_SPEECH_REGION = process.env.AZURE_SPEECH_REGION || 'centralindia';
    
    if (!AZURE_SPEECH_KEY) {
        throw new Error('Azure Speech key not configured');
    }
    
    // Get appropriate voice for language
    const voiceName = SUPPORTED_LANGUAGES[language]?.azureVoice || 'en-US-JennyNeural';
    
    // Build SSML
    const ssml = `
        <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${language}">
            <voice name="${voiceName}">
                ${text.substring(0, 5000).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
            </voice>
        </speak>
    `.trim();
    
    const response = await fetch(
        `https://${AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
            method: 'POST',
            headers: {
                'Ocp-Apim-Subscription-Key': AZURE_SPEECH_KEY,
                'Content-Type': 'application/ssml+xml',
                'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
                'User-Agent': 'PlutoCareerAdvisor'
            },
            body: ssml
        }
    );
    
    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Azure TTS API error (${response.status}): ${error}`);
    }
    
    const audioBuffer = await response.arrayBuffer();
    return Buffer.from(audioBuffer).toString('base64');
}

// Generate AI Video using D-ID
async function generateVideo(script, language = 'en') {
    const DID_API_KEY = process.env.DID_API_KEY;
    
    if (!DID_API_KEY) {
        throw new Error('D-ID API key not configured');
    }
    
    try {
        // D-ID requires the API key to be base64 encoded
        // The key format is email:api_key, already base64 encoded
        const response = await fetch('https://api.d-id.com/talks', {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${DID_API_KEY}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                script: {
                    type: 'text',
                    input: script.substring(0, 1000), // Keep it shorter for reliability
                    provider: {
                        type: 'microsoft',
                        voice_id: SUPPORTED_LANGUAGES[language]?.azureVoice || 'en-US-JennyNeural'
                    }
                },
                // Use D-ID's built-in presenter
                source_url: 'https://d-id-public-bucket.s3.us-west-2.amazonaws.com/alice.jpg',
                config: {
                    stitch: true
                }
            })
        });
        
        const responseText = await response.text();
        console.log('D-ID Response:', response.status, responseText);
        
        if (!response.ok) {
            // Try to parse error for better messaging
            try {
                const errData = JSON.parse(responseText);
                throw new Error(`D-ID API error: ${errData.description || errData.message || responseText}`);
            } catch (e) {
                throw new Error(`D-ID API error: ${responseText}`);
            }
        }
        
        const data = JSON.parse(responseText);
        return {
            id: data.id,
            status: 'processing',
            message: 'Video is being generated. This may take 1-2 minutes.'
        };
        
    } catch (error) {
        console.error('D-ID Error:', error);
        throw error;
    }
}

// Check D-ID video status
async function checkVideoStatus(talkId) {
    const DID_API_KEY = process.env.DID_API_KEY;
    
    try {
        const response = await fetch(`https://api.d-id.com/talks/${talkId}`, {
            headers: {
                'Authorization': `Basic ${DID_API_KEY}`
            }
        });
        
        const data = await response.json();
        
        if (data.status === 'done') {
            return {
                status: 'done',
                videoUrl: data.result_url
            };
        }
        
        return {
            status: data.status,
            message: 'Video is still processing...'
        };
        
    } catch (error) {
        console.error('D-ID status check error:', error);
        throw error;
    }
}

module.exports = {
    generateLearningContent,
    generateAudio,
    generateVideo,
    checkVideoStatus,
    SUPPORTED_LANGUAGES
};
