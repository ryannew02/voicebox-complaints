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

describe('Strict 4-category definition consistency', () => {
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

describe('Unit tests: categoryClassifier, serverSecurity, voiceDecoder, reportSynthesizer', () => {
  it('accepts valid payloads for all 4 categories and rejects out-of-scope categories', () => {
    const validCases = [
      {
        categories: ['Water Outage'],
        details: 'No running water on Rua das Flores since 6am.',
      },
      {
        categories: ['Low Water Pressure'],
        details: 'Water is barely trickling from the kitchen tap.',
      },
      {
        categories: ['Water Quality'],
        details: 'Water came out brown and smells strongly of chlorine.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'Air keeps sputtering out of our water pipes every morning.',
      },
      {
        categories: ['Water Outage', 'Water Quality'],
        details: '', // pictogram-only submission without text details
      },
    ];

    for (const payload of validCases) {
      const res = parseAndValidateComplaintPayload(payload);
      assert.equal(res.ok, true, `Expected valid payload to pass: ${JSON.stringify(payload)}`);
    }

    const invalidCategoryCases = [
      { categories: ['Sidewalk Repair'], details: 'Cracked pavement' },
      { categories: ['Electricity'], details: 'Power is out' },
      { categories: ['Water Billing & Metering'], details: 'High bill' },
      { categories: ['Sewage & Wastewater'], details: 'Manhole overflowing' },
      { categories: ['Water Leaks & Burst Pipes'], details: 'Pipe leak' },
      { categories: ['Water Customer Service'], details: 'Wait time' },
      { categories: [], details: 'No water' },
    ];

    for (const payload of invalidCategoryCases) {
      const res = parseAndValidateComplaintPayload(payload);
      assert.equal(res.ok, false);
      assert.equal(res.status, 422);
      assert.equal(res.discarded, true);
      assert.equal(res.code, 'OUT_OF_SCOPE_REPORT');
      assert.deepEqual(res.allowedCategories, ALLOWED_CATEGORY_LIST);
      assert.match(res.error, /Water Outage/);
      assert.match(res.error, /Low Water Pressure/);
      assert.match(res.error, /Water Quality/);
      assert.match(res.error, /Other Water Issue/);
    }
  });

  it('discards out-of-scope details even when a valid category is selected', () => {
    const offTopicCases = [
      {
        categories: ['Other Water Issue'],
        details: 'Huge pothole on the sidewalk near the bus stop.',
      },
      {
        categories: ['Water Outage'],
        details: 'Our electricity and Wi-Fi have been down since noon.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'Garbage truck missed trash pickup on our block again.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'My neighbor is playing loud music at midnight.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'My water bill was overcharged this month, invoice error.',
      },
      {
        categories: ['Other Water Issue'],
        details: 'Best chocolate cake recipe for a birthday party.',
      },
    ];

    for (const payload of offTopicCases) {
      const res = validateSubmissionScope(payload);
      assert.equal(res.ok, false, `Expected off-topic report to be discarded: ${payload.details}`);
      assert.equal(res.discarded, true);
      assert.equal(res.status, 422);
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
      {
        transcript: 'Testing one two three hello world.',
        language: 'en',
      },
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

  it('discards out-of-scope records during community report processing', async () => {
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

describe('HTTP integration tests: end-to-end submission, voice decoding, and report processing', () => {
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

      assert.equal(res.status, 201, `Expected 201 for ${JSON.stringify(sub)}, got ${res.status}: ${JSON.stringify(body)}`);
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

  it('discards out-of-scope reports on POST /api/complaints and NEVER persists them to the database', async () => {
    db.reset();

    const rejectedSubmissions = [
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

      assert.equal(res.status, 422, `Expected 422 for out-of-scope report: ${JSON.stringify(sub)}`);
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
        transcript: 'There is a pothole in the road and garbage was not collected.',
        language: 'en',
      }),
    });
    const badBody = await badRes.json();
    assert.equal(badRes.status, 422);
    assert.equal(badBody.discarded, true);
    assert.equal(badBody.code, 'OUT_OF_SCOPE_REPORT');
    assert.deepEqual(badBody.allowedCategories, ALLOWED_CATEGORY_LIST);
    assert.match(badBody.error, /automatically discarded/i);
  });

  it('excludes any legacy out-of-scope DB documents during POST /api/reports/summary processing', async () => {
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
