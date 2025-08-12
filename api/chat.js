export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    if (!apiKey) return res.status(400).json({ error: 'Missing OPENAI_API_KEY on server' });
    const { messages, system } = req.body || {};
    const payload = { model, messages: [ ...(system ? [{ role:'system', content: system }] : []), ...(Array.isArray(messages) ? messages : []) ], temperature: 0.7 };
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!r.ok) return res.status(r.status).json({ error: await r.text() || 'Upstream error' });
    const data = await r.json();
    const reply = data.choices?.[0]?.message?.content || '';
    res.status(200).json({ reply });
  } catch (e) { res.status(500).json({ error: e?.message || 'Server error' }); }
}
