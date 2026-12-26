const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const OPENAI_COMPATIBLE = {
  openai: {
    url: ['https:/', 'api' + '.openai.com', 'v1', 'chat', 'completions'].join('/'),
    model: 'gpt-4o',
    env: process.env.OPENAI_API_KEY
  },
  deepseek: {
    url: ['https:/', 'api' + '.deepseek.com', 'chat', 'completions'].join('/'),
    model: 'deepseek-chat',
    env: process.env.DEEPSEEK_API_KEY
  },
  grok: {
    url: ['https:/', 'api' + '.x.ai', 'v1', 'chat', 'completions'].join('/'),
    model: 'grok-2-latest',
    env: process.env.GROK_API_KEY
  },
  groq: {
    url: ['https:/', 'api' + '.groq.com', 'openai', 'v1', 'chat', 'completions'].join('/'),
    model: 'llama-3.3-70b-versatile',
    env: process.env.GROQ_API_KEY
  },
  mistral: {
    url: ['https:/', 'api' + '.mistral.ai', 'v1', 'chat', 'completions'].join('/'),
    model: 'mistral-large-latest',
    env: process.env.MISTRAL_API_KEY
  },
  perplexity: {
    url: ['https:/', 'api' + '.perplexity.ai', 'chat', 'completions'].join('/'),
    model: 'sonar-pro',
    env: process.env.PERPLEXITY_API_KEY
  },
  qwen: {
    url: ['https:/', 'dashscope-intl' + '.aliyuncs.com', 'compatible-mode', 'v1', 'chat', 'completions'].join('/'),
    model: 'qwen-max',
    env: process.env.QWEN_API_KEY
  }
};

app.post('/api/ask', async (req, res) => {
  const { prompt, provider, apiKey, shortMode } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'La pregunta está vacía.' });
  }

  const systemInstruction = shortMode
    ? 'Responde de forma muy breve, directa y resumida en máximo 3 líneas.'
    : 'Responde de forma clara, completa y bien estructurada.';

  try {
    let reply = '';

    // 1. Proveedores compatibles con el estándar OpenAI
    if (OPENAI_COMPATIBLE[provider]) {
      const config = OPENAI_COMPATIBLE[provider];
      const key = apiKey || config.env;
      if (!key) throw new Error(`Falta configurar la API Key de ${provider.toUpperCase()}.`);

      const response = await fetch(config.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt }
          ]
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || `Error HTTP ${response.status}`);
      }
      reply = data.choices?.[0]?.message?.content || 'Sin respuesta del modelo.';
    }

    // 2. Google Gemini
    else if (provider === 'gemini') {
      const key = apiKey || process.env.GEMINI_API_KEY;
      if (!key) throw new Error('Falta configurar la API Key de Google Gemini.');

      const url = ['https:/', 'generativelanguage' + '.googleapis.com', 'v1beta', 'models', 'gemini-2.5-flash:generateContent'].join('/') + '?key=' + key;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || `Error HTTP ${response.status}`);
      }
      reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sin respuesta de Gemini.';
    }

    // 3. Anthropic Claude
    else if (provider === 'anthropic') {
      const key = apiKey || process.env.ANTHROPIC_API_KEY;
      if (!key) throw new Error('Falta configurar la API Key de Anthropic.');

      const response = await fetch(['https:/', 'api' + '.anthropic.com', 'v1', 'messages'].join('/'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-7-sonnet-20250219',
          max_tokens: shortMode ? 300 : 1500,
          system: systemInstruction,
          messages: [{ role: 'user', content: prompt }]
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || `Error HTTP ${response.status}`);
      }
      reply = data.content?.[0]?.text || 'Sin respuesta de Claude.';
    }

    // 4. Cohere
    else if (provider === 'cohere') {
      const key = apiKey || process.env.COHERE_API_KEY;
      if (!key) throw new Error('Falta configurar la API Key de Cohere.');

      const response = await fetch(['https:/', 'api' + '.cohere.com', 'v2', 'chat'].join('/'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: 'command-r-plus',
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt }
          ]
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Error HTTP ${response.status}`);
      }
      reply = data.message?.content?.[0]?.text || 'Sin respuesta de Cohere.';
    } else {
      throw new Error('Proveedor no soportado.');
    }

    res.json({ reply });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Newton activo en http://localhost:${PORT}`);
});