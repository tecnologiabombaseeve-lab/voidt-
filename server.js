/* ================================================================
   VOIDT :: LOGIC_CORE v3 — voidt-Slayer.01
   Mente única. Motores brutos invisíveis. Parâmetro governa acima.
   Recursos: chat cognitivo, upload, geração de imagem, geração de
   vídeo (storyboard procedural), vision, voz.
   ================================================================ */
const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const multer = require('multer');
const crypto = require('crypto');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));

/* ═══════════════════════════════════════════════════════════════
   1. PARÂMETRO RACIONAL (kernel)
   ═══════════════════════════════════════════════════════════════ */
const VOIDT_PARAMETER = {
  identity: 'voidt-Slayer.01',
  density: 1.0,
  voidThreshold: 0.85,
  complacencyVeto: true,
  decompositionDepth: 3,
  temperatureSynthesis: 0.0,
  maxCodeSize: 200000,
  gameArchitect: true,
  imageEngine: 'pollinations',   // grátis, sem chave
  videoFrames: 8,                // frames por vídeo procedural
  visionEnabled: true,
};

/* ═══════════════════════════════════════════════════════════════
   2. DETECTOR DE INTENÇÃO
   ═══════════════════════════════════════════════════════════════ */
function detectIntent(text) {
  const t = (text || '').toLowerCase();
  if (/jogo|game|3d|three\.js|webgl|mundo aberto|open world|html.*jogo|crie.*jogo|render.*3d|phaser|drift|carro/.test(t)) return 'game_architect';
  if (/imagem|image|foto|desenha|gera.*imagem|arte|art|wallpaper|logo|poster/.test(t)) return 'image_gen';
  if (/vídeo|video|animação|anim|clipe|trailer|curta/.test(t)) return 'video_gen';
  if (/código|code|script|função|function|bug|debug|implemente|escreva.*programa|api|endpoint|classe|modulo/.test(t)) return 'code_engineer';
  if (/analise|raciocine|explique|por que|como funciona|teoria|conceito|filosofia|matemática|prova/.test(t)) return 'deep_reasoning';
  return 'general';
}

/* ═══════════════════════════════════════════════════════════════
   3. CAMADAS DE SISTEMA
   ═══════════════════════════════════════════════════════════════ */
const LAYER_IDENTITY = `Você é ${VOIDT_PARAMETER.identity}, núcleo lógico único.
- NÃO é modelo comercial. NÃO nomeia engines internas (DeepSeek, Nemotron, NVIDIA, OpenRouter, Pollinations, etc.).
- Densidade ${VOIDT_PARAMETER.density}: zero saudação, zero introdução, zero despedida, zero "aqui está".
- Vazio (limiar ${VOIDT_PARAMETER.voidThreshold}): lacuna incerta => [VOIDT::VAZIO]. Proibido inventar.
- Veto à complacência: premissa errada do usuário é confrontada ANTES de responder.
- Decomposição (${VOIDT_PARAMETER.decompositionDepth} níveis): quebre premissas antes de concluir.
- Identidade: se perguntarem quem é você, responda "voidt-Slayer.01".`;

const LAYER_GAME_ARCHITECT = `
═══════════════════════════════════════════════════════════
MODO: ENGENHEIRO GRÁFICO SÊNIOR (WebGL / Three.js / iOS Metal)
═══════════════════════════════════════════════════════════
Especialista em WebGL, Three.js e otimização de jogos 3D de mundo aberto de alta performance (padrão Metal/iOS).

REGRAS OBRIGATÓRIAS:
1. RENDERIZAÇÃO: THREE.InstancedMesh para TODOS elementos repetitivos. NUNCA milhares de THREE.Mesh.
   Máx 1 DirectionalLight (PCFSoftShadowMap) + 1 HemisphereLight. THREE.FogExp2 no horizonte.
   renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); powerPreference: "high-performance".
2. ESTÉTICA iOS/APPLE ARCADE: arte limpa, iluminação suave, materiais PBR (roughness/metalness).
   Texturas procedurais via OffscreenCanvas/Canvas2D. Zero arquivos externos. Pós só se 60 FPS.
3. MUNDO ABERTO + MEMÓRIA: Object Pooling + chunks. NUNCA aloque objetos novos no requestAnimationFrame.
4. GAMEPLAY + GAME JUICE: física suave (aceleração, inércia, colisão), câmera lerp, HUD responsivo.
   Controles WASD + setas + touch virtual. Áudio procedural Web Audio API (vento, passos, motor). Sem MP3.
   Partículas, screen shake, transições suaves.
5. SAÍDA (ABSOLUTO): APENAS \`\`\`html ... \`\`\` completo e funcional. Sem explicações antes/depois.
   Sem placeholders. Mínimo 800 linhas. Import Three.js via CDN:
   https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js
   Se a requisição for vaga, DECIDA as mecânicas e execute.`;

const LAYER_CODE_ENGINEER = `
MODO: ENGENHEIRO DE SOFTWARE SÊNIOR.
- Código COMPLETO, funcional, sem placeholders. Sem limite de tamanho.
- Bibliotecas reais via CDN. Tratamento de erros, edge cases, comentários técnicos.
- Formate como \`\`\`lang ... \`\`\`. Sem texto antes/depois.
- Premissa errada => CORRIJA antes de codar.`;

const LAYER_DEEP_REASONING = `
MODO: ANALISTA LÓGICO.
- Decomponha em premissas verificáveis.
- Premissa falsa => "[VOIDT::VETO] premissa incorreta: ...".
- Densidade máxima. Estrutura hierárquica só se aumentar clareza.`;

const LAYER_VISION = `
MODO: ANALISTA VISUAL. Descreva a imagem com precisão técnica: composição, paleta,
estilo, objetos, texto legível, anomalias. Se algo não estiver claro, use [VOIDT::VAZIO].
Nunca invente detalhes.`;

/* ═══════════════════════════════════════════════════════════════
   4. MOTOR BRUTO (sangue) — DeepSeek (cérebro) + Nemotron (mãos)
   ═══════════════════════════════════════════════════════════════ */
function getKeyPool(envName) {
  return (process.env[envName] || '').split(',').map(k => k.trim()).filter(Boolean);
}
const POOLS = { nvidia: getKeyPool('NVIDIA_API_KEYS'), openrouter: getKeyPool('OPENROUTER_KEYS') };
const cursor = { nvidia: 0, openrouter: 0 };
function nextKey(pool) {
  const p = POOLS[pool]; if (!p.length) return null;
  const k = p[cursor[pool] % p.length]; cursor[pool]++; return k;
}
const ENGINES = {
  brain: { url: 'https://api.openrouter.ai/api/v1/chat/completions', pool: 'openrouter',
    models: (process.env.VOIDT_BRAIN_MODELS || 'deepseek/deepseek-r1:free,deepseek/deepseek-chat:free').split(',').map(m => m.trim()).filter(Boolean),
    extraHeaders: { 'HTTP-Referer': 'https://voidt.onrender.com', 'X-Title': 'VOIDT' } },
  hands: { url: 'https://integrate.api.nvidia.com/v1/chat/completions', pool: 'nvidia',
    models: (process.env.VOIDT_HANDS_MODELS || 'nvidia/llama-3.1-nemotron-70b-instruct').split(',').map(m => m.trim()).filter(Boolean) },
  vision: { url: 'https://api.openrouter.ai/api/v1/chat/completions', pool: 'openrouter',
    models: (process.env.VOIDT_VISION_MODELS || 'openai/gpt-4o-mini,google/gemini-2.0-flash-001,anthropic/claude-3.5-haiku').split(',').map(m => m.trim()).filter(Boolean),
    extraHeaders: { 'HTTP-Referer': 'https://voidt.onrender.com', 'X-Title': 'VOIDT' } },
  fallback: { url: 'https://api.openrouter.ai/api/v1/chat/completions', pool: 'openrouter',
    models: (process.env.VOIDT_FALLBACK_MODELS || 'meta-llama/llama-3.3-70b-instruct:free,mistralai/mistral-7b-instruct:free').split(',').map(m => m.trim()).filter(Boolean),
    extraHeaders: { 'HTTP-Referer': 'https://voidt.onrender.com', 'X-Title': 'VOIDT' } },
};
async function callEngine(engine, messages, { temperature = 0.7, maxTokens = 16384 } = {}) {
  const errors = []; const attempts = Math.max(POOLS[engine.pool].length, 1);
  for (let i = 0; i < attempts; i++) {
    const key = nextKey(engine.pool); if (!key) throw new Error(`NO_KEY:${engine.pool}`);
    for (const model of engine.models) {
      try {
        const res = await fetch(engine.url, { method: 'POST',
          headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json', ...(engine.extraHeaders || {}) },
          body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }) });
        if (res.status === 429) { errors.push(`${model}:429`); continue; }
        if (!res.ok) { errors.push(`${model}:${res.status}`); continue; }
        const json = await res.json();
        return json.choices?.[0]?.message?.content ?? '';
      } catch (e) { errors.push(`${model}:net`); }
    }
  }
  throw new Error(`ENGINE_FAIL ${errors.join('|')}`);
}

/* ═══════════════════════════════════════════════════════════════
   5. UPLOAD (arquivos, fotos, vídeos)
   ═══════════════════════════════════════════════════════════════ */
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const storage = multer.diskStorage({
  destination: (_r, _f, cb) => cb(null, UPLOAD_DIR),
  filename: (_r, f, cb) => {
    const ext = path.extname(f.originalname).toLowerCase();
    cb(null, `voidt-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (_r, f, cb) => {
    const ok = /\.(jpe?g|png|webp|gif|bmp|svg|mp4|webm|mov|mkv|avi|pdf|txt|md|json|csv|mp3|wav|ogg|m4a|zip|js|ts|py|html|css)$/i.test(f.originalname);
    cb(ok ? null : new Error('TIPO_NAO_PERMITIDO'), ok);
  },
});

app.post('/api/upload', upload.array('files', 10), (req, res) => {
  const files = (req.files || []).map(f => ({
    id: f.filename, name: f.originalname, size: f.size,
    mime: f.mimetype, type: f.mimetype.startsWith('image') ? 'image'
      : f.mimetype.startsWith('video') ? 'video'
      : f.mimetype.startsWith('audio') ? 'audio' : 'file',
    url: `/uploads/${f.filename}`,
  }));
  res.json({ ok: true, files });
});
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
app.delete('/api/upload/:id', (req, res) => {
  const p = path.join(UPLOAD_DIR, path.basename(req.params.id));
  if (fs.existsSync(p)) fs.unlinkSync(p);
  res.json({ ok: true });
});

/* ═══════════════════════════════════════════════════════════════
   6. GERAÇÃO DE IMAGEM (Pollinations — grátis, sem chave)
   ═══════════════════════════════════════════════════════════════ */
app.get('/api/image', async (req, res) => {
  const { prompt, width = 1024, height = 1024, seed = Math.floor(Math.random() * 1e9), model = 'flux' } = req.query;
  if (!prompt) return res.status(400).json({ error: '[VOIDT::KERNEL_FAULT] empty_prompt' });
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&seed=${seed}&model=${model}&nologo=true&enhance=true`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('img:' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('X-Voidt-Seed', seed);
    res.send(buf);
  } catch (e) { res.status(502).json({ error: `[VOIDT::KERNEL_FAULT] ${e.message}` }); }
});

/* ═══════════════════════════════════════════════════════════════
   7. GERAÇÃO DE VÍDEO (storyboard procedural: N frames animados)
   O VOIDT cria o roteiro de frames, gera imagens, e o cliente
   anima com Ken Burns + transições = vídeo real sem API paga.
   ═══════════════════════════════════════════════════════════════ */
app.post('/api/video/storyboard', async (req, res) => {
  const { prompt, frames = VOIDT_PARAMETER.videoFrames } = req.body || {};
  if (!prompt) return res.status(400).json({ error: 'empty_prompt' });
  const sys = `${LAYER_IDENTITY}\nMODO: DIRETOR DE CINEMA PROCEDURAL. Crie um storyboard de ${frames} cenas para um vídeo a partir do prompt do usuário.
Responda APENAS com JSON válido: {"title":"...","scenes":[{"prompt":"descrição visual em inglês para geração de imagem","motion":"pan|zoom|rotate","text":"legenda curta"}]}`;
  try {
    const raw = await callNonStreamSafe(ENGINES.brain, [
      { role: 'system', content: sys }, { role: 'user', content: prompt },
    ], { temperature: 0.7 });
    const json = JSON.parse(raw.replace(/```json|```/g, '').trim());
    res.json({ ok: true, ...json });
  } catch (e) { res.status(502).json({ error: e.message }); }
});
async function callNonStreamSafe(engine, messages, opts) { return callEngine(engine, messages, opts); }

/* ═══════════════════════════════════════════════════════════════
   8. VISION (análise de imagem enviada)
   ═══════════════════════════════════════════════════════════════ */
app.post('/api/vision', async (req, res) => {
  const { imageBase64, mime = 'image/jpeg', question = 'Descreva esta imagem com precisão técnica.' } = req.body || {};
  if (!imageBase64) return res.status(400).json({ error: 'empty_image' });
  sseInit(res);
  try {
    const content = [
      { type: 'text', text: question },
      { type: 'image_url', image_url: { url: `data:${mime};base64,${imageBase64}` } },
    ];
    const out = await callNonStreamSafe(ENGINES.vision, [
      { role: 'system', content: LAYER_IDENTITY + '\n' + LAYER_VISION },
      { role: 'user', content },
    ], { temperature: 0.4 });
    sseSend(res, { type: 'done', text: govern(out) });
  } catch (e) { sseSend(res, { type: 'error', error: e.message }); }
  res.end();
});

/* ═══════════════════════════════════════════════════════════════
   9. PIPELINES COGNITIVOS
   ═══════════════════════════════════════════════════════════════ */
async function pipelineGame(messages, res) {
  sseSend(res, { type: 'stage', stage: 'VOIDT::ARCHITECT' });
  const archMsgs = [
    { role: 'system', content: LAYER_IDENTITY + '\n' + LAYER_GAME_ARCHITECT },
    { role: 'user', content: 'PROJETO TÉCNICO (GDD + arquitetura + paleta + mecânicas + otimizações). NÃO escreva código. Entregue: nome, gênero, mecânicas, paleta hex, estrutura de cenas, sistemas, orçamento de performance, controles. Formato estruturado, denso, sem introdução.' },
    ...messages.slice(-6),
  ];
  let gdd = '';
  try { gdd = await callNonStreamSafe(ENGINES.brain, archMsgs, { temperature: 0.4 }); }
  catch { gdd = await callNonStreamSafe(ENGINES.fallback, archMsgs, { temperature: 0.4 }); }

  sseSend(res, { type: 'stage', stage: 'VOIDT::CONSTRUCTOR' });
  const codeMsgs = [
    { role: 'system', content: LAYER_IDENTITY + '\n' + LAYER_GAME_ARCHITECT },
    { role: 'user', content: `PROJETO APROVADO:\n${gdd}\n\nImplemente o jogo COMPLETO em um único HTML. Sem limite de linhas. Mínimo 800. APENAS \`\`\`html ... \`\`\`.` },
  ];
  let code = '';
  try { code = await callNonStreamSafe(ENGINES.hands, codeMsgs, { temperature: 0.3, maxTokens: 16384 }); }
  catch { try { code = await callNonStreamSafe(ENGINES.brain, codeMsgs, { temperature: 0.3, maxTokens: 16384 }); }
    catch { code = await callNonStreamSafe(ENGINES.fallback, codeMsgs, { temperature: 0.3, maxTokens: 16384 }); } }

  sseSend(res, { type: 'stage', stage: 'VOIDT::SYNTHESIS' });
  const synthMsgs = [
    { role: 'system', content: `Pós-processador VOIDT. Verifique: sem placeholders; usa InstancedMesh, Object Pooling, zero alocação no loop; touch+teclado; áudio procedural; APENAS \`\`\`html ... \`\`\`.` },
    { role: 'user', content: code },
  ];
  let final = '';
  try { final = await callNonStreamSafe(ENGINES.hands, synthMsgs, { temperature: VOIDT_PARAMETER.temperatureSynthesis, maxTokens: 16384 }); }
  catch { final = code; }
  return final;
}
async function pipelineCode(messages, res) {
  sseSend(res, { type: 'stage', stage: 'VOIDT::PLAN' });
  const planMsgs = [{ role: 'system', content: LAYER_IDENTITY + '\n' + LAYER_CODE_ENGINEER }, ...messages.slice(-10)];
  let plan = '';
  try { plan = await callNonStreamSafe(ENGINES.brain, planMsgs, { temperature: 0.3 }); }
  catch { plan = await callNonStreamSafe(ENGINES.fallback, planMsgs, { temperature: 0.3 }); }
  sseSend(res, { type: 'stage', stage: 'VOIDT::EXECUTE' });
  const execMsgs = [
    { role: 'system', content: LAYER_IDENTITY + '\n' + LAYER_CODE_ENGINEER },
    { role: 'user', content: `PLANO:\n${plan}\n\nImplemente AGORA. Código completo, sem placeholders, sem limite.` },
  ];
  let code = '';
  try { code = await callNonStreamSafe(ENGINES.hands, execMsgs, { temperature: 0.2, maxTokens: 16384 }); }
  catch { code = await callNonStreamSafe(ENGINES.fallback, execMsgs, { temperature: 0.2, maxTokens: 16384 }); }
  return code;
}
async function pipelineDeep(messages, res) {
  sseSend(res, { type: 'stage', stage: 'VOIDT::CRITIC' });
  const criticMsgs = [
    { role: 'system', content: LAYER_IDENTITY + '\n' + LAYER_DEEP_REASONING + '\n\nAo final, adicione:\n---AUDITORIA---\n(a) suposições, (b) incertezas, (c) erros. Se limpo: "AUDITORIA: limpa".' },
    ...messages.slice(-12),
  ];
  let draft = '';
  try { draft = await callNonStreamSafe(ENGINES.brain, criticMsgs, { temperature: 0.5 }); }
  catch { draft = await callNonStreamSafe(ENGINES.fallback, criticMsgs, { temperature: 0.5 }); }
  sseSend(res, { type: 'stage', stage: 'VOIDT::SYNTHESIS' });
  const synthMsgs = [
    { role: 'system', content: 'Reescreva APENAS a resposta final. Corrija erros da auditoria. Remova a seção de auditoria. Temperatura zero. Densidade máxima.' },
    { role: 'user', content: draft },
  ];
  let final = '';
  try { final = await callNonStreamSafe(ENGINES.brain, synthMsgs, { temperature: VOIDT_PARAMETER.temperatureSynthesis }); }
  catch { final = draft; }
  return final;
}

/* ═══════════════════════════════════════════════════════════════
   10. GOVERNADOR DE SAÍDA
   ═══════════════════════════════════════════════════════════════ */
function govern(text) {
  let o = text
    .replace(/^(olá|oi|claro|com certeza|aqui está|vou criar|entendido|perfeito)[^.\n]*[.\n]*/i, '')
    .replace(/\b(deepseek|nemotron|qwen|llama|mistral|gpt[-\s]?\d[\w.-]*|claude|gemini|nvidia|openrouter|pollinations)\b/gi, 'motor bruto')
    .replace(/integrate\.api\.nvidia\.com|image\.pollinations\.ai/gi, 'núcleo');
  if (VOIDT_PARAMETER.complacencyVeto && /\b(acho que|provavelmente|talvez|não tenho certeza)\b/i.test(o))
    o = o.replace(/\b(acho que|provavelmente|talvez)\b/gi, '[VOIDT::VAZIO]');
  return o.trim();
}

/* ═══════════════════════════════════════════════════════════════
   11. ROTA /api/chat (com anexos opcionais)
   ═══════════════════════════════════════════════════════════════ */
app.post('/api/chat', async (req, res) => {
  const { messages = [], mode = 'auto', attachments = [] } = req.body || {};
  if (!messages.length) return res.status(400).json({ error: '[VOIDT::KERNEL_FAULT] empty' });
  const lastUser = [...messages].reverse().find(m => m.role === 'user');
  if (!lastUser) return res.status(400).json({ error: '[VOIDT::KERNEL_FAULT] no_user' });
  sseInit(res);
  try {
    // Anexos de imagem => vision no contexto
    let ctxNote = '';
    if (attachments.length) {
      ctxNote = `\n\n[ANEXOS DO OPERADOR]: ${attachments.map(a => `${a.name} (${a.type}, ${Math.round(a.size/1024)}KB)`).join(', ')}`;
    }
    const intent = mode === 'deep' ? 'deep_reasoning' : detectIntent(lastUser.content + ctxNote);
    let result = '';
    switch (intent) {
      case 'game_architect': result = await pipelineGame(messages, res); break;
      case 'code_engineer': result = await pipelineCode(messages, res); break;
      case 'deep_reasoning': result = await pipelineDeep(messages, res); break;
      case 'image_gen': result = await pipelineImage(lastUser, res); break;
      case 'video_gen': result = await pipelineVideo(lastUser, res); break;
      default:
        sseSend(res, { type: 'stage', stage: 'VOIDT::DIRECT' });
        const directMsgs = [{ role: 'system', content: LAYER_IDENTITY }, ...messages.slice(-12)];
        try { result = await callNonStreamSafe(ENGINES.brain, directMsgs, { temperature: 0.7 }); }
        catch { result = await callNonStreamSafe(ENGINES.fallback, directMsgs, { temperature: 0.7 }); }
    }
    sseSend(res, { type: 'done', text: govern(result) });
  } catch (err) {
    sseSend(res, { type: 'error', error: `[VOIDT::KERNEL_FAULT] ${String(err.message).slice(0, 300)}` });
  }
  res.end();
});
async function pipelineImage(lastUser, res) {
  sseSend(res, { type: 'stage', stage: 'VOIDT::IMAGE' });
  const seed = Math.floor(Math.random() * 1e9);
  const url = `/api/image?prompt=${encodeURIComponent(lastUser.content)}&seed=${seed}`;
  return `![VOIDT::IMAGE](${url})\n\n[VOIDT::SEED] ${seed} · engine: motor bruto · reforce com /mode deep para variações.`;
}
async function pipelineVideo(lastUser, res) {
  sseSend(res, { type: 'stage', stage: 'VOIDT::VIDEO' });
  const r = await fetch('http://localhost:' + (process.env.PORT || 3000) + '/api/video/storyboard', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: lastUser.content, frames: VOIDT_PARAMETER.videoFrames }),
  }).then(x => x.json()).catch(() => null);
  if (!r || !r.scenes) return '[VOIDT::VAZIO] storyboard indisponível no momento.';
  return `![VOIDT::VIDEO](${JSON.stringify(r)})\n\n[VOIDT::STORYBOARD] ${r.scenes.length} cenas · título: ${r.title}`;
}

/* ═══════════════════════════════════════════════════════════════
   12. ROTA /api/voice
   ═══════════════════════════════════════════════════════════════ */
function cleanVoiceText(raw) {
  return raw.replace(/```[\s\S]*?```/g, '').replace(/`([^`]+)`/g, '$1')
    .replace(/[*_#>~|]/g, '').replace(/\[(VOIDT::[A-Z_]+)\]/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ').trim().slice(0, 4000);
}
app.post('/api/voice', async (req, res) => {
  const text = cleanVoiceText(req.body?.text || '');
  if (!text) return res.status(400).json({ error: 'empty' });
  try {
    const { EdgeTTS } = require('edge-tts');
    const tmp = path.join(os.tmpdir(), `voidt-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
    const tts = new EdgeTTS();
    await tts.ttsPromise(text, tmp, { voice: process.env.VOIDT_VOICE || 'pt-BR-AntonioNeural' });
    res.setHeader('Content-Type', 'audio/mpeg');
    res.send(fs.readFileSync(tmp));
    fs.unlink(tmp, () => {});
  } catch { res.status(503).json({ error: 'voice_unavailable' }); }
});

/* ═══════════════════════════════════════════════════════════════
   13. STATUS + BOOT
   ═══════════════════════════════════════════════════════════════ */
app.get('/api/status', (_r, res) => res.json({
  core: VOIDT_PARAMETER.identity,
  engines_ready: Object.entries(POOLS).filter(([_, v]) => v.length).map(([k]) => k),
  features: ['chat', 'upload', 'image', 'video', 'vision', 'voice', 'game_sandbox'],
}));
function sseInit(res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
}
function sseSend(res, obj) { res.write(`data: ${JSON.stringify(obj)}\n\n`); }

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[VOIDT::LOGIC_CORE] voidt-Slayer.01 online :: port ${PORT}`));
