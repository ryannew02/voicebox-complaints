import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, describe, it } from 'node:test';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_CATEGORY_LIST,
  classifyWaterTranscript,
  filterInScopeComplaints,
  formatOutOfScopeMessage,
  validateSubmissionScope,
} from '../categoryClassifier.js';
import { generateCommunityReport } from '../reportSynthesizer.js';
import { createApp } from '../server.js';
import { parseAndValidateComplaintPayload } from '../serverSecurity.js';
import { decodeVoiceComplaint } from '../voiceDecoder.js';

/**
 * Minimal in-memory Firestore mock supporting the exact Admin SDK methods used
 * by server.js (collection, doc, batch, orderBy, where, limit, get, delete).
 */
function createInMemoryFirestore() {
  const collections = new Map();
  let autoId = 1;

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
    };
  }

  function makeQueryRef(collectionName, filters = [], maxItems = null) {
    return {
      orderBy() {
        return makeQueryRef(collectionName, filters, maxItems);
      },
      where(field, op, value) {
        return makeQueryRef(
          collectionName,
          [...filters, { field, op, value }],
          maxItems
        );
      },
      limit(n) {
        return makeQueryRef(collectionName, filters, n);
      },
      async get() {
        const col = getCollectionMap(collectionName);
        let docs = Array.from(col.entries()).map(([id, data]) => ({
          id,
          ref: makeDocRef(collectionName, id),
          data: () => data,
        }));

        for (const f of filters) {
          docs = docs.filter((d) => {
            const val = d.data()?.[f.field];
            if (f.op === '==') return val === f.value;
            if (f.op === '>=') return val >= f.value;
            return true;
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
      orderBy() {
        return makeQueryRef(name);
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
                  op.data.createdAt instanceof Date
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
    reset() {
      collections.clear();
    },
    getSavedComplaints() {
      return Array.from(getCollectionMap('complaints').entries()).map(
        ([id, data]) => ({ id, ...data })
      );
    },
    seedComplaint(id, data) {
      getCollectionMap('complaints').set(id, data);
    },
  };
}

describe('1. Strict 4-category definition consistency', () => {
  it('defines the exact 4 supported complaint categories across backend and frontend', () => {
    assert.deepEqual(ALLOWED_CATEGORY_LIST, [
      'Water Outage',
      'Low Water Pressure',
      'Water Quality',
      'Other Water Issue',
    ]);
    assert.equal(ALLOWED_CATEGORIES.size, 4);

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
  });
});

describe('2. Detailed unit tests: allowlist-first scope validation across all 4 categories', () => {
  it('accepts valid water reports across all 4 categories (EN, PT, ES, multi-select, pictogram-only, duration-only)', () => {
    const validCases = [
      // Water Outage (EN / PT / ES)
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
        details: 'Since yesterday', // pure duration-only note
      },
      {
        categories: ['Water Outage'],
        details: '3 days',
      },
      {
        categories: ['Water Outage'],
        details: 'Desde ontem',
      },
      // Low Water Pressure (EN / PT / ES)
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
      // Water Quality (EN / PT / ES)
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
      // Other Water Issue (EN / PT / ES)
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
      // Multi-select & pictogram-only (empty details) across all 4 categories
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
      // Exact bug from user screenshot!
      { categories: ['Water Outage'], details: 'child missed school' },
      { categories: ['Water Outage'], details: 'child missed school today' },
      { categories: ['Low Water Pressure'], details: 'child missed school' },
      { categories: ['Water Quality'], details: 'child missed school' },
      { categories: ['Other Water Issue'], details: 'child missed school' },
      // Everyday unrelated sentences / gibberish / test spam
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
      // Tricky false-positive traps for "pressure" and "outage"
      { categories: ['Low Water Pressure'], details: 'my tire pressure is low' },
      { categories: ['Low Water Pressure'], details: 'my blood pressure dropped today' },
      { categories: ['Low Water Pressure'], details: 'low air pressure storm coming' },
      { categories: ['Low Water Pressure'], details: 'minha pressão arterial caiu' },
      { categories: ['Water Outage'], details: 'power outage on our street' },
      { categories: ['Water Outage'], details: 'electricity outage and dark streetlights' },
      { categories: ['Water Outage'], details: 'internet outage since noon' },
      // Non-water municipal issues & removed categories
      { categories: ['Other Water Issue'], details: 'Huge pothole on the sidewalk near the bus stop.' },
      { categories: ['Water Outage'], details: 'Our electricity and Wi-Fi have been down since noon.' },
      { categories: ['Other Water Issue'], details: 'Garbage truck missed trash pickup on our block again.' },
      { categories: ['Other Water Issue'], details: 'My neighbor is playing loud music at midnight.' },
      { categories: ['Other Water Issue'], details: 'My water bill was overcharged this month, invoice error.' },
      { categories: ['Other Water Issue'], details: 'Conta de água veio muito cara este mês.' },
      { categories: ['Other Water Issue'], details: 'Sewage overflowing from the manhole on the street.' },
      { categories: ['Other Water Issue'], details: 'Customer service put me on hold for an hour.' },
      // Pure duration note under Other Water Issue without any water mention is rejected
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

  it('discards out-of-scope records (including "child missed school") during community report processing', async () => {
    const mixed = [
      {
        id: 'ok-1',
        categories: ['Water Outage'],
        details: 'No water since morning.',
        createdAt: new Date(),
        media: [],
      },
      {
        id: 'ok-2',
        categories: ['Low Water Pressure'],
        details: 'Very weak flow on 2nd floor.',
        createdAt: new Date(),
        media: [],
      },
      {
        id: 'ok-3',
        categories: ['Water Quality'],
        details: 'Muddy yellow water.',
        createdAt: new Date(),
        media: [],
      },
      {
        id: 'ok-4',
        categories: ['Other Water Issue'],
        details: 'Air sputtering in tap water line.',
        createdAt: new Date(),
        media: [],
      },
      {
        id: 'bad-1',
        categories: ['Sidewalk Repair'],
        details: 'Broken sidewalk.',
        createdAt: new Date(),
        media: [],
      },
      {
        id: 'bad-2',
        categories: ['Water Billing & Metering'],
        details: 'High invoice.',
        createdAt: new Date(),
        media: [],
      },
      {
        id: 'bad-3',
        categories: ['Other Water Issue'],
        details: 'Electricity outage and broken streetlight.',
        createdAt: new Date(),
        media: [],
      },
      {
        id: 'bad-4',
        categories: ['Water Outage'],
        details: 'child missed school',
        createdAt: new Date(),
        media: [],
      },
    ];

    const filtered = filterInScopeComplaints(mixed);
    assert.deepEqual(
      filtered.map((c) => c.id),
      ['ok-1', 'ok-2', 'ok-3', 'ok-4']
    );

    const reportRes = await generateCommunityReport({
      complaints: mixed,
      language: 'en',
      timeframe: 'all',
    });
    assert.equal(reportRes.ok, true);
    assert.equal(reportRes.data.stats.totalComplaints, 4);
    assert.equal(reportRes.data.stats.categoryBreakdown.length, 4);
  });
});

describe('3. HTTP integration tests: end-to-end submission, voice decoding, and report processing', () => {
  let db;
  let server;
  let baseUrl;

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

  it('persists valid reports across all 4 categories via POST /api/complaints', async () => {
    db.reset();

    const validSubmissions = [
      {
        categories: ['Water Outage'],
        details: 'No running water since 5am on Rua Azul.',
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
        details: '', // pictogram-only submission
      },
    ];

    for (const sub of validSubmissions) {
      const form = new FormData();
      form.append('categories', JSON.stringify(sub.categories));
      form.append('details', sub.details);
      form.append('isAnonymous', 'true');
      form.append('language', 'en');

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
      assert.ok(body.deleteCode);
    }

    const saved = db.getSavedComplaints();
    assert.equal(saved.length, 5);
    const savedCategories = new Set(saved.flatMap((c) => c.categories));
    for (const cat of ALLOWED_CATEGORY_LIST) {
      assert.ok(savedCategories.has(cat), `Saved DB missing category ${cat}`);
    }
  });

  it('discards out-of-scope reports (including "child missed school") on POST /api/complaints and NEVER persists them to the database', async () => {
    db.reset();

    const rejectedSubmissions = [
      {
        categories: ['Water Outage'],
        details: 'child missed school',
        language: 'en',
      },
      {
        categories: ['Water Outage'],
        details: 'child missed school today',
        language: 'en',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'my tire pressure is low',
        language: 'en',
      },
      {
        categories: ['Water Quality'],
        details: 'air quality is bad today',
        language: 'en',
      },
      {
        categories: ['Sidewalk Repair'],
        details: 'Broken sidewalk near school.',
        language: 'en',
      },
      {
        categories: ['Water Billing & Metering'],
        details: 'Overcharged on my bill.',
        language: 'en',
      },
      {
        categories: ['Sewage & Wastewater'],
        details: 'Esgoto entupido na rua.',
        language: 'pt',
      },
      {
        categories: ['Other Water Issue'],
        details: 'My electricity went out and the streetlights are dark.',
        language: 'en',
      },
      {
        categories: ['Water Outage'],
        details: 'Faltou energia elétrica e o caminhão de lixo não passou.',
        language: 'pt',
      },
      {
        categories: ['Other Water Issue'],
        details: 'El parque necesita mantenimiento y los bancos están rotos.',
        language: 'es',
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

      assert.equal(
        res.status,
        422,
        `Expected 422 for out-of-scope report: ${JSON.stringify(sub)}`
      );
      assert.equal(body.discarded, true);
      assert.equal(body.code, 'OUT_OF_SCOPE_REPORT');
      assert.deepEqual(body.allowedCategories, ALLOWED_CATEGORY_LIST);
      assert.equal(body.error, formatOutOfScopeMessage(sub.language));
    }

    // Critical requirement: zero out-of-scope reports persisted to DB
    assert.equal(db.getSavedComplaints().length, 0);
    assert.equal(db.collections.get('complaintOwners')?.size || 0, 0);
  });

  it('accepts valid voice reports and gracefully discards out-of-scope voice reports via POST /api/voice/decode', async () => {
    const okRes = await fetch(`${baseUrl}/api/voice/decode`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-google-token',
      },
      body: JSON.stringify({
        transcript: 'Estamos sem água desde ontem e a água estava turva.',
        language: 'pt',
      }),
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.ok(okBody.categories.includes('Water Outage'));
    assert.ok(okBody.categories.includes('Water Quality'));

    const badRes = await fetch(`${baseUrl}/api/voice/decode`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-google-token',
      },
      body: JSON.stringify({
        transcript: 'My child missed school today.',
        language: 'en',
      }),
    });
    const badBody = await badRes.json();
    assert.equal(badRes.status, 422);
    assert.equal(badBody.discarded, true);
    assert.equal(badBody.code, 'OUT_OF_SCOPE_REPORT');
    assert.deepEqual(badBody.allowedCategories, ALLOWED_CATEGORY_LIST);
    assert.match(badBody.error, /OndaClara is only for water-related issues/i);
  });

  it('excludes legacy/out-of-scope DB documents (including "child missed school") during POST /api/reports/summary processing', async () => {
    db.reset();
    db.seedComplaint('valid-1', {
      categories: ['Water Outage'],
      details: 'No water on Rua 1.',
      media: [],
      createdAt: new Date(),
    });
    db.seedComplaint('valid-2', {
      categories: ['Water Quality'],
      details: 'Brown water from faucet.',
      media: [],
      createdAt: new Date(),
    });
    db.seedComplaint('legacy-bad', {
      categories: ['Sewage & Wastewater'],
      details: 'Sewer manhole overflow.',
      media: [],
      createdAt: new Date(),
    });
    db.seedComplaint('off-topic-bad', {
      categories: ['Water Outage'],
      details: 'child missed school',
      media: [],
      createdAt: new Date(),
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
});
