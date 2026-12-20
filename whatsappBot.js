import crypto from 'node:crypto';
import { formatOutOfScopeMessage } from './categoryClassifier.js';
import {
  MAX_DETAILS_LENGTH,
  MAX_MEDIA_FILES,
  parseAndValidateComplaintPayload,
} from './serverSecurity.js';

/**
 * OndaClara WhatsApp intake bot (Meta WhatsApp Cloud API webhook).
 *
 * Privacy model:
 *  - The sender's phone number is used only to reply and to key a short-lived,
 *    in-memory session / rate limit (HMAC with a per-process random salt).
 *  - It is NEVER written to Firestore or logs. Saved reports carry no identity.
 *  - Voice notes are not transcribed and are not stored.
 */

export const WHATSAPP_CATEGORIES = Object.freeze([
  'Water Outage',
  'Low Water Pressure',
  'Water Quality',
  'Other Water Issue',
]);

const SESSION_TTL_MS = 30 * 60 * 1000;
const SEEN_MESSAGE_TTL_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const GRAPH_VERSION = 'v21.0';
const RESTART_WORDS = new Set([
  'menu',
  'reset',
  'restart',
  'start',
  'hi',
  'hello',
  'oi',
  'olá',
  'ola',
  'hola',
  'inicio',
  'início',
]);

const STRINGS = {
  en: {
    welcome:
      'OndaClara 💧 Water issues only. We are independent and NOT affiliated with SABESP or any government. A clean-water report does not mean water is safe to drink.\n\nWhat kind of water problem do you want to report?',
    categoryButton: 'Choose problem',
    categorySection: 'Water issues',
    categories: [
      'Water Outage',
      'Low Water Pressure',
      'Water Quality',
      'Other Water Issue',
    ],
    collect:
      'Got it. Now describe the problem (optional) and/or send a photo or video (up to 4, 10 MB total). Tap *Send report* when ready.\n\nYour phone number is never saved or shown.',
    gotText: 'Details added ✅ Add more, or tap Send report.',
    gotMedia: 'Attachment added ✅ Add more, or tap Send report.',
    send: 'Send report',
    cancel: 'Cancel',
    tooLong: `That is too long. Please keep details under ${MAX_DETAILS_LENGTH} characters.`,
    mediaFail:
      'That file could not be added. Please send a JPG/PNG/WebP/GIF photo or MP4/WebM/MOV video (10 MB total).',
    tooManyMedia: `You can attach up to ${MAX_MEDIA_FILES} photos or videos.`,
    unsupported:
      'Voice notes and other file types are not supported. Please type your details or send a photo or video.',
    done: 'Thank you! Your anonymous report is published and stays active for 30 days, then it automatically expires.\n\nSua voz, Sua comunidade.',
    cancelled: 'Cancelled. Send any message to start again.',
    rateLimited:
      'You have reached the limit of 5 reports per hour. Please try again later.',
    error: 'Something went wrong saving your report. Please try again.',
    expired: 'This chat timed out. Send any message to start again.',
  },
  pt: {
    welcome:
      'OndaClara 💧 Somente problemas de água. Somos independentes e NÃO temos vínculo com a SABESP ou qualquer governo. Um relato de água limpa não significa que a água seja segura para beber.\n\nQual problema de água você quer relatar?',
    categoryButton: 'Escolher problema',
    categorySection: 'Problemas de água',
    categories: [
      'Falta de água',
      'Baixa pressão da água',
      'Qualidade da água',
      'Outro problema de água',
    ],
    collect:
      'Certo. Agora descreva o problema (opcional) e/ou envie uma foto ou vídeo (até 4, 10 MB no total). Toque em *Enviar relato* quando terminar.\n\nSeu número de telefone nunca é salvo nem exibido.',
    gotText: 'Detalhes adicionados ✅ Adicione mais ou toque em Enviar relato.',
    gotMedia: 'Anexo adicionado ✅ Adicione mais ou toque em Enviar relato.',
    send: 'Enviar relato',
    cancel: 'Cancelar',
    tooLong: `Texto muito longo. Use no máximo ${MAX_DETAILS_LENGTH} caracteres.`,
    mediaFail:
      'Não foi possível adicionar o arquivo. Envie foto JPG/PNG/WebP/GIF ou vídeo MP4/WebM/MOV (10 MB no total).',
    tooManyMedia: `Você pode anexar até ${MAX_MEDIA_FILES} fotos ou vídeos.`,
    unsupported:
      'Mensagens de voz e outros tipos de arquivo não são aceitos. Digite os detalhes ou envie uma foto ou vídeo.',
    done: 'Obrigado! Seu relato anônimo foi publicado e fica ativo por 30 dias, depois expira automaticamente.\n\nSua voz, Sua comunidade.',
    cancelled: 'Cancelado. Envie qualquer mensagem para começar de novo.',
    rateLimited:
      'Você atingiu o limite de 5 relatos por hora. Tente novamente mais tarde.',
    error: 'Algo deu errado ao salvar seu relato. Tente novamente.',
    expired: 'A conversa expirou. Envie qualquer mensagem para recomeçar.',
  },
  es: {
    welcome:
      'OndaClara 💧 Solo problemas de agua. Somos independientes y NO estamos afiliados a SABESP ni a ningún gobierno. Un reporte de agua limpia no significa que el agua sea segura para beber.\n\n¿Qué problema de agua quieres reportar?',
    categoryButton: 'Elegir problema',
    categorySection: 'Problemas de agua',
    categories: [
      'Corte de agua',
      'Baja presión de agua',
      'Calidad del agua',
      'Otro problema de agua',
    ],
    collect:
      'Listo. Ahora describe el problema (opcional) y/o envía una foto o video (hasta 4, 10 MB en total). Toca *Enviar reporte* cuando termines.\n\nTu número de teléfono nunca se guarda ni se muestra.',
    gotText: 'Detalles añadidos ✅ Añade más o toca Enviar reporte.',
    gotMedia: 'Archivo añadido ✅ Añade más o toca Enviar reporte.',
    send: 'Enviar reporte',
    cancel: 'Cancelar',
    tooLong: `Texto demasiado largo. Usa máximo ${MAX_DETAILS_LENGTH} caracteres.`,
    mediaFail:
      'No se pudo añadir el archivo. Envía foto JPG/PNG/WebP/GIF o video MP4/WebM/MOV (10 MB en total).',
    tooManyMedia: `Puedes adjuntar hasta ${MAX_MEDIA_FILES} fotos o videos.`,
    unsupported:
      'No se aceptan notas de voz ni otros tipos de archivo. Escribe los detalles o envía una foto o video.',
    done: '¡Gracias! Tu reporte anónimo fue publicado y permanece activo 30 días; luego expira automáticamente.\n\nSua voz, Sua comunidade.',
    cancelled: 'Cancelado. Envía cualquier mensaje para empezar de nuevo.',
    rateLimited:
      'Alcanzaste el límite de 5 reportes por hora. Inténtalo más tarde.',
    error: 'Algo salió mal al guardar tu reporte. Inténtalo de nuevo.',
    expired: 'La conversación expiró. Envía cualquier mensaje para empezar.',
  },
};

export function readWhatsAppConfigFromEnv(env = process.env) {
  return {
    verifyToken: env.WHATSAPP_VERIFY_TOKEN || '',
    appSecret: env.WHATSAPP_APP_SECRET || '',
    accessToken: env.WHATSAPP_ACCESS_TOKEN || '',
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID || '',
  };
}

export function isWhatsAppConfigured(config) {
  return Boolean(
    config &&
      config.verifyToken &&
      config.appSecret &&
      config.accessToken &&
      config.phoneNumberId
  );
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/** Verifies Meta's `X-Hub-Signature-256: sha256=<hmac>` header over the raw body. */
export function verifyWhatsAppSignature(rawBody, header, appSecret) {
  if (!rawBody || !header || !appSecret) return false;
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  return safeEqual(expected, header);
}

function chunkTitle(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function createWhatsAppBot({
  config,
  fetchImpl = globalThis.fetch,
  nowFn = () => new Date(),
  prepareMediaFile,
  persistComplaint,
  onSaved = () => undefined,
}) {
  const enabled = isWhatsAppConfigured(config);
  const salt = crypto.randomBytes(16);
  const sessions = new Map();
  const seenMessages = new Map();
  const rateStore = new Map();

  function keyFor(phone) {
    return crypto.createHmac('sha256', salt).update(String(phone)).digest('hex');
  }

  function sweep(nowMs) {
    for (const [k, s] of sessions) {
      if (nowMs - s.updatedAt > SESSION_TTL_MS) sessions.delete(k);
    }
    for (const [k, t] of seenMessages) {
      if (nowMs - t > SEEN_MESSAGE_TTL_MS) seenMessages.delete(k);
    }
  }

  function consumeRate(key, nowMs) {
    const recent = (rateStore.get(key) || []).filter(
      (t) => t > nowMs - RATE_LIMIT_WINDOW_MS
    );
    if (recent.length >= RATE_LIMIT_MAX) {
      rateStore.set(key, recent);
      return null;
    }
    recent.push(nowMs);
    rateStore.set(key, recent);
    return nowMs;
  }

  function releaseRate(key, token) {
    const recent = rateStore.get(key);
    if (!recent || token == null) return;
    const idx = recent.lastIndexOf(token);
    if (idx !== -1) recent.splice(idx, 1);
  }

  async function graph(pathname, init = {}) {
    const res = await fetchImpl(
      `https://graph.facebook.com/${GRAPH_VERSION}/${pathname}`,
      {
        ...init,
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          ...(init.headers || {}),
        },
      }
    );
    return res;
  }

  /**
   * Meta's webhook often delivers Brazilian mobile numbers without the 9th digit
   * (`55` + 2-digit DDD + 8 digits), while test allowlists may store the 13-digit
   * form (`55` + DDD + `9` + 8 digits) or vice versa. Returns the alternate form
   * when applicable so we can retry once on Meta error 131030.
   */
  function alternateBrazilMobileNumber(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (/^55\d{2}[6-9]\d{7}$/.test(digits)) {
      return `${digits.slice(0, 4)}9${digits.slice(4)}`;
    }
    if (/^55\d{2}9[6-9]\d{7}$/.test(digits)) {
      return `${digits.slice(0, 4)}${digits.slice(5)}`;
    }
    return null;
  }

  async function sendPayload(to, payload, { session, allowBrRetry = true } = {}) {
    try {
      const res = await graph(`${config.phoneNumberId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          ...payload,
        }),
      });
      if (!res.ok) {
        let detail = '';
        let errCode = null;
        try {
          const errBody = await res.json();
          const e = errBody?.error || {};
          errCode = e.code ?? null;
          // Log Meta's error code/message only (digits stripped so no phone numbers leak).
          detail = ` code=${e.code ?? '?'} sub=${e.error_subcode ?? '-'} msg=${String(
            e.message || ''
          )
            .replace(/\d{6,}/g, '<num>')
            .slice(0, 160)}`;
        } catch {
          // ignore body parse failures
        }
        if (errCode === 131030 && allowBrRetry) {
          const altTo = alternateBrazilMobileNumber(to);
          if (altTo && altTo !== to) {
            const retriedOk = await sendPayload(altTo, payload, {
              session,
              allowBrRetry: false,
            });
            if (retriedOk && session) {
              session.to = altTo;
            }
            return retriedOk;
          }
        }
        if (errCode === 190) {
          detail +=
            ' — WHATSAPP_ACCESS_TOKEN expired or invalid; refresh token and update Cloud Run env var';
        }
        console.warn(`WhatsApp send failed with HTTP ${res.status}${detail}`);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('WhatsApp send error:', err?.message || 'network error');
      return false;
    }
  }

  const sendText = (to, body, session) =>
    sendPayload(to, { type: 'text', text: { body, preview_url: false } }, { session });

  const sendButtons = (to, body, buttons, session) =>
    sendPayload(
      to,
      {
        type: 'interactive',
        interactive: {
          type: 'button',
          body: { text: body },
          action: {
            buttons: buttons.map((b) => ({
              type: 'reply',
              reply: { id: b.id, title: chunkTitle(b.title, 20) },
            })),
          },
        },
      },
      { session }
    );

  const sendLanguagePrompt = (to, session) =>
    sendButtons(
      to,
      'OndaClara 💧 Sua voz, Sua comunidade.\n\nChoose your language / Escolha o idioma / Elige el idioma',
      [
        { id: 'lang:en', title: 'English' },
        { id: 'lang:pt', title: 'Português' },
        { id: 'lang:es', title: 'Español' },
      ],
      session
    );

  const sendCategoryList = (to, lang, session) => {
    const s = STRINGS[lang];
    return sendPayload(
      to,
      {
        type: 'interactive',
        interactive: {
          type: 'list',
          body: { text: s.welcome },
          action: {
            button: chunkTitle(s.categoryButton, 20),
            sections: [
              {
                title: chunkTitle(s.categorySection, 24),
                rows: s.categories.map((title, i) => ({
                  id: `cat:${i}`,
                  title: chunkTitle(title, 24),
                })),
              },
            ],
          },
        },
      },
      { session }
    );
  };

  const sendCollectButtons = (to, lang, body, session) =>
    sendButtons(
      to,
      body,
      [
        { id: 'act:send', title: STRINGS[lang].send },
        { id: 'act:cancel', title: STRINGS[lang].cancel },
      ],
      session
    );

  async function downloadMedia(mediaId) {
    const metaRes = await graph(encodeURIComponent(mediaId));
    if (!metaRes.ok) throw new Error('media lookup failed');
    const meta = await metaRes.json();
    if (typeof meta.url !== 'string') throw new Error('no media url');
    // Only follow media URLs on Meta-owned hosts (we send our access token to them).
    const urlOk =
      /^https:\/\/([a-z0-9-]+\.)*(fbcdn\.net|fbsbx\.com|facebook\.com|whatsapp\.net)\//i.test(
        meta.url
      );
    if (!urlOk) throw new Error('unexpected media host');
    if (typeof meta.file_size === 'number' && meta.file_size > 10 * 1024 * 1024) {
      throw new Error('media too large');
    }
    return meta;
  }

  async function fetchMediaBuffer(mediaId) {
    const meta = await downloadMedia(mediaId);
    const res = await fetchImpl(meta.url, {
      headers: { Authorization: `Bearer ${config.accessToken}` },
    });
    if (!res.ok) throw new Error('media download failed');
    const buffer = Buffer.from(await res.arrayBuffer());
    return { buffer, mimeType: String(meta.mime_type || '').split(';')[0] };
  }

  function startSession(key, to, nowMs) {
    const session = {
      to,
      step: 'language',
      language: 'en',
      category: null,
      details: '',
      media: [],
      mediaBytes: 0,
      updatedAt: nowMs,
    };
    sessions.set(key, session);
    return session;
  }

  async function submit(key, session, nowDate) {
    const s = STRINGS[session.language];
    const token = consumeRate(key, nowDate.getTime());
    if (token === null) {
      sessions.delete(key);
      return sendText(session.to, s.rateLimited);
    }

    const validated = parseAndValidateComplaintPayload({
      categories: JSON.stringify([session.category]),
      details: session.details,
      isAnonymous: 'true',
      language: session.language,
    });
    if (!validated.ok) {
      releaseRate(key, token);
      sessions.delete(key);
      const msg = validated.discarded
        ? formatOutOfScopeMessage(session.language)
        : validated.error;
      return sendText(session.to, msg);
    }

    try {
      await persistComplaint({
        nowDate,
        categories: validated.data.categories,
        details: validated.data.details,
        isAnonymous: true,
        authorName: 'Anonymous',
        preparedMedia: session.media,
      });
      onSaved();
      sessions.delete(key);
      return sendText(session.to, s.done);
    } catch (err) {
      console.error('WhatsApp report save failed:', err?.message || err);
      releaseRate(key, token);
      return sendText(session.to, s.error);
    }
  }

  async function handleMessage(message) {
    const nowDate = nowFn();
    const nowMs = nowDate.getTime();
    sweep(nowMs);

    if (!message || typeof message.from !== 'string' || !message.from) return;
    if (typeof message.id === 'string') {
      if (seenMessages.has(message.id)) return; // Meta retry
      seenMessages.set(message.id, nowMs);
    }

    const to = message.from;
    const key = keyFor(to);
    let session = sessions.get(key);
    const expiredBefore = Boolean(session) && nowMs - session.updatedAt > SESSION_TTL_MS;
    if (expiredBefore) {
      sessions.delete(key);
      session = undefined;
    }

    const text =
      message.type === 'text' && typeof message.text?.body === 'string'
        ? message.text.body.trim()
        : '';
    const replyId =
      message.type === 'interactive'
        ? message.interactive?.button_reply?.id ||
          message.interactive?.list_reply?.id ||
          ''
        : '';

    if (
      !session ||
      (text && RESTART_WORDS.has(text.toLowerCase().replace(/[!.¡¿?]/g, '')))
    ) {
      const fresh = startSession(key, to, nowMs);
      return sendLanguagePrompt(fresh.to, fresh);
    }

    session.updatedAt = nowMs;
    const replyTo = session.to;
    const lang = session.language;
    const s = STRINGS[lang];

    if (session.step === 'language') {
      const m = /^lang:(en|pt|es)$/.exec(replyId);
      if (!m) return sendLanguagePrompt(replyTo, session);
      session.language = m[1];
      session.step = 'category';
      return sendCategoryList(replyTo, session.language, session);
    }

    if (session.step === 'category') {
      const m = /^cat:([0-3])$/.exec(replyId);
      if (!m) return sendCategoryList(replyTo, lang, session);
      session.category = WHATSAPP_CATEGORIES[Number(m[1])];
      session.step = 'collect';
      return sendCollectButtons(replyTo, lang, s.collect, session);
    }

    // step === 'collect'
    if (replyId === 'act:cancel') {
      sessions.delete(key);
      return sendText(replyTo, s.cancelled);
    }
    if (replyId === 'act:send') {
      return submit(key, session, nowDate);
    }

    if (message.type === 'text') {
      const joined = session.details ? `${session.details}\n${text}` : text;
      if (joined.length > MAX_DETAILS_LENGTH) {
        return sendText(replyTo, s.tooLong, session);
      }
      session.details = joined;
      return sendCollectButtons(replyTo, lang, s.gotText, session);
    }

    if (message.type === 'image' || message.type === 'video') {
      if (session.media.length >= MAX_MEDIA_FILES) {
        return sendCollectButtons(replyTo, lang, s.tooManyMedia, session);
      }
      const mediaId = message[message.type]?.id;
      try {
        if (typeof mediaId !== 'string' || !mediaId) throw new Error('no id');
        const { buffer, mimeType } = await fetchMediaBuffer(mediaId);
        const prepared = prepareMediaFile(
          {
            mimetype: mimeType,
            buffer,
            originalname: `whatsapp-${message.type}`,
          },
          session.mediaBytes
        );
        if (!prepared.ok) throw new Error(prepared.error);
        session.mediaBytes = prepared.totalBytes;
        session.media.push(prepared.item);
        return sendCollectButtons(replyTo, lang, s.gotMedia, session);
      } catch (err) {
        console.warn('WhatsApp media rejected:', err?.message || err);
        return sendCollectButtons(replyTo, lang, s.mediaFail, session);
      }
    }

    return sendCollectButtons(replyTo, lang, s.unsupported, session);
  }

  async function processPayload(body) {
    if (!enabled || !body || body.object !== 'whatsapp_business_account') return;
    // Non-identifying diagnostics only: counts and message types, never numbers or text.
    const diag = { messages: 0, statuses: 0, types: [] };
    for (const entry of Array.isArray(body.entry) ? body.entry : []) {
      for (const change of Array.isArray(entry.changes) ? entry.changes : []) {
        const v = change?.value;
        if (Array.isArray(v?.messages)) {
          diag.messages += v.messages.length;
          for (const m of v.messages) diag.types.push(String(m?.type || '?'));
        }
        if (Array.isArray(v?.statuses)) diag.statuses += v.statuses.length;
      }
    }
    console.log(
      `WhatsApp webhook received: messages=${diag.messages} statuses=${diag.statuses} types=${diag.types.join(',') || '-'}`
    );
    for (const entry of Array.isArray(body.entry) ? body.entry : []) {
      for (const change of Array.isArray(entry.changes) ? entry.changes : []) {
        const messages = change?.value?.messages;
        if (!Array.isArray(messages)) continue; // status updates etc.
        for (const message of messages) {
          try {
            await handleMessage(message);
          } catch (err) {
            console.error('WhatsApp message handling error:', err?.message || err);
          }
        }
      }
    }
  }

  function verifyHandler(req, res) {
    if (!enabled) return res.sendStatus(404);
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (
      mode === 'subscribe' &&
      typeof token === 'string' &&
      safeEqual(token, config.verifyToken) &&
      typeof challenge === 'string'
    ) {
      return res.status(200).type('text/plain').send(challenge);
    }
    return res.sendStatus(403);
  }

  async function webhookHandler(req, res) {
    if (!enabled) return res.sendStatus(404);
    const signature = req.header('X-Hub-Signature-256') || '';
    if (!verifyWhatsAppSignature(req.rawBody, signature, config.appSecret)) {
      return res.sendStatus(401);
    }
    // Process BEFORE acknowledging: on Cloud Run, CPU is throttled once the response is
    // sent, so background work after res.end() can stall. Duplicate deliveries from
    // Meta retries are ignored via message-ID dedupe.
    try {
      await processPayload(req.body);
    } catch (err) {
      console.error('WhatsApp webhook processing error:', err?.message || err);
    }
    return res.sendStatus(200);
  }

  return {
    enabled,
    verifyHandler,
    webhookHandler,
    processPayload,
    _sessionCount: () => sessions.size,
  };
}
