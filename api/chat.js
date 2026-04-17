export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }

  const { type, ...rest } = req.body;

  // ── STT request ──
  if (type === "stt") {
    const { audioBase64, language } = rest;
    const audioBuffer = Buffer.from(audioBase64, "base64");

    const sttRes = await fetch(
      `https://westus2.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${language}&format=detailed`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": process.env.VITE_AZURE_KEY,
          "Content-Type": "audio/webm;codecs=opus",
        },
        body: audioBuffer,
      }
    );
    const data = await sttRes.json();
    res.status(200).json(data);
    return;
  }

  // ── Claude request ──
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch(e) {}
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();
  res.status(response.status).json(data);
}