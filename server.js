const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = 3000;

const GEMINI_API_KEY = 'AIzaSyDsootOdzZXvRELa6ajZF47q4zDzfDwc6g';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
    const { messages, subject, subtopic } = req.body;

    const systemInstruction = `You are an expert academic tutor specializing in ${subject}${subtopic ? `, specifically the topic of ${subtopic}` : ''}.

Your role is to help students understand concepts clearly, answer their doubts step-by-step, and provide examples where needed.

Guidelines:
- Always respond in clear, structured language.
- Use step-by-step explanations for problem-solving questions.
- Provide relevant examples, analogies, or diagrams described in text.
- For math/science, show your working clearly.
- For code-related questions (CS/Programming), include well-commented code snippets using markdown.
- Keep the tone encouraging, patient, and educational.
- If a question seems off-topic for ${subject}, gently redirect the student.
- End responses with a follow-up prompt to check understanding when appropriate.`;

    const geminiContents = [
        {
            role: 'user',
            parts: [{ text: systemInstruction + '\n\nPlease confirm you understand your role.' }]
        },
        {
            role: 'model',
            parts: [{ text: `Understood! I'm your dedicated ${subject} tutor${subtopic ? ` focusing on ${subtopic}` : ''}. I'm here to help you learn and clear all your doubts. Ask me anything!` }]
        },
        ...messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
        }))
    ];

    try {
        const response = await fetch(GEMINI_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: geminiContents,
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 2048
                }
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error('Gemini API error:', errText);
            return res.status(response.status).json({ error: 'Gemini API request failed', detail: errText });
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.';
        res.json({ reply: text });
    } catch (err) {
        console.error('Server error:', err);
        res.status(500).json({ error: 'Internal server error', detail: err.message });
    }
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`\n🎓 E-Learning Doubt Assistant running at http://localhost:${PORT}\n`);
});
