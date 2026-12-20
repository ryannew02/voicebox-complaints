/**
 * Strict 4-category classification and scope enforcement for OndaClara.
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

const LOCALIZED_CATEGORY_LISTS = {
  en: 'Water Outage, Low Water Pressure, Water Quality, or Other Water Issue',
  pt: 'Falta de Água, Baixa Pressão de Água, Qualidade da Água ou Outro Problema Hídrico',
  es: 'Corte de Agua, Baja Presión de Agua, Calidad del Agua u Otro Problema de Agua',
};

export function formatOutOfScopeMessage(language = 'en') {
  const lang = language === 'pt' || language === 'es' ? language : 'en';
  const list = LOCALIZED_CATEGORY_LISTS[lang];

  if (lang === 'pt') {
    return `Este relato foi descartado automaticamente porque não corresponde a nenhuma das 4 categorias aceitas (${list}). Envie apenas problemas relacionados à água dentro dessas 4 categorias.`;
  }
  if (lang === 'es') {
    return `Este reporte fue descartado automáticamente porque no coincide con ninguna de las 4 categorías aceptadas (${list}). Envía únicamente problemas relacionados con el agua dentro de estas 4 categorías.`;
  }
  return `This report was automatically discarded because it does not match one of the 4 supported categories (${list}). Only water-related reports fitting these 4 categories are accepted.`;
}

export function stripDiacritics(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Specific keyword/phrase rules for the 3 concrete water categories (EN, PT, ES)
export const SPECIFIC_CATEGORY_RULES = [
  {
    category: 'Water Outage',
    patterns: [
      /\bno\s+(running\s+)?water\b/i,
      /\bwater\s+(is\s+)?(out|off|shut\s*off|cut\s*off|stopped|gone)\b/i,
      /\bwater\s+outage\b/i,
      /\boutage\b[^.!?]{0,20}\bwater\b/i,
      /\bshut\s*off\b[^.!?]{0,20}\bwater\b/i,
      /\bwater\b[^.!?]{0,20}\bshut\s*off\b/i,
      /\bdry\s+taps?\b/i,
      /\btaps?\s+(are|is)\s+dry\b/i,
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
    patterns: [
      /\blow\s+(water\s+)?pressure\b/i,
      /\bpressure\b[^.!?]{0,28}\b(drop|dropped|weak|low)\b/i,
      /\bweak\s+(water|flow|stream)\b/i,
      /\btrickl(e|ing|es)\b/i,
      /\bbarely\s+(coming\s+out|any\s+water)\b/i,
      /\bbaixa\s+pressao\b/i,
      /\bpressao\b[^.!?]{0,28}\b(fraca|baixa|caiu)\b/i,
      /\bagua\b[^.!?]{0,18}\b(fraca|pingando)\b/i,
      /\bcaixa\s+d['’]?\s*agua\b[^.!?]{0,28}\b(nao\s+enche|vazia|baixa)\b/i,
      /\bbaja\s+presion\b/i,
      /\bpoca\s+presion\b/i,
      /\bpresion\b[^.!?]{0,28}\b(baja|debil)\b/i,
      /\bsale\s+poca\s+agua\b/i,
    ],
  },
  {
    category: 'Water Quality',
    patterns: [
      /\b(brown|dirty|muddy|yellow|murky|cloudy|rusty|contaminated|smelly|foul|bad|clean|clear|milky)\s+water\b/i,
      /\bwater\b[^.!?]{0,22}\b(quality|smells?|stinks?|tastes?|brown|dirty|muddy|yellow|cloudy|murky|rusty|contaminated|milky)\b/i,
      /\b(chlorine|sediment|rust|odor|taste|discolor|turbid)/i,
      /\bqualidade\s+da\s+agua\b/i,
      /\bagua\b[^.!?]{0,20}\b(suja|marrom|barrenta|amarela|escura|turva|contaminada|com\s+cheiro|com\s+gosto|fedida|limpa|clara)\b/i,
      /\b(cheiro\s+forte|gosto\s+estranho|barro|cloro|ferrugem|turbidez)\b/i,
      /\bcalidad\s+del\s+agua\b/i,
      /\bagua\b[^.!?]{0,20}\b(sucia|marron|turbia|amarilla|contaminada|con\s+mal\s+olor|con\s+mal\s+sabor|limpia|clara)\b/i,
      /\b(mal\s+olor|mal\s+sabor|sedimentos|cloro|oxido)\b/i,
    ],
  },
];

// Genuine water-supply signals supporting "Other Water Issue" (when none of the 3 specific categories match)
const OTHER_WATER_SIGNAL_PATTERNS = [
  /\bwater\s+(supply|service|mains?|lines?|pipes?|tanks?|taps?|faucets?|valves?|systems?|schedules?|issues?|problems?|network|rationing|delivery|storage|cisterns?|reservoirs?)\b/i,
  /\b(drinking|tap|potable|running|boil)\s+water\b/i,
  /\b(faucets?|taps?|hydrants?|waterworks|cisterns?|reservoirs?)\b/i,
  /\bair\s+in\s+(the\s+)?(pipes?|taps?|faucets?|water\s+lines?)\b/i,
  /\bintermittent\s+water\b/i,
  /\b(torneiras?|caixa\s+d['’]?\s*agua|hidrantes?|abastecimento|rodizio\s+de\s+agua|cisternas?|reservatorios?|registro\s+de\s+agua|cavaletes?)\b/i,
  /\b(agua\s+potavel|rede\s+de\s+agua|canos?\s+de\s+agua|encanamento\s+de\s+agua|fornecimento\s+de\s+agua|ar\s+nos?\s+canos?|problemas?\s+(de|na|com\s+a)\s+agua)\b/i,
  /\b(grifos?|llaves?\s+de\s+agua|canillas?|suministro\s+de\s+agua|tuberias?\s+de\s+agua|tanques?\s+de\s+agua|tinacos?|agua\s+potable|aire\s+en\s+las\s+tuberias|problemas?\s+(de|del|con\s+el)\s+agua)\b/i,
  /\b(shower|sink|chuveiro|pia|ducha|fregadero)\b[^.!?]{0,28}\b(water|agua)\b/i,
  /\b(water|agua)\b[^.!?]{0,28}\b(shower|sink|chuveiro|pia|ducha|fregadero|pipes?|canos?|tuberias?|taps?|torneiras?|grifos?)\b/i,
];

// Explicit out-of-scope non-water municipal/general topics AND removed categories
const OUT_OF_SCOPE_NON_WATER_PATTERNS = [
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
  // Noise / neighbors / pets / crime / parks / spam
  /\b(loud\s+music|noise\s+complaint|barking\s+dog|neighbor['’]?s?\s+party|park\s+bench|tall\s+grass|buy\s+crypto|promo\s+code|casino)\b/i,
  /\b(som\s+alto|barulho\s+de\s+vizinho|cachorro\s+latindo|banco\s+da\s+praca|mato\s+alto)\b/i,
  /\b(musica\s+alta|ruido\s+de\s+vecinos|perro\s+ladrando)\b/i,
];

// Removed categories (Billing/Metering, Customer Service, Sewage/Wastewater)
// Rejected when they appear WITHOUT any valid water outage/pressure/quality/supply symptom.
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
 * match our 4 supported water categories. Returns { ok: false, discarded: true, ... }
 * if out-of-scope so the backend rejects and never persists it.
 */
export function validateSubmissionScope({
  categories,
  details = '',
  language = 'en',
}) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return {
      ok: false,
      status: 422,
      discarded: true,
      code: 'OUT_OF_SCOPE_REPORT',
      allowedCategories: ALLOWED_CATEGORY_LIST,
      error: formatOutOfScopeMessage(language),
    };
  }

  for (const cat of categories) {
    if (typeof cat !== 'string' || !ALLOWED_CATEGORIES.has(cat)) {
      return {
        ok: false,
        status: 422,
        discarded: true,
        code: 'OUT_OF_SCOPE_REPORT',
        allowedCategories: ALLOWED_CATEGORY_LIST,
        error: formatOutOfScopeMessage(language),
      };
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
  const hasAnyWaterSignal = specific.length > 0 || otherWater;
  const nonWater = hasOutOfScopeNonWaterSignal(asciiFolded);
  const removedCategory = hasRemovedCategorySignal(asciiFolded);

  // Explicit non-water or removed-category text with zero core water signals -> discard
  if ((nonWater || removedCategory) && specific.length === 0) {
    // Allow if the user described a genuine water-supply issue alongside a non-removed note,
    // but always discard pure billing/sewage/customer-service or pure non-water complaints.
    if (removedCategory || !otherWater) {
      return {
        ok: false,
        status: 422,
        discarded: true,
        code: 'OUT_OF_SCOPE_REPORT',
        allowedCategories: ALLOWED_CATEGORY_LIST,
        error: formatOutOfScopeMessage(language),
      };
    }
  }

  // When ONLY "Other Water Issue" is chosen and the user wrote descriptive text,
  // verify the description actually relates to a water issue rather than arbitrary off-topic text.
  const onlyOtherWater =
    categories.length === 1 && categories[0] === 'Other Water Issue';
  if (onlyOtherWater && !hasAnyWaterSignal) {
    return {
      ok: false,
      status: 422,
      discarded: true,
      code: 'OUT_OF_SCOPE_REPORT',
      allowedCategories: ALLOWED_CATEGORY_LIST,
      error: formatOutOfScopeMessage(language),
    };
  }

  return { ok: true };
}

/**
 * Filters a list of stored/incoming complaint records for report processing,
 * automatically discarding any record not matching the 4 supported categories.
 */
export function filterInScopeComplaints(complaints) {
  if (!Array.isArray(complaints)) return [];
  const accepted = [];

  for (const item of complaints) {
    if (!item || typeof item !== 'object') continue;
    const rawCats = Array.isArray(item.categories)
      ? item.categories
      : typeof item.category === 'string'
        ? [item.category]
        : [];

    const validCats = Array.from(
      new Set(
        rawCats.filter(
          (c) => typeof c === 'string' && ALLOWED_CATEGORIES.has(c.trim())
        ).map((c) => c.trim())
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
