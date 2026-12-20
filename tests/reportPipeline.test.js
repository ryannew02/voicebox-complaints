import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_CATEGORY_LIST,
  classifyWaterTranscript,
  filterInScopeComplaints,
  formatOutOfScopeMessage,
  isComplaintWithinRetention,
  REPORT_RETENTION_DAYS,
  REPORT_RETENTION_MS,
  resolveTimestampMs,
} from '../categoryClassifier.js';
import {
  buildInstagramCaption,
  extractExecutiveHighlight,
  getDisplaySiteHost,
  getInstagramCardCopy,
  INSTAGRAM_STORY_FILENAME,
} from '../instagramShareHelpers.js';
import { generateCommunityReport } from '../reportSynthesizer.js';
import {
  buildReportOpenGraphData,
  buildShareReportUrl,
  buildSocialShareSummary,
  injectOpenGraphMeta,
  parseShareReportParams,
} from '../shareMetadata.js';
import { createApp, purgeExpiredComplaints } from '../server.js';
import {
  sortComplaintsByTraction,
  trendingScore,
} from '../tractionRanking.js';
import * as serverSecurity from '../serverSecurity.js';
import { parseAndValidateComplaintPayload } from '../serverSecurity.js';
import { decodeVoiceComplaint } from '../voiceDecoder.js';
import { createWhatsAppBot } from '../whatsappBot.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Minimal in-memory Firestore mock supporting the exact Admin SDK methods used
 * by server.js (collection, doc, batch, orderBy, where, limit, get, delete),
 * normalizing Firestore Timestamp and Date values for accurate range queries.
 */
function createInMemoryFirestore() {
  const collections = new Map();
  let autoId = 1;

  function toComparable(val) {
    const ms = resolveTimestampMs(val);
    return ms !== null ? ms : val;
  }

  function getCollectionMap(name) {
    if (!collections.has(name)) {
      collections.set(name, new Map());
    }
    return collections.get(name);
  }

  function makeDocRef(collectionName, id) {
    return {
      id,
      _collectionName: collectionName,
      collection(subName) {
        return makeCollectionRef(`${collectionName}/${id}/${subName}`);
      },
      async get() {
        const col = getCollectionMap(collectionName);
        if (!col.has(id)) {
          return { exists: false, id, data: () => undefined };
        }
        const value = col.get(id);
        return { exists: true, id, data: () => value };
      },
      async delete() {
        getCollectionMap(collectionName).delete(id);
      },
      async set(data) {
        getCollectionMap(collectionName).set(id, { ...data });
      },
      async update(data) {
        const col = getCollectionMap(collectionName);
        col.set(id, { ...(col.get(id) || {}), ...data });
      },
    };
  }

  function makeQueryRef(
    collectionName,
    filters = [],
    orderSpec = null,
    maxItems = null
  ) {
    return {
      orderBy(field, direction = 'asc') {
        return makeQueryRef(
          collectionName,
          filters,
          { field, direction },
          maxItems
        );
      },
      where(field, op, value) {
        return makeQueryRef(
          collectionName,
          [...filters, { field, op, value }],
          orderSpec,
          maxItems
        );
      },
      limit(n) {
        return makeQueryRef(collectionName, filters, orderSpec, n);
      },
      async get() {
        const col = getCollectionMap(collectionName);
        let docs = Array.from(col.entries()).map(([id, data]) => ({
          id,
          ref: makeDocRef(collectionName, id),
          data: () => data,
        }));

        for (const f of filters) {
          const rhs = toComparable(f.value);
          docs = docs.filter((d) => {
            const lhs = toComparable(d.data()?.[f.field]);
            if (lhs === undefined || lhs === null) return false;
            if (f.op === '==') return lhs === rhs;
            if (f.op === '>=') return lhs >= rhs;
            if (f.op === '>') return lhs > rhs;
            if (f.op === '<=') return lhs <= rhs;
            if (f.op === '<') return lhs < rhs;
            return true;
          });
        }

        if (orderSpec) {
          const dir = orderSpec.direction === 'desc' ? -1 : 1;
          docs.sort((a, b) => {
            const av = toComparable(a.data()?.[orderSpec.field]) ?? 0;
            const bv = toComparable(b.data()?.[orderSpec.field]) ?? 0;
            return av < bv ? -1 * dir : av > bv ? 1 * dir : 0;
          });
        }

        if (typeof maxItems === 'number') {
          docs = docs.slice(0, maxItems);
        }
        return { docs };
      },
    };
  }

  function makeCollectionRef(name) {
    return {
      doc(id) {
        const docId = id || `doc_${autoId++}`;
        return makeDocRef(name, docId);
      },
      orderBy(field, direction = 'asc') {
        return makeQueryRef(name, [], { field, direction });
      },
      where(field, op, value) {
        return makeQueryRef(name, [{ field, op, value }]);
      },
      async get() {
        return makeQueryRef(name).get();
      },
    };
  }

  return {
    collections,
    collection(name) {
      return makeCollectionRef(name);
    },
    batch() {
      const ops = [];
      return {
        set(ref, data) {
          ops.push({ type: 'set', ref, data });
        },
        delete(ref) {
          ops.push({ type: 'delete', ref });
        },
        async commit() {
          for (const op of ops) {
            const col = getCollectionMap(op.ref._collectionName);
            if (op.type === 'set') {
              col.set(op.ref.id, {
                ...op.data,
                createdAt:
                  op.data.createdAt !== undefined
                    ? op.data.createdAt
                    : new Date(),
              });
            } else if (op.type === 'delete') {
              col.delete(op.ref.id);
            }
          }
        },
      };
    },
    // Serialized transaction mock: reads see committed state, writes apply on success.
    async runTransaction(fn) {
      const ops = [];
      const tx = {
        get: (ref) => ref.get(),
        set: (ref, data) => ops.push(() => ref.set(data)),
        update: (ref, data) => ops.push(() => ref.update(data)),
        delete: (ref) => ops.push(() => ref.delete()),
      };
      const result = await fn(tx);
      for (const op of ops) await op();
      return result;
    },
    reset() {
      collections.clear();
    },
    getSavedComplaints() {
      return Array.from(getCollectionMap('complaints').entries()).map(
        ([id, data]) => ({ id, ...data })
      );
    },
    seedDoc(collectionPath, id, data) {
      getCollectionMap(collectionPath).set(id, data);
    },
    seedComplaint(id, data) {
      getCollectionMap('complaints').set(id, data);
    },
  };
}

describe('1. Strict 4-category & 30-day retention definition consistency', () => {
  it('defines the exact 4 supported complaint categories and 30-day retention lifecycle', () => {
    assert.deepEqual(ALLOWED_CATEGORY_LIST, [
      'Water Outage',
      'Low Water Pressure',
      'Water Quality',
      'Other Water Issue',
    ]);
    assert.equal(ALLOWED_CATEGORIES.size, 4);
    assert.equal(REPORT_RETENTION_DAYS, 30);
    assert.equal(REPORT_RETENTION_MS, 30 * DAY_MS);

    const typesSource = fs.readFileSync(
      new URL('../src/types.ts', import.meta.url),
      'utf8'
    );
    for (const cat of ALLOWED_CATEGORY_LIST) {
      assert.ok(
        typesSource.includes(`'${cat}'`),
        `src/types.ts must define '${cat}'`
      );
    }
    assert.ok(
      !typesSource.includes('deleteCode'),
      'src/types.ts must not contain deleteCode'
    );
    assert.equal(
      'validateDeleteCodeInput' in serverSecurity,
      false,
      'validateDeleteCodeInput must be removed from serverSecurity.js'
    );
    assert.equal(
      'resolveDevOverrideCodeHash' in serverSecurity,
      false,
      'resolveDevOverrideCodeHash must be removed from serverSecurity.js'
    );
  });
});

describe('2. Detailed unit tests: 4-category allowlist-first scope & 30-day retention', () => {
  it('accepts valid water reports across all 4 categories (EN, PT, ES, multi-select, pictogram-only, duration-only)', () => {
    const validCases = [
      {
        categories: ['Water Outage'],
        details: 'No running water on Rua das Flores since 6am.',
      },
      {
        categories: ['Water Outage'],
        details: 'Water has been shut off for 2 days in our building.',
      },
      {
        categories: ['Water Outage'],
        details: 'Dry taps in the kitchen and bathroom.',
      },
      {
        categories: ['Water Outage'],
        details: 'Child missed school because we had no water at home to bathe.',
      },
      {
        categories: ['Water Outage'],
        details: 'Sem água desde ontem na Vila Mariana.',
      },
      {
        categories: ['Water Outage'],
        details: 'No hay agua en el barrio desde la mañana.',
      },
      {
        categories: ['Water Outage'],
        details: 'Since yesterday',
      },
      {
        categories: ['Water Outage'],
        details: '3 days',
      },
      {
        categories: ['Water Outage'],
        details: 'Desde ontem',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'Water is barely trickling from the kitchen tap.',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'Very low pressure all evening in the shower.',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'Pressão da água muito fraca na torneira.',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'Caixa d’água não enche há dois dias.',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'La presión del agua está muy baja hoy.',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'Sale poca agua del grifo.',
      },
      {
        categories: ['Water Quality'],
        details: 'Water came out brown and smells strongly of chlorine.',
      },
      {
        categories: ['Water Quality'],
        details: 'The tap water is rusty with visible sediment.',
      },
      {
        categories: ['Water Quality'],
        details: 'Água marrom com cheiro forte e barro.',
      },
      {
        categories: ['Water Quality'],
        details: 'A água está turva na torneira da pia.',
      },
      {
        categories: ['Water Quality'],
        details: 'El agua sale sucia y con mal sabor.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'Air keeps sputtering out of our water pipes every morning.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'Intermittent water supply on our street every afternoon.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'Rodízio de água irregular no bairro sem aviso da SABESP.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'El tanque de agua de la comunidad tiene problemas de suministro.',
      },
      { categories: ['Water Outage'], details: '' },
      { categories: ['Low Water Pressure'], details: '' },
      { categories: ['Water Quality'], details: '' },
      { categories: ['Other Water Issue'], details: '' },
      {
        categories: ['Water Outage', 'Water Quality'],
        details: 'Water came back muddy brown after a 24-hour outage.',
      },
    ];

    for (const payload of validCases) {
      const res = parseAndValidateComplaintPayload(payload);
      assert.equal(
        res.ok,
        true,
        `Expected valid water report to be accepted: ${JSON.stringify(payload)} -> got ${JSON.stringify(res)}`
      );
    }
  });

  it('discards arbitrary unrelated text under ANY of the 4 categories (including "child missed school")', () => {
    const unrelatedCases = [
      { categories: ['Water Outage'], details: 'child missed school' },
      { categories: ['Water Outage'], details: 'child missed school today' },
      { categories: ['Low Water Pressure'], details: 'child missed school' },
      { categories: ['Water Quality'], details: 'child missed school' },
      { categories: ['Other Water Issue'], details: 'child missed school' },
      { categories: ['Water Outage'], details: 'my car broke down on the highway' },
      { categories: ['Water Outage'], details: 'late for work today' },
      { categories: ['Water Outage'], details: 'hello world' },
      { categories: ['Water Outage'], details: 'test 123' },
      { categories: ['Water Outage'], details: 'asdfghjkl' },
      { categories: ['Low Water Pressure'], details: 'my dog ate my homework' },
      { categories: ['Low Water Pressure'], details: 'lost my keys at the store' },
      { categories: ['Water Quality'], details: 'pizza delivery was cold' },
      { categories: ['Water Quality'], details: 'the restaurant food tastes bad' },
      { categories: ['Water Quality'], details: 'my bicycle has rust on the chain' },
      { categories: ['Water Quality'], details: 'air quality is bad today' },
      { categories: ['Other Water Issue'], details: 'best chocolate cake recipe' },
      { categories: ['Other Water Issue'], details: 'the park bench is broken' },
      { categories: ['Other Water Issue'], details: 'meu filho perdeu a escola hoje' },
      { categories: ['Water Outage'], details: 'mi hijo faltó a la escuela' },
      { categories: ['Low Water Pressure'], details: 'my tire pressure is low' },
      { categories: ['Low Water Pressure'], details: 'my blood pressure dropped today' },
      { categories: ['Low Water Pressure'], details: 'low air pressure storm coming' },
      { categories: ['Low Water Pressure'], details: 'minha pressão arterial caiu' },
      { categories: ['Water Outage'], details: 'power outage on our street' },
      { categories: ['Water Outage'], details: 'electricity outage and dark streetlights' },
      { categories: ['Water Outage'], details: 'internet outage since noon' },
      { categories: ['Other Water Issue'], details: 'Huge pothole on the sidewalk near the bus stop.' },
      { categories: ['Water Outage'], details: 'Our electricity and Wi-Fi have been down since noon.' },
      { categories: ['Other Water Issue'], details: 'Garbage truck missed trash pickup on our block again.' },
      { categories: ['Other Water Issue'], details: 'My neighbor is playing loud music at midnight.' },
      { categories: ['Other Water Issue'], details: 'My water bill was overcharged this month, invoice error.' },
      { categories: ['Other Water Issue'], details: 'Conta de água veio muito cara este mês.' },
      { categories: ['Other Water Issue'], details: 'Sewage overflowing from the manhole on the street.' },
      { categories: ['Other Water Issue'], details: 'Customer service put me on hold for an hour.' },
      { categories: ['Other Water Issue'], details: 'Since yesterday' },
    ];

    for (const payload of unrelatedCases) {
      const res = parseAndValidateComplaintPayload(payload);
      assert.equal(
        res.ok,
        false,
        `Expected out-of-scope report to be DISCARDED: ${JSON.stringify(payload)}`
      );
      assert.equal(res.status, 422);
      assert.equal(res.discarded, true);
      assert.equal(res.code, 'OUT_OF_SCOPE_REPORT');
      assert.match(res.error, /OndaClara is only for water-related issues/i);
    }
  });

  it('discards invalid, removed, or empty category arrays', () => {
    const invalidCategoryCases = [
      { categories: ['Sidewalk Repair'], details: 'Cracked pavement' },
      { categories: ['Electricity'], details: 'Power is out' },
      { categories: ['Water Billing & Metering'], details: 'High bill' },
      { categories: ['Sewage & Wastewater'], details: 'Manhole overflowing' },
      { categories: ['Water Leaks & Burst Pipes'], details: 'Pipe leak' },
      { categories: ['Water Customer Service'], details: 'Wait time' },
      { categories: ['Water Outage', 'Sidewalk Repair'], details: 'No water' },
      { categories: [], details: 'No water' },
      { categories: null, details: 'No water' },
    ];

    for (const payload of invalidCategoryCases) {
      const res = parseAndValidateComplaintPayload(payload);
      assert.equal(res.ok, false);
      assert.equal(res.status, 422);
      assert.equal(res.discarded, true);
      assert.equal(res.code, 'OUT_OF_SCOPE_REPORT');
      assert.deepEqual(res.allowedCategories, ALLOWED_CATEGORY_LIST);
      assert.match(res.error, /OndaClara is only for water-related issues/i);
    }
  });

  it('enforces the 30-day retention window on complaint timestamps and report synthesis', async () => {
    const refNowMs = Date.parse('2026-12-20T00:00:00.000Z');

    assert.equal(
      isComplaintWithinRetention(
        { createdAt: new Date(refNowMs - 1000) },
        refNowMs
      ),
      true
    );
    assert.equal(
      isComplaintWithinRetention(
        { createdAt: new Date(refNowMs - (30 * DAY_MS - 1000)) },
        refNowMs
      ),
      true
    );
    assert.equal(
      isComplaintWithinRetention(
        { createdAt: new Date(refNowMs - (30 * DAY_MS + 1000)) },
        refNowMs
      ),
      false,
      'Report older than 30 days must expire'
    );
    assert.equal(
      isComplaintWithinRetention(
        {
          createdAt: new Date(refNowMs - 5 * DAY_MS),
          expiresAt: new Date(refNowMs - 1),
        },
        refNowMs
      ),
      false,
      'Report past explicit expiresAt must expire'
    );
    assert.equal(
      isComplaintWithinRetention({ createdAt: null }, refNowMs),
      false,
      'Report missing createdAt must not remain active forever'
    );

    const mixedRecords = [
      {
        id: 'active-1',
        categories: ['Water Outage'],
        details: 'No water since morning.',
        createdAt: new Date(refNowMs - 2 * DAY_MS),
        media: [],
      },
      {
        id: 'active-2',
        categories: ['Low Water Pressure'],
        details: 'Very weak flow on 2nd floor.',
        createdAt: new Date(refNowMs - 15 * DAY_MS),
        media: [],
      },
      {
        id: 'active-3',
        categories: ['Water Quality'],
        details: 'Muddy yellow water.',
        createdAt: new Date(refNowMs - (30 * DAY_MS - 5000)),
        media: [],
      },
      {
        id: 'active-4',
        categories: ['Other Water Issue'],
        details: 'Air sputtering in tap water line.',
        createdAt: new Date(refNowMs - 1 * DAY_MS),
        media: [],
      },
      {
        id: 'expired-31d',
        categories: ['Water Outage'],
        details: 'No water last month.',
        createdAt: new Date(refNowMs - 31 * DAY_MS),
        media: [],
      },
      {
        id: 'expired-60d',
        categories: ['Water Quality'],
        details: 'Brown water two months ago.',
        createdAt: new Date(refNowMs - 60 * DAY_MS),
        media: [],
      },
      {
        id: 'out-of-scope',
        categories: ['Water Outage'],
        details: 'child missed school',
        createdAt: new Date(refNowMs - 1 * DAY_MS),
        media: [],
      },
    ];

    const filtered = filterInScopeComplaints(mixedRecords, { nowMs: refNowMs });
    assert.deepEqual(
      filtered.map((c) => c.id),
      ['active-1', 'active-2', 'active-3', 'active-4']
    );

    const reportRes = await generateCommunityReport({
      complaints: mixedRecords,
      language: 'en',
      timeframe: 'all',
      nowMs: refNowMs,
    });
    assert.equal(reportRes.ok, true);
    assert.equal(reportRes.data.stats.totalComplaints, 4);
  });

  it('classifies valid voice transcripts across all 4 categories and discards unrelated speech', async () => {
    const validVoiceCases = [
      {
        transcript: 'We have had no running water on our street since yesterday.',
        language: 'en',
        expected: 'Water Outage',
      },
      {
        transcript: 'La presión del agua está muy baja en nuestro barrio hoy.',
        language: 'es',
        expected: 'Low Water Pressure',
      },
      {
        transcript: 'A água da torneira está marrom e com cheiro forte.',
        language: 'pt',
        expected: 'Water Quality',
      },
      {
        transcript: 'There is air sputtering in our kitchen faucet and water supply schedule keeps changing.',
        language: 'en',
        expected: 'Other Water Issue',
      },
    ];

    for (const item of validVoiceCases) {
      const res = await decodeVoiceComplaint({
        transcript: item.transcript,
        language: item.language,
      });
      assert.equal(res.ok, true, `Expected valid voice report: ${item.transcript}`);
      assert.ok(
        res.data.categories.includes(item.expected),
        `Expected ${item.expected}, got ${JSON.stringify(res.data.categories)}`
      );
    }

    const outOfScopeVoiceCases = [
      { transcript: 'My child missed school this morning.', language: 'en' },
      { transcript: 'My tire pressure is low and my car needs gas.', language: 'en' },
      { transcript: 'The air quality is terrible today.', language: 'en' },
      {
        transcript: 'There is a giant pothole on the sidewalk and the streetlight is out.',
        language: 'en',
      },
      {
        transcript: 'Faltou energia elétrica na minha rua e o caminhão de lixo não passou.',
        language: 'pt',
      },
      {
        transcript: 'El autobús llegó tarde y hay mucho ruido de vecinos con música alta.',
        language: 'es',
      },
      {
        transcript: 'My water bill invoice is too high and customer service put me on hold.',
        language: 'en',
      },
      { transcript: 'Testing one two three hello world.', language: 'en' },
    ];

    for (const item of outOfScopeVoiceCases) {
      const cls = classifyWaterTranscript(item.transcript);
      assert.equal(cls.inScope, false, `Expected classifier to reject: ${item.transcript}`);

      const res = await decodeVoiceComplaint({
        transcript: item.transcript,
        language: item.language,
      });
      assert.equal(res.ok, false);
      assert.equal(res.status, 422);
      assert.equal(res.discarded, true);
      assert.equal(res.code, 'OUT_OF_SCOPE_REPORT');
      assert.equal(res.error, formatOutOfScopeMessage(item.language));
    }
  });
});

describe('3. HTTP & DB integration tests: 30-day retention, physical purge, and delete-code removal', () => {
  let db;
  let server;
  let baseUrl;
  let currentClockMs = Date.parse('2026-12-20T12:00:00.000Z');

  before(async () => {
    db = createInMemoryFirestore();
    const fakeAuth = {
      async verifyIdToken(token) {
        if (token === 'valid-google-token') {
          return {
            uid: 'google-user-123',
            firebase: { sign_in_provider: 'google.com' },
          };
        }
        throw new Error('invalid token');
      },
    };
    const fakeAppCheck = {
      async verifyToken() {
        return { appId: 'test-app' };
      },
    };

    const app = createApp({
      adminDb: db,
      adminAuth: fakeAuth,
      adminAppCheck: fakeAppCheck,
      appCheckEnforced: false,
      createRateLimitMax: 50,
      nowFn: () => new Date(currentClockMs),
      purgeIntervalMs: 0, // disable background interval in test; tested explicitly
      purgeThrottleMs: 60 * 60 * 1000,
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('persists valid reports across all 4 categories with 30-day expiresAt TTL and NO deleteCode or complaintOwners', async () => {
    db.reset();
    currentClockMs = Date.parse('2026-12-20T12:00:00.000Z');
    const expectedExpiresIso = new Date(
      currentClockMs + REPORT_RETENTION_MS
    ).toISOString();

    // Valid minimal 1x1 GIF header bytes for media chunk TTL verification
    const tinyGif = Buffer.from(
      '47494638396101000100800000ffffff00000021f90401000000002c00000000010001000002024401003b',
      'hex'
    );

    const validSubmissions = [
      {
        categories: ['Water Outage'],
        details: 'No running water since 5am on Rua Azul.',
        withGif: true,
      },
      {
        categories: ['Low Water Pressure'],
        details: 'Water pressure dropped so low the shower barely trickles.',
      },
      {
        categories: ['Water Quality'],
        details: 'Cloudy brown water with strong chlorine smell.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'Intermittent water supply and air in the kitchen tap.',
      },
      {
        categories: ['Water Outage'],
        details: '',
      },
    ];

    for (const sub of validSubmissions) {
      const form = new FormData();
      form.append('categories', JSON.stringify(sub.categories));
      form.append('details', sub.details);
      form.append('isAnonymous', 'true');
      form.append('language', 'en');
      if (sub.withGif) {
        form.append(
          'media',
          new Blob([tinyGif], { type: 'image/gif' }),
          'proof.gif'
        );
      }

      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        body: form,
      });
      const body = await res.json();

      assert.equal(
        res.status,
        201,
        `Expected 201 for ${JSON.stringify(sub)}, got ${res.status}: ${JSON.stringify(body)}`
      );
      assert.ok(body.id);
      assert.equal(body.deleteCode, undefined, 'deleteCode must not be returned');
      assert.equal(body.retentionDays, 30);
      assert.equal(body.expiresAt, expectedExpiresIso);
    }

    const saved = db.getSavedComplaints();
    assert.equal(saved.length, 5);
    assert.equal(
      db.collections.get('complaintOwners')?.size || 0,
      0,
      'complaintOwners collection must never be populated'
    );

    for (const doc of saved) {
      assert.equal(resolveTimestampMs(doc.createdAt), currentClockMs);
      assert.equal(
        resolveTimestampMs(doc.expiresAt),
        currentClockMs + REPORT_RETENTION_MS
      );
    }

    // Verify mediaChunk subcollection doc also received 30-day expiresAt TTL
    const firstId = saved[0].id;
    const chunkMap = db.collections.get(`complaints/${firstId}/mediaChunks`);
    assert.ok(chunkMap && chunkMap.size === 1);
    const chunkDoc = Array.from(chunkMap.values())[0];
    assert.equal(
      resolveTimestampMs(chunkDoc.expiresAt),
      currentClockMs + REPORT_RETENTION_MS
    );
  });

  it('removes DELETE /api/complaints/:id so delete-code requests cannot delete stored reports', async () => {
    db.reset();
    currentClockMs = Date.parse('2026-12-20T12:00:00.000Z');
    db.seedComplaint('keep-me', {
      categories: ['Water Outage'],
      details: 'No water all morning.',
      media: [],
      createdAt: new Date(currentClockMs),
      expiresAt: new Date(currentClockMs + REPORT_RETENTION_MS),
    });

    const delRes = await fetch(`${baseUrl}/api/complaints/keep-me`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deleteCode: 'OC-1234-5678-ABCD' }),
    });
    // Route no longer exists (falls through to static/SPA handler, never deletes)
    assert.notEqual(delRes.headers.get('content-type') || '', 'application/json; charset=utf-8');
    assert.equal(db.getSavedComplaints().length, 1);
  });

  it('excludes reports older than 30 days from POST /api/reports/summary queries and summaries', async () => {
    db.reset();
    currentClockMs = Date.parse('2026-12-20T12:00:00.000Z');

    db.seedComplaint('active-5d', {
      categories: ['Water Outage'],
      details: 'No water on Rua 1.',
      media: [],
      createdAt: new Date(currentClockMs - 5 * DAY_MS),
      expiresAt: new Date(currentClockMs + 25 * DAY_MS),
    });
    db.seedComplaint('active-29d', {
      categories: ['Water Quality'],
      details: 'Brown water from faucet.',
      media: [],
      createdAt: new Date(currentClockMs - 29 * DAY_MS),
      expiresAt: new Date(currentClockMs + 1 * DAY_MS),
    });
    db.seedComplaint('expired-31d', {
      categories: ['Low Water Pressure'],
      details: 'Low water pressure last month.',
      media: [],
      createdAt: new Date(currentClockMs - 31 * DAY_MS),
      expiresAt: new Date(currentClockMs - 1 * DAY_MS),
    });
    db.seedComplaint('expired-45d', {
      categories: ['Water Outage'],
      details: 'Dry taps 45 days ago.',
      media: [],
      createdAt: new Date(currentClockMs - 45 * DAY_MS),
      expiresAt: new Date(currentClockMs - 15 * DAY_MS),
    });

    const res = await fetch(`${baseUrl}/api/reports/summary`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-google-token',
      },
      body: JSON.stringify({ language: 'en', timeframe: 'all' }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.stats.totalComplaints, 2);
    assert.deepEqual(
      body.stats.categoryBreakdown.map((c) => c.category).sort(),
      ['Water Outage', 'Water Quality']
    );
  });

  it('physically removes complaints older than 30 days and their mediaChunks via purgeExpiredComplaints', async () => {
    db.reset();
    const now = new Date('2026-12-20T12:00:00.000Z');

    // Active report (12 days old) + media chunk
    db.seedComplaint('active-doc', {
      categories: ['Water Outage'],
      details: 'No running water.',
      media: [],
      createdAt: new Date(now.getTime() - 12 * DAY_MS),
      expiresAt: new Date(now.getTime() + 18 * DAY_MS),
    });
    db.seedDoc('complaints/active-doc/mediaChunks', 'm1_0', {
      complaintId: 'active-doc',
      mediaId: 'm1',
      chunkIndex: 0,
      data: 'AAAA',
      createdAt: new Date(now.getTime() - 12 * DAY_MS),
    });

    // Expired report (30 days + 5 minutes old) + media chunks + legacy complaintOwners doc
    db.seedComplaint('expired-doc', {
      categories: ['Water Quality'],
      details: 'Muddy water.',
      media: [],
      createdAt: new Date(now.getTime() - (30 * DAY_MS + 5 * 60 * 1000)),
      expiresAt: new Date(now.getTime() - 5 * 60 * 1000),
    });
    db.seedDoc('complaints/expired-doc/mediaChunks', 'm2_0', {
      complaintId: 'expired-doc',
      mediaId: 'm2',
      chunkIndex: 0,
      data: 'BBBB',
      createdAt: new Date(now.getTime() - (30 * DAY_MS + 5 * 60 * 1000)),
    });
    db.seedDoc('complaintOwners', 'expired-doc', {
      ownerId: null,
      createdAt: new Date(now.getTime() - (30 * DAY_MS + 5 * 60 * 1000)),
    });

    const purgeResult = await purgeExpiredComplaints(db, { now });
    assert.equal(purgeResult.purgedCount, 1);

    const remaining = db.getSavedComplaints();
    assert.deepEqual(
      remaining.map((c) => c.id),
      ['active-doc']
    );
    assert.equal(
      db.collections.get('complaints/expired-doc/mediaChunks')?.size || 0,
      0,
      'Expired mediaChunks must be deleted'
    );
    assert.equal(
      db.collections.get('complaintOwners')?.size || 0,
      0,
      'Legacy complaintOwners doc must be cleaned up'
    );
    assert.equal(
      db.collections.get('complaints/active-doc/mediaChunks')?.size || 0,
      1,
      'Active mediaChunks must remain untouched'
    );
  });

  it('discards out-of-scope reports on POST /api/complaints and NEVER persists them to the database', async () => {
    db.reset();

    const rejectedSubmissions = [
      {
        categories: ['Water Outage'],
        details: 'child missed school',
        language: 'en',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'my tire pressure is low',
        language: 'en',
      },
      {
        categories: ['Sidewalk Repair'],
        details: 'Broken sidewalk near school.',
        language: 'en',
      },
      {
        categories: ['Other Water Issue'],
        details: 'My electricity went out and the streetlights are dark.',
        language: 'en',
      },
    ];

    for (const sub of rejectedSubmissions) {
      const form = new FormData();
      form.append('categories', JSON.stringify(sub.categories));
      form.append('details', sub.details);
      form.append('isAnonymous', 'true');
      form.append('language', sub.language);

      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        body: form,
      });
      const body = await res.json();

      assert.equal(res.status, 422);
      assert.equal(body.discarded, true);
      assert.equal(body.code, 'OUT_OF_SCOPE_REPORT');
      assert.equal(body.error, formatOutOfScopeMessage(sub.language));
    }

    assert.equal(db.getSavedComplaints().length, 0);
  });
});

describe('4. Upvotes: auth, toggle, one-vote-per-user, sorting, retention', () => {
  let db;
  let server;
  let baseUrl;
  const nowMs = Date.parse('2026-12-20T12:00:00.000Z');

  const TOKENS = {
    'token-alice': { uid: 'alice', firebase: { sign_in_provider: 'google.com' } },
    'token-bob': { uid: 'bob', firebase: { sign_in_provider: 'google.com' } },
    'token-anon': { uid: 'anon-1', firebase: { sign_in_provider: 'anonymous' } },
  };

  function seedReport(id, overrides = {}) {
    db.seedComplaint(id, {
      categories: ['Water Outage'],
      details: 'No running water since morning.',
      media: [],
      upvoteCount: 0,
      createdAt: new Date(nowMs - DAY_MS),
      expiresAt: new Date(nowMs + 29 * DAY_MS),
      ...overrides,
    });
  }

  function upvote(id, token, body) {
    return fetch(`${baseUrl}/api/complaints/${id}/upvote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body ?? {}),
    });
  }

  function lookup(ids, token) {
    return fetch(`${baseUrl}/api/upvotes/lookup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ ids }),
    });
  }

  const storedCount = (id) =>
    db.collections.get('complaints')?.get(id)?.upvoteCount;
  const voteDocs = (id) =>
    db.collections.get(`complaints/${id}/upvotes`) ?? new Map();

  before(async () => {
    db = createInMemoryFirestore();
    const fakeAuth = {
      async verifyIdToken(token) {
        if (TOKENS[token]) return TOKENS[token];
        throw new Error('invalid token');
      },
    };
    const app = createApp({
      adminDb: db,
      adminAuth: fakeAuth,
      adminAppCheck: { async verifyToken() { return {}; } },
      appCheckEnforced: false,
      nowFn: () => new Date(nowMs),
      purgeIntervalMs: 0,
    });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('blocks unauthenticated, invalid-token, and anonymous-session upvote requests without changing any data', async () => {
    db.reset();
    seedReport('r1');

    for (const token of [undefined, 'garbage-token', 'token-anon']) {
      const res = await upvote('r1', token);
      assert.equal(res.status, 401, `token=${token}`);
    }
    const lookupRes = await lookup(['r1'], undefined);
    assert.equal(lookupRes.status, 401);

    assert.equal(storedCount('r1'), 0);
    assert.equal(voteDocs('r1').size, 0);
  });

  it('lets an authenticated user upvote, then toggle the upvote off', async () => {
    db.reset();
    seedReport('r1');

    const on = await upvote('r1', 'token-alice');
    assert.equal(on.status, 200);
    assert.deepEqual(await on.json(), { id: 'r1', upvoted: true, upvoteCount: 1 });
    assert.equal(storedCount('r1'), 1);
    assert.ok(voteDocs('r1').has('alice'));

    const off = await upvote('r1', 'token-alice');
    assert.equal(off.status, 200);
    assert.deepEqual(await off.json(), { id: 'r1', upvoted: false, upvoteCount: 0 });
    assert.equal(storedCount('r1'), 0);
    assert.equal(voteDocs('r1').size, 0);
  });

  it('prevents duplicate votes: explicit upvoted=true is idempotent and each user counts once', async () => {
    db.reset();
    seedReport('r1');

    for (let i = 0; i < 3; i++) {
      const res = await upvote('r1', 'token-alice', { upvoted: true });
      assert.equal(res.status, 200);
      assert.equal((await res.json()).upvoteCount, 1);
    }
    assert.equal(storedCount('r1'), 1);

    const bob = await upvote('r1', 'token-bob', { upvoted: true });
    assert.equal((await bob.json()).upvoteCount, 2);
    assert.equal(voteDocs('r1').size, 2);

    // Removing a vote that doesn't exist never drives the count negative.
    const removeTwice1 = await upvote('r1', 'token-alice', { upvoted: false });
    const removeTwice2 = await upvote('r1', 'token-alice', { upvoted: false });
    assert.equal((await removeTwice1.json()).upvoteCount, 1);
    assert.equal((await removeTwice2.json()).upvoteCount, 1);
    assert.equal(storedCount('r1'), 1);
  });

  it('reports which reports the signed-in user already upvoted (per-user, never another user\'s votes)', async () => {
    db.reset();
    seedReport('r1');
    seedReport('r2');
    await upvote('r1', 'token-alice');
    await upvote('r2', 'token-bob');

    const alice = await (await lookup(['r1', 'r2', '../bad'], 'token-alice')).json();
    assert.deepEqual(alice.upvotedIds, ['r1']);
    const bob = await (await lookup(['r1', 'r2'], 'token-bob')).json();
    assert.deepEqual(bob.upvotedIds, ['r2']);

    const tooMany = await lookup(
      Array.from({ length: 101 }, (_, i) => `id${i}`),
      'token-alice'
    );
    assert.equal(tooMany.status, 400);
  });

  it('validates input: bad IDs, non-boolean upvoted, missing/expired reports', async () => {
    db.reset();
    seedReport('r1');
    seedReport('old', {
      createdAt: new Date(nowMs - 31 * DAY_MS),
      expiresAt: new Date(nowMs - DAY_MS),
    });

    assert.equal((await upvote('bad.id', 'token-alice')).status, 400);
    assert.equal(
      (await upvote('r1', 'token-alice', { upvoted: 'yes' })).status,
      400
    );
    assert.equal((await upvote('missing', 'token-alice')).status, 404);
    assert.equal((await upvote('old', 'token-alice')).status, 404);
    assert.equal(storedCount('old'), 0);
    assert.equal(voteDocs('old').size, 0);
  });

  it('never exposes voter identity on the public complaint document', async () => {
    db.reset();
    seedReport('r1');
    await upvote('r1', 'token-alice');
    const doc = db.collections.get('complaints').get('r1');
    assert.equal(JSON.stringify(doc).includes('alice'), false);
    assert.deepEqual(Object.keys(doc).sort().includes('upvoters'), false);
  });

  it('initializes upvoteCount to 0 on newly created reports', async () => {
    db.reset();
    const form = new FormData();
    form.append('categories', JSON.stringify(['Water Outage']));
    form.append('details', 'No running water since 5am.');
    form.append('isAnonymous', 'true');
    form.append('language', 'en');
    const res = await fetch(`${baseUrl}/api/complaints`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 201);
    const [saved] = db.getSavedComplaints();
    assert.equal(saved.upvoteCount, 0);
  });

  it('physically purges upvote records together with expired reports', async () => {
    db.reset();
    const now = new Date(nowMs);
    seedReport('expired', {
      createdAt: new Date(nowMs - (30 * DAY_MS + 60_000)),
      expiresAt: new Date(nowMs - 60_000),
      upvoteCount: 1,
    });
    db.seedDoc('complaints/expired/upvotes', 'alice', {
      createdAt: new Date(nowMs - 31 * DAY_MS),
    });
    await purgeExpiredComplaints(db, { now });
    assert.equal(db.getSavedComplaints().length, 0);
    assert.equal(voteDocs('expired').size, 0);
  });

  it('ranks reports by traction: Most Upvoted and Trending (with newest tie-breaks)', () => {
    const mk = (id, upvoteCount, ageHours) => ({
      id,
      upvoteCount,
      createdAt: new Date(nowMs - ageHours * 3_600_000),
    });
    const items = [
      mk('fresh-none', 0, 1),
      mk('old-popular', 50, 24 * 25),
      mk('fresh-popular', 20, 3),
      mk('mid', 20, 48),
      { id: 'legacy-no-field', createdAt: new Date(nowMs - 5 * 3_600_000) },
    ];

    assert.deepEqual(
      sortComplaintsByTraction(items, 'mostUpvoted', nowMs).map((i) => i.id),
      ['old-popular', 'fresh-popular', 'mid', 'fresh-none', 'legacy-no-field']
    );
    const trending = sortComplaintsByTraction(items, 'trending', nowMs).map(
      (i) => i.id
    );
    assert.equal(trending[0], 'fresh-popular');
    assert.ok(trending.indexOf('fresh-popular') < trending.indexOf('mid'));
    assert.ok(trending.indexOf('mid') < trending.indexOf('fresh-none'));
    assert.deepEqual(
      sortComplaintsByTraction(items, 'newest', nowMs)[0].id,
      'fresh-none'
    );
    assert.deepEqual(
      sortComplaintsByTraction(items, 'oldest', nowMs)[0].id,
      'old-popular'
    );
    // does not mutate input
    assert.equal(items[0].id, 'fresh-none');
    assert.ok(trendingScore(mk('x', 10, 1), nowMs) > trendingScore(mk('y', 10, 100), nowMs));
  });

  it('feeds upvote counts into the community report (most upvoted concerns first)', async () => {
    const complaints = [
      {
        id: 'a',
        categories: ['Water Outage'],
        details: 'No running water on Rua Azul since morning.',
        media: [],
        upvoteCount: 0,
        createdAt: new Date(nowMs - DAY_MS),
        expiresAt: new Date(nowMs + 29 * DAY_MS),
      },
      {
        id: 'b',
        categories: ['Water Quality'],
        details: 'Cloudy brown water with strong chlorine smell.',
        media: [],
        upvoteCount: 9,
        createdAt: new Date(nowMs - 2 * DAY_MS),
        expiresAt: new Date(nowMs + 28 * DAY_MS),
      },
    ];
    const result = await generateCommunityReport({
      complaints,
      language: 'en',
      timeframe: 'all',
      userGeminiKey: null,
      nowMs,
    });
    assert.equal(result.ok, true);
    const observations = result.data.report.residentObservations.join(' ');
    assert.ok(
      observations.indexOf('Cloudy brown water') <
        observations.indexOf('No running water'),
      'upvoted report should be listed first'
    );
  });
});

describe('5. WhatsApp intake bot (Meta Cloud API webhook)', () => {
  const APP_SECRET = 'test-app-secret';
  const VERIFY_TOKEN = 'test-verify-token';
  const nowMs5 = Date.parse('2026-12-20T12:00:00.000Z');
  let PHONE = '5511987654321';
  let phoneSeq = 0;
  const tinyGif = Buffer.from(
    '47494638396101000100800000ffffff00000021f90401000000002c00000000010001000002024401003b',
    'hex'
  );

  let db;
  let server;
  let baseUrl;
  let bot;
  let sent;
  let mediaFixtures;
  let counter = 0;

  const mockFetch = async (url, init = {}) => {
    const u = String(url);
    if (u.endsWith('/messages')) {
      sent.push({
        to: JSON.parse(init.body).to,
        body: JSON.parse(init.body),
        auth: init.headers?.Authorization,
      });
      return new Response('{}', { status: 200 });
    }
    const metaMatch = /graph\.facebook\.com\/v[\d.]+\/(media-[a-z0-9-]+)$/.exec(u);
    if (metaMatch) {
      const fx = mediaFixtures[metaMatch[1]];
      return new Response(
        JSON.stringify({
          url: fx.url ?? `https://lookaside.fbsbx.com/${metaMatch[1]}`,
          mime_type: fx.mime,
          file_size: fx.buffer.length,
        }),
        { status: 200 }
      );
    }
    const dl = Object.entries(mediaFixtures).find(([id]) => u.endsWith(id));
    if (dl) return new Response(dl[1].buffer, { status: 200 });
    return new Response('not found', { status: 404 });
  };

  function sign(raw) {
    return (
      'sha256=' +
      crypto.createHmac('sha256', APP_SECRET).update(raw).digest('hex')
    );
  }

  function inbound(message) {
    return {
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  { id: `wamid.${++counter}`, from: PHONE, ...message },
                ],
              },
            },
          ],
        },
      ],
    };
  }

  const sendText = (text, from) =>
    bot.processPayload(
      from
        ? {
            ...inbound({ type: 'text', text: { body: text } }),
            entry: [
              {
                changes: [
                  {
                    value: {
                      messages: [
                        {
                          id: `wamid.${++counter}`,
                          from,
                          type: 'text',
                          text: { body: text },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          }
        : inbound({ type: 'text', text: { body: text } })
    );
  const sendReply = (id) =>
    bot.processPayload(
      inbound({
        type: 'interactive',
        interactive: { type: 'button_reply', button_reply: { id, title: id } },
      })
    );
  const sendMedia = (type, mediaId) =>
    bot.processPayload(inbound({ type, [type]: { id: mediaId } }));
  const lastBody = () => {
    const m = sent[sent.length - 1]?.body;
    return (
      m?.text?.body ||
      m?.interactive?.body?.text ||
      ''
    );
  };

  async function startReport(category = 'cat:0', lang = 'lang:en') {
    await sendText('hi');
    await sendReply(lang);
    await sendReply(category);
  }

  before(async () => {
    db = createInMemoryFirestore();
    const app = createApp({
      adminDb: db,
      adminAuth: { async verifyIdToken() { throw new Error('n/a'); } },
      adminAppCheck: { async verifyToken() { return {}; } },
      nowFn: () => new Date(nowMs5),
      purgeIntervalMs: 0,
      whatsappConfig: {
        verifyToken: VERIFY_TOKEN,
        appSecret: APP_SECRET,
        accessToken: 'test-access-token',
        phoneNumberId: '1234567890',
      },
      fetchImpl: mockFetch,
    });
    bot = app.locals.whatsappBot;
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    // Fresh sender per test so per-number rate limits/sessions don't leak between tests.
    PHONE = `551198765${String(++phoneSeq).padStart(4, '0')}`;
    db.reset();
    sent = [];
    mediaFixtures = {};
  });

  it('answers Meta webhook verification only for the correct verify token', async () => {
    const ok = await fetch(
      `${baseUrl}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=12345`
    );
    assert.equal(ok.status, 200);
    assert.equal(await ok.text(), '12345');

    const bad = await fetch(
      `${baseUrl}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=12345`
    );
    assert.equal(bad.status, 403);
  });

  it('rejects unsigned or wrongly signed webhook POSTs and accepts correctly signed ones', async () => {
    const raw = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });
    const headers = { 'Content-Type': 'application/json' };

    const none = await fetch(`${baseUrl}/webhooks/whatsapp`, {
      method: 'POST',
      headers,
      body: raw,
    });
    assert.equal(none.status, 401);

    const wrong = await fetch(`${baseUrl}/webhooks/whatsapp`, {
      method: 'POST',
      headers: { ...headers, 'X-Hub-Signature-256': 'sha256=' + 'a'.repeat(64) },
      body: raw,
    });
    assert.equal(wrong.status, 401);

    const good = await fetch(`${baseUrl}/webhooks/whatsapp`, {
      method: 'POST',
      headers: { ...headers, 'X-Hub-Signature-256': sign(raw) },
      body: raw,
    });
    assert.equal(good.status, 200);
  });

  it('is disabled (404) when WhatsApp env configuration is missing', async () => {
    const app = createApp({
      adminDb: db,
      adminAuth: {},
      adminAppCheck: {},
      purgeIntervalMs: 0,
      whatsappConfig: { verifyToken: '', appSecret: '', accessToken: '', phoneNumberId: '' },
    });
    const s = await new Promise((resolve) => {
      const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
    });
    try {
      const res = await fetch(
        `http://127.0.0.1:${s.address().port}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=&hub.challenge=1`
      );
      assert.equal(res.status, 404);
    } finally {
      await new Promise((resolve) => s.close(resolve));
    }
  });

  it('walks language → category → details → send and saves an anonymous report with no phone number', async () => {
    await sendText('hello');
    assert.equal(sent.at(-1).body.interactive.type, 'button');
    assert.equal(sent.at(-1).auth, 'Bearer test-access-token');

    await sendReply('lang:pt');
    const list = sent.at(-1).body.interactive;
    assert.equal(list.type, 'list');
    assert.equal(list.action.sections[0].rows.length, 4);
    assert.ok(list.action.sections[0].rows.every((r) => r.title.length <= 24));

    await sendReply('cat:0');
    await sendText('Estamos sem água desde ontem na Rua Azul.');
    await sendReply('act:send');

    const saved = db.getSavedComplaints();
    assert.equal(saved.length, 1);
    assert.deepEqual(saved[0].categories, ['Water Outage']);
    assert.equal(saved[0].details, 'Estamos sem água desde ontem na Rua Azul.');
    assert.equal(saved[0].isAnonymous, true);
    assert.equal(saved[0].authorName, 'Anonymous');
    assert.equal(saved[0].upvoteCount, 0);
    assert.equal(
      new Date(saved[0].expiresAt.toDate?.() ?? saved[0].expiresAt).getTime(),
      nowMs5 + REPORT_RETENTION_MS
    );
    assert.equal(JSON.stringify(saved[0]).includes(PHONE), false);
    assert.match(lastBody(), /30 dias/);
    assert.match(lastBody(), /Sua voz, Sua comunidade\./);
    assert.equal(bot._sessionCount(), 0);
  });

  it('maps each of the 4 menu rows to the 4 supported categories', async () => {
    const expected = [
      'Water Outage',
      'Low Water Pressure',
      'Water Quality',
      'Other Water Issue',
    ];
    const details = [
      'No water since this morning.',
      'The water pressure is very low in the shower.',
      'Brown cloudy water with a chlorine smell.',
      'Air in the water pipes of the kitchen tap.',
    ];
    for (let i = 0; i < 4; i++) {
      await startReport(`cat:${i}`);
      await sendText(details[i]);
      await sendReply('act:send');
      // new phone numbers are not needed: rate limit is 5/hr, 4 used.
    }
    const saved = db.getSavedComplaints().map((c) => c.categories[0]).sort();
    assert.deepEqual(saved, [...expected].sort());
  });

  it('discards out-of-scope text with the short water-only notice and never saves it', async () => {
    await startReport('cat:1');
    await sendText('my tire pressure is low');
    await sendReply('act:send');
    assert.equal(db.getSavedComplaints().length, 0);
    assert.equal(lastBody(), formatOutOfScopeMessage('en'));
  });

  it('downloads, validates and saves photos; rejects fake files and untrusted media hosts', async () => {
    mediaFixtures['media-good'] = { mime: 'image/gif', buffer: tinyGif };
    mediaFixtures['media-fake'] = {
      mime: 'image/png',
      buffer: Buffer.from('definitely not a png'),
    };
    mediaFixtures['media-evil'] = {
      mime: 'image/gif',
      buffer: tinyGif,
      url: 'https://evil.example.com/steal',
    };

    await startReport('cat:2');
    await sendMedia('image', 'media-fake');
    assert.match(lastBody(), /could not be added/);
    await sendMedia('image', 'media-evil');
    assert.match(lastBody(), /could not be added/);
    await sendMedia('image', 'media-good');
    assert.match(lastBody(), /Attachment added/);
    await sendText('Water looks brown and cloudy.');
    await sendReply('act:send');

    const [saved] = db.getSavedComplaints();
    assert.equal(saved.media.length, 1);
    assert.equal(saved.media[0].mimeType, 'image/gif');
    const chunks = db.collections.get(`complaints/${db.getSavedComplaints()[0].id}/mediaChunks`);
    assert.equal(chunks.size, 1);
    assert.equal(
      sent.some((m) => JSON.stringify(m.body).includes('evil.example')),
      false
    );
  });

  it('politely declines voice notes and other unsupported message types', async () => {
    await startReport('cat:0');
    await bot.processPayload(inbound({ type: 'audio', audio: { id: 'media-voice' } }));
    assert.match(lastBody(), /Voice notes/);
    assert.equal(db.getSavedComplaints().length, 0);
  });

  it('supports cancel, restart keywords, and ignores duplicate webhook deliveries', async () => {
    await startReport('cat:0');
    await sendText('No water at all.');
    await sendReply('act:cancel');
    assert.match(lastBody(), /Cancelled/);
    assert.equal(db.getSavedComplaints().length, 0);

    // duplicate delivery of the same message id is processed once
    const dup = inbound({ type: 'text', text: { body: 'hi' } });
    sent = [];
    await bot.processPayload(dup);
    await bot.processPayload(dup);
    assert.equal(sent.length, 1);
  });

  it('rate-limits to 5 reports per hour per sender without storing the number', async () => {
    const results = [];
    for (let i = 0; i < 6; i++) {
      await startReport('cat:0');
      await sendText(`No water since morning, attempt ${i}.`);
      await sendReply('act:send');
      results.push(lastBody());
    }
    assert.equal(db.getSavedComplaints().length, 5);
    assert.match(results[5], /limit of 5 reports per hour/);
    assert.equal(
      JSON.stringify([...db.collections.entries()].map(([k, v]) => [k, [...v.values()]])).includes(PHONE),
      false
    );
  });

  it('retries Brazilian 12-digit numbers with the 9th digit on Meta error 131030 and reuses it', async () => {
    const attempts = [];
    const brBot = createWhatsAppBot({
      config: {
        verifyToken: VERIFY_TOKEN,
        appSecret: APP_SECRET,
        accessToken: 'test-access-token',
        phoneNumberId: '1234567890',
      },
      nowFn: () => new Date(nowMs5),
      prepareMediaFile: () => ({ ok: false, error: 'unused' }),
      persistComplaint: async () => undefined,
      fetchImpl: async (_url, init) => {
        const body = JSON.parse(init.body);
        attempts.push(body.to);
        if (body.to === '551187654321') {
          return {
            ok: false,
            status: 400,
            async json() {
              return {
                error: {
                  code: 131030,
                  message: 'Recipient phone number not in allowed list',
                },
              };
            },
          };
        }
        return {
          ok: true,
          status: 200,
          async json() {
            return { messages: [{ id: 'wamid.ok' }] };
          },
        };
      },
    });

    await brBot.processPayload({
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    id: 'wamid.br1',
                    from: '551187654321',
                    type: 'text',
                    text: { body: 'oi' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    assert.deepEqual(attempts, ['551187654321', '5511987654321']);

    await brBot.processPayload({
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    id: 'wamid.br2',
                    from: '551187654321',
                    type: 'interactive',
                    interactive: { button_reply: { id: 'lang:pt' } },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    assert.deepEqual(attempts, [
      '551187654321',
      '5511987654321',
      '5511987654321',
    ]);
  });
});

describe('6. Instagram Story share helpers (EN / PT / ES)', () => {
  it('defines the PNG export filename and normalizes localhost hosts to the live domain', () => {
    assert.equal(INSTAGRAM_STORY_FILENAME, 'ondaclara-community-report.png');
    assert.equal(getDisplaySiteHost(''), 'ondaclara-water.cloud.run');
    assert.equal(
      getDisplaySiteHost('http://localhost:8080/report'),
      'ondaclara-water.cloud.run'
    );
    assert.equal(
      getDisplaySiteHost('127.0.0.1:5173'),
      'ondaclara-water.cloud.run'
    );
    assert.equal(
      getDisplaySiteHost('https://ondaclara-water.cloud.run/report'),
      'ondaclara-water.cloud.run'
    );
    assert.equal(
      getDisplaySiteHost('community.example.org'),
      'community.example.org'
    );
  });

  it('extracts 2-3 concise sentences and cleanly truncates long executive summaries at word boundaries', () => {
    assert.equal(extractExecutiveHighlight(''), '');
    assert.equal(extractExecutiveHighlight(undefined), '');

    const fourShort =
      'First sentence about water outages. Second sentence about low pressure. Third sentence cites resident photos. Fourth sentence should not appear.';
    assert.equal(
      extractExecutiveHighlight(fourShort),
      'First sentence about water outages. Second sentence about low pressure. Third sentence cites resident photos.'
    );

    const multiSentenceLong =
      'Residents across multiple streets report recurring water outages every morning with brown sediment and weak pressure lasting several hours. '.repeat(
        6
      );
    const trimmedMulti = extractExecutiveHighlight(multiSentenceLong, {
      maxSentences: 3,
      maxChars: 220,
    });
    assert.ok(trimmedMulti.length <= 220);
    assert.ok(trimmedMulti.endsWith('.'));

    const singleHugeSentence =
      'Residents across multiple streets report recurring water outages every morning with brown sediment and weak pressure lasting several hours without notice from service teams or clear timelines for restoration across affected households in the neighborhood.';
    const trimmedSingle = extractExecutiveHighlight(singleHugeSentence, {
      maxSentences: 3,
      maxChars: 140,
    });
    assert.ok(trimmedSingle.length <= 140);
    assert.ok(trimmedSingle.endsWith('…'));
    assert.ok(!trimmedSingle.endsWith(' …'));
  });

  it('returns localized card copy and independence + lab-test disclaimers for EN, PT, and ES', () => {
    const en = getInstagramCardCopy('en');
    const pt = getInstagramCardCopy('pt');
    const es = getInstagramCardCopy('es');

    assert.equal(en.bannerKicker, 'COMMUNITY WATER SERVICE SUMMARY');
    assert.match(en.disclaimer, /not affiliated with SABESP/i);
    assert.match(en.disclaimer, /not laboratory water tests/i);

    assert.match(pt.bannerKicker, /RESUMO COMUNITÁRIO/i);
    assert.match(pt.disclaimer, /SABESP/i);
    assert.match(pt.disclaimer, /laboratoriais/i);

    assert.match(es.bannerKicker, /RESUMEN COMUNITARIO/i);
    assert.match(es.disclaimer, /SABESP/i);
    assert.match(es.disclaimer, /laboratorio/i);

    // Unknown language falls back safely to English
    assert.equal(getInstagramCardCopy('fr').bannerKicker, en.bannerKicker);
  });

  it('builds localized captions with report count, primary issue, window, URL, motto, and hashtags', () => {
    const enCap = buildInstagramCaption({
      language: 'en',
      totalComplaints: 12,
      primaryIssueLabel: 'Water Outage',
      dateRangeLabel: 'Nov 20 – Dec 20, 2026',
      siteHost: 'localhost:8080',
    });
    assert.match(enCap, /12 active resident reports/);
    assert.match(enCap, /Water Outage/);
    assert.match(enCap, /Nov 20 – Dec 20, 2026/);
    assert.match(enCap, /https:\/\/ondaclara-water\.cloud\.run/);
    assert.match(enCap, /Sua voz, Sua comunidade\./);
    assert.match(enCap, /#OndaClara/);
    assert.match(enCap, /#AguaLimpa/);
    assert.match(enCap, /#Saneamento/);

    const ptCap = buildInstagramCaption({
      language: 'pt',
      totalComplaints: 1,
      primaryIssueLabel: 'Falta de Água',
      dateRangeLabel: 'Últimos 7 dias',
      siteHost: 'ondaclara-water.cloud.run',
    });
    assert.match(ptCap, /1 relato de moradores/);
    assert.match(ptCap, /Falta de Água/);
    assert.match(ptCap, /#Saneamento/);

    const esCap = buildInstagramCaption({
      language: 'es',
      totalComplaints: 5,
      primaryIssueLabel: 'Corte de Agua',
      dateRangeLabel: 'Últimos 30 días',
      siteHost: 'ondaclara-water.cloud.run',
    });
    assert.match(esCap, /5 reportes de residentes/);
    assert.match(esCap, /Corte de Agua/);
    assert.match(esCap, /#AguaLimpia/);
  });
});

describe('7. Shareable report URLs & SSR Open Graph meta previews', () => {
  it('parses days/lang query params safely and builds canonical share URLs', () => {
    assert.deepEqual(parseShareReportParams({}), {
      days: 30,
      timeframe: '30d',
      language: 'en',
    });
    assert.deepEqual(parseShareReportParams({ days: '7', lang: 'PT' }), {
      days: 7,
      timeframe: '7d',
      language: 'pt',
    });
    assert.deepEqual(parseShareReportParams({ days: '999', lang: 'xx' }), {
      days: 30,
      timeframe: '30d',
      language: 'en',
    });
    assert.equal(
      buildShareReportUrl({
        baseUrl: 'http://localhost:8080',
        timeframe: '7d',
        language: 'es',
      }),
      'https://ondaclara-water.cloud.run/report?days=7&lang=es'
    );
    assert.equal(
      buildShareReportUrl({
        baseUrl: 'https://evil.example.com',
        timeframe: 'all',
        language: 'pt',
      }),
      'https://ondaclara-water.cloud.run/report?days=30&lang=pt'
    );
  });

  it('escapes HTML/XSS characters inside injected Open Graph tags', () => {
    const og = buildReportOpenGraphData({
      summary: {
        stats: {
          totalComplaints: 3,
          topCategory: 'Water Outage',
          dateRangeLabel: 'Dec 1 – Dec 20, 2026',
        },
        report: {
          executiveSummary:
            'Test <script>alert("xss")</script> & \'quotes\' reported by residents.',
        },
      },
      language: 'en',
      days: 30,
      baseUrl: 'https://ondaclara-water.cloud.run',
    });
    const html = injectOpenGraphMeta(
      '<html><head><title>Old</title><!-- OG_META_START --><meta name="old" /><!-- OG_META_END --></head><body></body></html>',
      og
    );
    assert.ok(!html.includes('<script>alert'));
    assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
    assert.ok(html.includes('property="og:image" content="https://ondaclara-water.cloud.run/og-report-en.png"'));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.ok(!html.includes('name="old"'));

    const socialSummary = buildSocialShareSummary({
      summary: {
        stats: { totalComplaints: 3, topCategory: 'Water Outage' },
        report: { executiveSummary: 'No running water for two mornings.' },
      },
      language: 'en',
      primaryIssueLabel: 'Water Outage',
    });
    assert.match(socialSummary, /3 resident reports \(Water Outage\)/);
  });

  it('serves dynamic localized Open Graph HTML on GET /report?days=&lang= and valid 1200x630 PNG banners', async () => {
    for (const lang of ['en', 'pt', 'es']) {
      const filePath = `public/og-report-${lang}.png`;
      assert.ok(fs.existsSync(filePath), `Missing ${filePath}`);
      const buf = fs.readFileSync(filePath);
      assert.equal(buf.subarray(0, 4).toString('hex'), '89504e47');
    }

    const ogDb = createInMemoryFirestore();
    const nowMs7 = Date.parse('2026-12-20T12:00:00.000Z');
    ogDb.seedComplaint('recent-outage', {
      categories: ['Water Outage'],
      details: 'No running water on Rua das Flores since morning.',
      media: [],
      upvoteCount: 4,
      createdAt: new Date(nowMs7 - 2 * DAY_MS),
      expiresAt: new Date(nowMs7 + 28 * DAY_MS),
    });
    ogDb.seedComplaint('recent-outage-2', {
      categories: ['Water Outage'],
      details: 'No water service on Rua Azul tonight.',
      media: [],
      upvoteCount: 1,
      createdAt: new Date(nowMs7 - 3 * DAY_MS),
      expiresAt: new Date(nowMs7 + 27 * DAY_MS),
    });
    ogDb.seedComplaint('older-pressure', {
      categories: ['Low Water Pressure'],
      details: 'Very weak water pressure in the apartment.',
      media: [],
      upvoteCount: 0,
      createdAt: new Date(nowMs7 - 15 * DAY_MS),
      expiresAt: new Date(nowMs7 + 15 * DAY_MS),
    });

    const app = createApp({
      adminDb: ogDb,
      adminAuth: { async verifyIdToken() { throw new Error('n/a'); } },
      adminAppCheck: { async verifyToken() { return {}; } },
      nowFn: () => new Date(nowMs7),
      purgeIntervalMs: 0,
    });
    const srv = await new Promise((resolve) => {
      const sObj = app.listen(0, '127.0.0.1', () => resolve(sObj));
    });

    try {
      const port = srv.address().port;

      const enRes = await fetch(`http://127.0.0.1:${port}/report?days=30&lang=en`);
      assert.equal(enRes.status, 200);
      assert.match(enRes.headers.get('content-type') || '', /text\/html/);
      const enHtml = await enRes.text();
      assert.match(enHtml, /property="og:title" content="OndaClara Community Water Report — 3 Resident Reports \(Water Outage\)"/);
      assert.match(enHtml, /property="og:image" content="https:\/\/ondaclara-water\.cloud\.run\/og-report-en\.png"/);
      assert.match(enHtml, /property="og:image:width" content="1200"/);
      assert.match(enHtml, /property="og:image:height" content="630"/);
      assert.match(enHtml, /property="og:url" content="https:\/\/ondaclara-water\.cloud\.run\/report\?days=30&amp;lang=en"/);
      assert.match(enHtml, /property="og:type" content="website"/);
      assert.match(enHtml, /name="twitter:card" content="summary_large_image"/);

      const ptRes = await fetch(`http://127.0.0.1:${port}/report?days=7&lang=pt`);
      const ptHtml = await ptRes.text();
      assert.match(ptHtml, /2 Relatos de Moradores \(Falta de Água\)/);
      assert.match(ptHtml, /property="og:image" content="https:\/\/ondaclara-water\.cloud\.run\/og-report-pt\.png"/);
      assert.match(ptHtml, /property="og:locale" content="pt_BR"/);

      const esRes = await fetch(`http://127.0.0.1:${port}/report?days=30&lang=es`);
      const esHtml = await esRes.text();
      assert.match(esHtml, /3 Reportes de Residentes \(Corte de Agua\)/);
      assert.match(esHtml, /property="og:image" content="https:\/\/ondaclara-water\.cloud\.run\/og-report-es\.png"/);
    } finally {
      await new Promise((resolve) => srv.close(resolve));
    }
  });
});
