const express = require('express');
const axios = require('axios');
const router = express.Router();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GPT_MODEL = process.env.GPT_MODEL || 'gpt-3.5-turbo';

router.get('/status', (req, res) => {
  if (!OPENAI_API_KEY) {
    return res.status(500).json({
      success: false,
      error: 'OPENAI_API_KEY is not configured on the server'
    });
  }

  res.json({
    success: true,
    message: 'OpenAI GPT route is configured',
    model: GPT_MODEL
  });
});

router.post('/chat', async (req, res) => {
  if (!OPENAI_API_KEY) {
    return res.status(500).json({
      success: false,
      error: 'OPENAI_API_KEY is not configured on the server'
    });
  }

  const { messages, model = GPT_MODEL, temperature = 0.7, max_tokens = 1000 } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Request body must include a non-empty messages array.'
    });
  }

  try {
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model,
        messages,
        temperature,
        max_tokens
      },
      {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    res.json({
      success: true,
      model: response.data.model,
      usage: response.data.usage,
      choices: response.data.choices
    });
  } catch (error) {
    console.error('OpenAI GPT request failed:', error.response?.data || error.message || error);
    const status = error.response?.status || 500;
    const data = error.response?.data || { error: 'OpenAI GPT request failed' };
    res.status(status).json({ success: false, ...data });
  }
});

module.exports = router;
