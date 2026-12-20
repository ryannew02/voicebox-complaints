/**
 * Strict 4-category classification and allowlist-first scope enforcement for OndaClara.
 * Any incoming report or voice transcript not fitting one of the 4 supported
 * water categories is automatically discarded before persistence or reporting.
 */

export const ALLOWED_CATEGORY_LIST = Object.freeze([
  'Water Outage',
  'Low Water Pressure',
  'Water Quality',
  'Other Water Issue',
]);

export const ALLOWED_CATEGORIES = new Set(ALLOWED_CATEGORY_LIST);

export const REPORT_RETENTION_DAYS = 30;
export const REPORT_RETENTION_MS =
  REPORT_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function resolveTimestampMs(value) {
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && value.trim()) {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  if (value && typeof value === 'object') {
    if (typeof value.toMillis === 'function') {
      const ms = value.toMillis();
      return Number.isFinite(ms) ? ms : null;
    }
    if (typeof value.toDate === 'function') {
      const dt = value.toDate();
      const ms = dt instanceof Date ? dt.getTime() : NaN;
      return Number.isFinite(ms) ? ms : null;
    }
    if (typeof value.seconds === 'number') {
      const nanos =
        typeof value.nanoseconds === 'number' ? value.nanoseconds : 0;
      const ms = value.seconds * 1000 + Math.floor(nanos / 1e6);
      return Number.isFinite(ms) ? ms : null;
    }
  }
  return null;
}

export function getRetentionCutoffMs(nowMs = Date.now()) {
  return nowMs - REPORT_RETENTION_MS;
}

export function isComplaintWithinRetention(item, nowMs = Date.now()) {
  if (!item || typeof item !== 'object') return false;

  const createdAtMs = resolveTimestampMs(item.createdAt);
  if (createdAtMs === null || createdAtMs < getRetentionCutoffMs(nowMs)) {
    return false;
  }

  if (item.expiresAt !== undefined && item.expiresAt !== null) {
    const expiresAtMs = resolveTimestampMs(item.expiresAt);
    if (expiresAtMs === null || expiresAtMs <= nowMs) {
      return false;
    }
  }

  return true;
}

export function formatOutOfScopeMessage(language = 'en') {
  const lang = language === 'pt' || language === 'es' ? language : 'en';

  if (lang === 'pt') {
    return 'A OndaClara é apenas para problemas relacionados à água. Por favor, envie um relato sobre um problema de água.';
  }
  if (lang === 'es') {
    return 'OndaClara es solo para problemas relacionados con el agua. Por favor, envía un reporte sobre un problema de agua.';
  }
  return 'OndaClara is only for water-related issues. Please share a report about a water problem.';
}

export function stripDiacritics(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Exclusions that prevent non-water uses of "pressure" (blood/tire/air/peer pressure)
// from false-matching Low Water Pressure.
const NON_WATER_PRESSURE_EXCLUSIONS = [
  /\b(blood|tire|tyre|air|barometric|atmospheric|peer|work|exam|school|social)\s+pressure\b/i,
  /\bpressao\s+(arterial|sanguinea|do\s+pneu|dos\s+pneus|atmosferica|no\s+trabalho|psicologica)\b/i,
  /\bpresion\s+(arterial|sanguinea|de\s+llantas?|de\s+neumaticos?|atmosferica|social)\b/i,
];

// Specific keyword/phrase rules for the 3 concrete water categories (EN, PT, ES)
export const SPECIFIC_CATEGORY_RULES = [
  {
    category: 'Water Outage',
    patterns: [
      /\bno\s+(running\s+|tap\s+|drinking\s+)?water\b/i,
      /\bwater\b[^.!?]{0,24}\b(is\s+)?(out|off|shut\s*off|cut\s*off|stopped|gone|unavailable)\b/i,
      /\b(shut\s*off|cut\s*off)\b[^.!?]{0,20}\bwater\b/i,
      /\bwater\s+outage\b/i,
      /\boutage\b[^.!?]{0,20}\bwater\b/i,
      /\bdry\s+(taps?|faucets?|pipes?)\b/i,
      /\b(taps?|faucets?)\s+(are|is)\s+dry\b/i,
      /\bsem\s+agua\b/i,
      /\bfalta\s+de\s+agua\b/i,
      /\bfaltando\s+agua\b/i,
      /\bacabou\s+a\s+agua\b/i,
      /\btorneiras?\s+secas?\b/i,
      /\bcort(aram|e)\s+(a|de)\s+agua\b/i,
      /\babastecimento\s+(de\s+agua\s+)?(interrompido|cortado|parado|suspenso)\b/i,
      /\bsin\s+agua\b/i,
      /\bno\s+hay\s+agua\b/i,
      /\bcorte\s+de\s+agua\b/i,
      /\bcortaron\s+el\s+agua\b/i,
      /\bse\s+fue\s+el\s+agua\b/i,
      /\bgrifos?\s+secos?\b/i,
    ],
  },
  {
    category: 'Low Water Pressure',
    excludeIf: NON_WATER_PRESSURE_EXCLUSIONS,
    patterns: [
      /\blow\s+(water\s+)?pressure\b/i,
      /\b(weak|no|zero)\s+(water\s+)?pressure\b/i,
      /\bpressure\b[^.!?]{0,28}\b(drop|dropped|weak|low|barely)\b/i,
      /\bweak\s+(water|flow|stream)\b/i,
      /\btrickl(e|ing|es)\b/i,
      /\bbarely\s+(coming\s+out|any\s+water)\b/i,
      /\bbaixa\s+pressao\b/i,
      /\bpressao\b[^.!?]{0,28}\b(fraca|baixa|caiu|zero|nenhuma)\b/i,
      /\bagua\b[^.!?]{0,18}\b(fraca|pingando)\b/i,
      /\btorneiras?\b[^.!?]{0,18}\bpingando\b/i,
      /\bcaixa\s+d['’]?\s*agua\b[^.!?]{0,28}\b(nao\s+enche|vazia|baixa|sem\s+pressao)\b/i,
      /\bbaja\s+presion\b/i,
      /\bpoca\s+presion\b/i,
      /\bpresion\b[^.!?]{0,28}\b(baja|debil|cayo)\b/i,
      /\bsale\s+poca\s+agua\b/i,
    ],
  },
  {
    category: 'Water Quality',
    patterns: [
      /\b(brown|dirty|muddy|yellow|murky|cloudy|rusty|contaminated|smelly|foul|bad|clean|clear|milky|discolored|metallic)\s+(tap\s+|drinking\s+)?water\b/i,
      /\bwater\b[^.!?]{0,28}\b(quality|smells?|stinks?|tastes?|brown|dirty|muddy|yellow|cloudy|murky|rusty|contaminated|milky|discolored|sediment|chlorine|rust|odor|metallic|particles|debris|foam)\b/i,
      /\b(tap|faucet|pipe|shower|sink)\b[^.!?]{0,28}\b(brown|dirty|muddy|yellow|murky|cloudy|rusty|smells?|odor|sediment|chlorine|discolored)\b/i,
      /\b(chlorine|sediments?|turbid|turbidity)\b/i,
      /\bqualidade\s+da\s+agua\b/i,
      /\bagua\b[^.!?]{0,24}\b(suja|marrom|barrenta|amarela|escura|turva|contaminada|com\s+cheiro|com\s+gosto|cheiro\s+forte|gosto\s+estranho|fedida|limpa|clara|barro|cloro|ferrugem|sedimentos|espuma)\b/i,
      /\b(torneiras?|chuveiro|pia|caixa\s+d['’]?\s*agua)\b[^.!?]{0,24}\b(suja|marrom|barrenta|amarela|turva|cheiro|gosto|ferrugem)\b/i,
      /\b(cloro|turbidez|sedimentos)\b/i,
      /\bcalidad\s+del\s+agua\b/i,
      /\bagua\b[^.!?]{0,24}\b(sucia|marron|turbia|amarilla|contaminada|con\s+mal\s+olor|con\s+mal\s+sabor|mal\s+olor|mal\s+sabor|limpia|clara|sedimentos|cloro|oxido|espuma)\b/i,
      /\b(grifos?|ducha|canillas?|llave)\b[^.!?]{0,24}\b(sucia|marron|turbia|amarilla|mal\s+olor|mal\s+sabor|oxido)\b/i,
    ],
  },
];

// Genuine water-supply signals supporting "Other Water Issue" or general water relevance
const OTHER_WATER_SIGNAL_PATTERNS = [
  /\bwater\s+(supply|service|mains?|lines?|pipes?|tanks?|taps?|faucets?|valves?|systems?|schedules?|issues?|problems?|network|rationing|delivery|storage|cisterns?|reservoirs?|flow|pressure|outage|quality|utility|company)\b/i,
  /\b(drinking|tap|potable|running|boil|boiling|clean|clear|community|public)\s+water\b/i,
  /\b(faucets?|taps?|hydrants?|waterworks|cisterns?|reservoirs?|sabesp)\b/i,
  /\bair\s+in\s+(the\s+)?(pipes?|taps?|faucets?|water\s+lines?)\b/i,
  /\bintermittent\s+water\b/i,
  /\b(torneiras?|caixa\s+d['’]?\s*agua|hidrantes?|abastecimento(\s+de\s+agua)?|rodizio\s+de\s+agua|cisternas?|reservatorios?|registro\s+de\s+agua|cavaletes?)\b/i,
  /\b(agua\s+potavel|rede\s+de\s+agua|canos?\s+de\s+agua|encanamento\s+de\s+agua|fornecimento\s+de\s+agua|ar\s+nos?\s+canos?|problemas?\s+(de|na|com\s+a)\s+agua)\b/i,
  /\b(grifos?|llaves?\s+de\s+agua|canillas?|suministro\s+de\s+agua|tuberias?\s+de\s+agua|tanques?\s+de\s+agua|tinacos?|agua\s+potable|aire\s+en\s+las\s+tuberias|problemas?\s+(de|del|con\s+el)\s+agua)\b/i,
  /\b(shower|sink|chuveiro|pia|ducha|fregadero)\b[^.!?]{0,28}\b(water|agua|flow|pressure|pressao|presion|dry|trickl|pingando)\b/i,
  /\b(water|agua)\b[^.!?]{0,28}\b(shower|sink|chuveiro|pia|ducha|fregadero|pipes?|canos?|tuberias?|taps?|torneiras?|grifos?|bathe|banho|bano|dishes|louca|platos|laundry|roupa)\b/i,
];

// Strictly pure duration-only notes (e.g. "Since yesterday", "3 days", "Desde ontem")
// allowed ONLY when paired with one of the 3 specific water categories.
const PURE_DURATION_ONLY_PATTERNS = [
  /^(since|for|past|last|over)\s+(\d+\s*(m|min|mins|minutes?|h|hr|hrs|hours?|d|days?|w|weeks?)|yesterday|today|this\s+(morning|afternoon|evening)|last\s+night|\d{1,2}(:\d{2})?\s*(am|pm)?)\.?$/i,
  /^\d+\s*(min|mins|minutes?|h|hr|hrs|hours?|d|days?|weeks?|horas?|dias?|semanas?)\.?$/i,
  /^(desde|ha|por)\s+(\d+\s*(min|minutos?|h|horas?|d|dias?|semanas?)|ontem|hoje|ayer|hoy|esta\s+(manha|tarde|noite|manana|noche)|ontem\s+a\s+noite|anoche|\d{1,2}(:\d{2}|h)?)\.?$/i,
  /^hace\s+\d+\s*(minutos?|horas?|dias?|semanas?)\.?$/i,
];

// Explicit out-of-scope non-water municipal/general topics
const OUT_OF_SCOPE_NON_WATER_PATTERNS = [
  ...NON_WATER_PRESSURE_EXCLUSIONS,
  // Electricity / power / streetlights
  /\b(electricity|electric\s+power|power\s+outage|power\s+grid|blackout|street\s*lights?|street\s+lamp|transformer)\b/i,
  /\b(energia\s+eletrica|falta\s+de\s+luz|sem\s+luz|poste\s+de\s+luz|iluminacao\s+publica|apagao|enel)\b/i,
  /\b(electricidad|sin\s+luz|corte\s+de\s+luz|apagon|alumbrado\s+publico)\b/i,
  // Sidewalks / roads / potholes / traffic / transit
  /\b(potholes?|sidewalks?|pavements?|asphalt|traffic\s+lights?|crosswalk|bus\s+stop|subway|metro\s+delay|parking\s+ticket)\b/i,
  /\b(buraco\s+na\s+rua|buracos|calcadas?|asfalto|semaforo|farol\s+quebrado|ponto\s+de\s+onibus|transito)\b/i,
  /\b(baches?|aceras?|banquetas?|semaforo|parada\s+de\s+autobus|transporte\s+publico)\b/i,
  // Trash / garbage / recycling
  /\b(garbage|trash|rubbish|litter|waste\s+pickup|recycling\s+pickup|dumpster)\b/i,
  /\b(coleta\s+de\s+lixo|lixo\s+acumulado|caminhao\s+de\s+lixo|entulho)\b/i,
  /\b(basura|recoleccion\s+de\s+basura|camion\s+de\s+basura)\b/i,
  // Internet / telecom / cable
  /\b(wi-?fi|broadband|fiber\s+internet|internet\s+(is\s+)?(down|out|slow)|cell\s+signal|mobile\s+carrier|cable\s+tv)\b/i,
  /\b(internet\s+(caiu|lenta|fora)|sinal\s+de\s+celular|fibra\s+otica|tv\s+a\s+cabo)\b/i,
  /\b(internet\s+(caido|lento)|senal\s+de\s+celular|telefonia)\b/i,
  // Air quality / weather / noise / parks / spam
  /\b(air\s+quality|loud\s+music|noise\s+complaint|barking\s+dog|neighbor['’]?s?\s+party|park\s+bench|tall\s+grass|buy\s+crypto|promo\s+code|casino)\b/i,
  /\b(qualidade\s+do\s+ar|som\s+alto|barulho\s+de\s+vizinho|cachorro\s+latindo|banco\s+da\s+praca|mato\s+alto)\b/i,
  /\b(calidad\s+del\s+aire|musica\s+alta|ruido\s+de\s+vecinos|perro\s+ladrando)\b/i,
];

// Removed categories (Billing/Metering, Customer Service, Sewage/Wastewater)
// Rejected when they appear WITHOUT any valid water outage/pressure/quality symptom.
const REMOVED_CATEGORY_PATTERNS = [
  /\b(water\s+bill|billing\s+(error|dispute|issue)|overcharged|invoice|water\s+tariff|meter\s+reading)\b/i,
  /\b(conta\s+de\s+agua|fatura\s+(de\s+agua|alta|cara)|boleto|cobranca\s+indevida|hidrometro)\b/i,
  /\b(factura\s+de\s+agua|recibo\s+de\s+agua|cobro\s+excesivo|medidor\s+de\s+agua)\b/i,
  /\b(customer\s+service|call\s+center|rude\s+agent|on\s+hold|support\s+ticket)\b/i,
  /\b(atendimento\s+ao\s+cliente|central\s+de\s+atendimento|sac\s+nao\s+atende)\b/i,
  /\b(atencion\s+al\s+cliente|centro\s+de\s+llamadas)\b/i,
  /\b(sewage|sewer|wastewater|manhole|septic\s+tank|raw\s+sewage)\b/i,
  /\b(esgoto|bueiro|fossa\s+septica|agua\s+de\s+esgoto)\b/i,
  /\b(alcantarilla|aguas\s+negras|desague|cloaca)\b/i,
];

function matchSpecificCategories(asciiFolded) {
  const matched = [];
  for (const rule of SPECIFIC_CATEGORY_RULES) {
    if (
      Array.isArray(rule.excludeIf) &&
      rule.excludeIf.some((re) => re.test(asciiFolded))
    ) {
      continue;
    }
    if (rule.patterns.some((re) => re.test(asciiFolded))) {
      matched.push(rule.category);
    }
  }
  return matched;
}

function hasOtherWaterSignal(asciiFolded) {
  return OTHER_WATER_SIGNAL_PATTERNS.some((re) => re.test(asciiFolded));
}

function hasOutOfScopeNonWaterSignal(asciiFolded) {
  return OUT_OF_SCOPE_NON_WATER_PATTERNS.some((re) => re.test(asciiFolded));
}

function hasRemovedCategorySignal(asciiFolded) {
  return REMOVED_CATEGORY_PATTERNS.some((re) => re.test(asciiFolded));
}

function isPureDurationOnly(asciiFolded) {
  const trimmed = asciiFolded.trim();
  return PURE_DURATION_ONLY_PATTERNS.some((re) => re.test(trimmed));
}

function buildDiscardedPayload(language) {
  return {
    ok: false,
    status: 422,
    discarded: true,
    code: 'OUT_OF_SCOPE_REPORT',
    allowedCategories: ALLOWED_CATEGORY_LIST,
    error: formatOutOfScopeMessage(language),
  };
}

/**
 * Classifies a voice transcript strictly into the 4 supported categories.
 * Returns { inScope: false, categories: [], reason } if unrelated so it is discarded.
 */
export function classifyWaterTranscript(transcript) {
  const asciiFolded = stripDiacritics(transcript).trim();
  if (!asciiFolded) {
    return { inScope: false, categories: [], reason: 'empty_transcript' };
  }

  const specific = matchSpecificCategories(asciiFolded);
  if (specific.length > 0) {
    return { inScope: true, categories: specific, reason: 'matched_specific' };
  }

  // Reject removed categories (billing/sewage/customer-service) when no core water symptom matched
  if (hasRemovedCategorySignal(asciiFolded)) {
    return {
      inScope: false,
      categories: [],
      reason: 'removed_category_out_of_scope',
    };
  }

  const otherWater = hasOtherWaterSignal(asciiFolded);
  const nonWater = hasOutOfScopeNonWaterSignal(asciiFolded);

  if (otherWater && !nonWater) {
    return {
      inScope: true,
      categories: ['Other Water Issue'],
      reason: 'matched_other_water',
    };
  }

  if (nonWater) {
    return {
      inScope: false,
      categories: [],
      reason: 'non_water_out_of_scope',
    };
  }

  return {
    inScope: false,
    categories: [],
    reason: 'no_supported_category_match',
  };
}

/**
 * Validates that a complaint submission's categories and optional text details
 * match our 4 supported water categories using an allowlist-first relevance check.
 * Any non-empty details text that does not clearly relate to a water issue
 * (or a strict duration-only note for a specific water category) is automatically
 * discarded and never persisted to Firestore.
 */
export function validateSubmissionScope({
  categories,
  details = '',
  language = 'en',
}) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return buildDiscardedPayload(language);
  }

  for (const cat of categories) {
    if (typeof cat !== 'string' || !ALLOWED_CATEGORIES.has(cat)) {
      return buildDiscardedPayload(language);
    }
  }

  const trimmedDetails = String(details || '').trim();
  if (!trimmedDetails) {
    // Low-literacy pictogram-only submissions with valid category selection are allowed
    return { ok: true };
  }

  const asciiFolded = stripDiacritics(trimmedDetails);
  const specific = matchSpecificCategories(asciiFolded);
  const otherWater = hasOtherWaterSignal(asciiFolded);
  const nonWater = hasOutOfScopeNonWaterSignal(asciiFolded);
  const removedCategory = hasRemovedCategorySignal(asciiFolded);

  // Reject removed categories (billing/customer-service/sewage) when no core water symptom is described
  if (removedCategory && specific.length === 0) {
    return buildDiscardedPayload(language);
  }

  // Reject explicit non-water topics when no water signal is described
  if (nonWater && specific.length === 0 && !otherWater) {
    return buildDiscardedPayload(language);
  }

  // Positive water relevance: accept whenever text describes a concrete water issue/supply symptom
  if (specific.length > 0 || (otherWater && !nonWater)) {
    return { ok: true };
  }

  // Allow strictly duration-only notes (e.g. "Since yesterday", "3 days", "Desde ontem")
  // ONLY when paired with one of the 3 specific water categories.
  const hasSpecificCategorySelected = categories.some(
    (c) => c !== 'Other Water Issue'
  );
  if (hasSpecificCategorySelected && isPureDurationOnly(asciiFolded)) {
    return { ok: true };
  }

  // Everything else (e.g. "child missed school", "my car broke down", "test 123",
  // "tire pressure is low", "air quality is bad") is out-of-scope -> discard!
  return buildDiscardedPayload(language);
}

/**
 * Filters a list of stored/incoming complaint records for report processing,
 * automatically discarding any record older than 30 days or not matching the
 * 4 supported categories.
 */
export function filterInScopeComplaints(
  complaints,
  { nowMs = Date.now() } = {}
) {
  if (!Array.isArray(complaints)) return [];
  const accepted = [];

  for (const item of complaints) {
    if (!item || typeof item !== 'object') continue;
    if (!isComplaintWithinRetention(item, nowMs)) {
      continue;
    }

    const rawCats = Array.isArray(item.categories)
      ? item.categories
      : typeof item.category === 'string'
        ? [item.category]
        : [];

    const validCats = Array.from(
      new Set(
        rawCats
          .filter(
            (c) => typeof c === 'string' && ALLOWED_CATEGORIES.has(c.trim())
          )
          .map((c) => c.trim())
      )
    );

    if (validCats.length === 0) {
      continue;
    }

    const details = typeof item.details === 'string' ? item.details : '';
    const scopeCheck = validateSubmissionScope({
      categories: validCats,
      details,
    });
    if (!scopeCheck.ok) {
      continue;
    }

    accepted.push({
      ...item,
      categories: validCats,
    });
  }

  return accepted;
}
