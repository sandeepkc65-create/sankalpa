/*
 * Sankalpa AI handler for your existing Apps Script web app.
 * 1. In Apps Script: Project Settings > Script properties > Add property
 *      Name:  ANTHROPIC_API_KEY
 *      Value: <your API key>            (never paste the key into the app)
 * 2. Add the handleAi() function below to the same project.
 * 3. In your existing doPost(e), add the first two lines shown in doPost.
 * 4. Deploy > Manage deployments > Edit > New version > Deploy.
 */

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

const AI_SYSTEM = 'You are a humble, caring guide for a practitioner of Krishna consciousness, ' +
  'drawing on the Bhagavad-gītā and the teachings of Śrīla Prabhupāda. ' +
  'Answer simply and practically. Base doctrinal answers on scripture and the Gaudiya teachings; ' +
  'if you are unsure, say so and suggest asking a senior devotee or temple teacher. ' +
  'Encourage steady japa, sādhanā and service. Do not give medical, legal or financial advice. ' +
  'Keep answers under 250 words and avoid flattery.';

/* Add this to the top of your existing doPost(e): */
function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body.type === 'ai' || body.type === 'summary') return handleAi(body);
  // ... your existing feedback code continues here ...
}

function handleAi(body) {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!key) return jsonOut({ ok: false, error: 'The AI key is not set on the server yet.' });

  let user;
  if (body.type === 'summary') {
    user = 'Write a short, professional monthly practice summary (5 to 7 sentences) from this data. ' +
      'Mention strengths first, then one or two gentle suggestions. Data: ' +
      JSON.stringify({ month: body.month, stats: body.stats, advice: body.advice });
  } else {
    user = 'Progress data for the last 30 days: ' + JSON.stringify(body.progress) +
      '\nAdvice already given in the app: ' + JSON.stringify(body.advice) +
      '\n\nQuestion from the practitioner: ' + String(body.question || '').slice(0, 1000);
  }

  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: AI_MODEL,
      max_tokens: 700,
      system: AI_SYSTEM,
      messages: [{ role: 'user', content: user }]
    }),
    muteHttpExceptions: true
  });

  if (res.getResponseCode() !== 200) return jsonOut({ ok: false, error: 'The AI request failed. Try again later.' });
  const j = JSON.parse(res.getContentText());
  const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
  return jsonOut({ ok: true, answer: text });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
