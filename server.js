require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const app = express();
const PORT = 3000;

app.set('view engine', 'ejs');
app.use(bodyParser.urlencoded({ extended: true }));
app.get('/', (req, res) => {
  res.render('index', { error: null });
});

app.post('/planner', async (req, res) => {
  const prompt = req.body.prompt;
  if (!prompt || prompt.trim() === '') {
    return res.render('index', { error: 'Please enter a prompt.' });
  }
  try {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
  model: "mistral:latest",
  prompt:  `
You are an assistant that ONLY outputs a strict JSON study plan.
Do NOT leave placeholders. Fill every "practice" array with at least 10 actual problems with titles and URLs.
Do NOT include ellipsis (...), comments, or any text outside JSON.
Follow this exact format:
{
  "title": "string",
  "days": [
    {
      "day": number,
      "topic": "string",
      "duration": "string",
      "reference": { "title": "string", "url": "string" },
      "practice": [
        { "title": "string", "url": "string" }
      ]
    }
  ]
}
User prompt: ${prompt}`,
  stream: false
})
    });
    const data = await response.json();
    const raw = data.response?.trim();
    console.log("Raw response:\n", raw);
    if (!raw) {
      return res.render('index', { error: "Empty response from Ollama. Make sure the model exists." });
    }
    let planJson;
    try {
      planJson = JSON.parse(raw);
    } catch (err) {
      return res.render('index', { error: "Invalid JSON. Raw response: " + raw });
    }
    res.render('planner', { plan: planJson });
  } catch (err) {
    console.error(err);
    res.render('index', { error: 'Error connecting to Ollama API. Make sure the server is running and model is pulled.' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
