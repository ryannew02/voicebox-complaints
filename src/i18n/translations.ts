import { type ComplaintCategory, type SupportedLanguage } from '../types';

export const BRAND_NAME = 'OndaClara';
export const BRAND_MOTTO = 'Sua voz, Sua comunidade.';

export interface TranslationBundle {
  brandSub: string;
  nav: {
    submit: string;
    board: string;
    report: string;
    about: string;
    noLogin: string;
    languageLabel: string;
  };
  disclaimer: {
    badge: string;
    stripPrefix: string;
    stripStrong: string;
    footerBrand: string;
    footerText: string;
  };
  categories: Record<
    ComplaintCategory,
    { label: string; description: string }
  >;
  submit: {
    kicker: string;
    heading: string;
    lead: string;
    publishedTitle: string;
    publishedBodyPrefix: string;
    publishedBodySuffix: string;
    saveCodeTitle: string;
    saveCodeHint: string;
    copyCode: string;
    copied: string;
    viewBoardBtn: string;
    errorTitle: string;
    categoriesLabel: string;
    selectOnePlus: string;
    selectedCount: (n: number) => string;
    clearBtn: string;
    detailsLabel: string;
    optionalBadge: string;
    detailsPlaceholder: string;
    detailsHint: string;
    mediaLabel: string;
    filesCounter: (count: number, max: number, used: string, maxSize: string) => string;
    dropzonePreparing: string;
    dropzoneMaxReached: string;
    dropzonePrompt: string;
    dropzoneSub: (maxTotal: string) => string;
    chooseMediaBtn: string;
    photoBadge: string;
    videoBadge: string;
    anonymousCheckbox: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    uploadingMedia: string;
    validatingPublishing: string;
    submittingAsPrefix: string;
    submittingAsSuffix: string;
    anonymousLabel: string;
    communityMemberLabel: string;
    publishingBtn: string;
    submitBtn: string;
    howItWorksTitle: string;
    howItWorksItems: [
      { strong: string; text: string },
      { strong: string; text: string },
      { strong: string; text: string },
    ];
    browseAll: (count: number) => string;
    sideDisclaimerTitle: string;
    sideDisclaimerPrefix: string;
    sideDisclaimerStrong: string;
    sideDisclaimerSuffix: string;
    readMissionLink: string;
    errSelectCategory: string;
    errDetailsLength: (max: number) => string;
    errMediaLimit: (max: string) => string;
    errMediaProcessing: string;
  };
  board: {
    kicker: string;
    heading: string;
    lead: string;
    fileComplaintBtn: string;
    generateReportBtn: string;
    searchPlaceholder: string;
    searchAria: string;
    mediaOnlyBtn: string;
    sortNewest: string;
    sortOldest: string;
    allCategories: string;
    loadErrorTitle: string;
    actionErrorTitle: string;
    emptyTitle: string;
    emptyBody: string;
    emptyBtn: string;
    noMatchTitle: string;
    noMatchBody: (total: number) => string;
    resetFiltersBtn: string;
    showingMeta: (shown: number, total: number, catCount: number) => string;
    clearFiltersBtn: string;
    noDetailsPlaceholder: string;
    postedBy: string;
    attachmentsCount: (n: number) => string;
    deleteBtn: string;
    confirmDeleteBtn: string;
    removingBtn: string;
    cancelBtn: string;
    deleteWithCodeBtn: string;
    enterCodeLabel: string;
    verifyDeleteBtn: string;
    verifyingBtn: string;
    justNow: string;
  };
  report: {
    kicker: string;
    heading: string;
    lead: string;
    timeframeLabel: string;
    timeframeAll: string;
    timeframe30d: string;
    timeframe7d: string;
    generateBtn: string;
    generatingBtn: string;
    copyReportBtn: string;
    copiedReportBtn: string;
    printReportBtn: string;
    engineGemini: string;
    engineAnalytics: string;
    generatedAtLabel: string;
    statTotal: string;
    statTopIssue: string;
    statMedia: string;
    statWindow: string;
    noneYet: string;
    sectionRecipient: string;
    sectionExecutive: string;
    sectionBreakdown: string;
    sectionPriority: string;
    sectionObservations: string;
    sectionActions: string;
    sectionClosing: string;
    emptyStateTitle: string;
    emptyStateBody: string;
    emptyStateBtn: string;
    errorTitle: string;
  };
  about: {
    eyebrow: string;
    heroTitle: string;
    heroLead: string;
    reportIssueCta: string;
    viewReportsCta: (count: number) => string;
    generateSummaryCta: string;
    problemBadge: string;
    problemTitle: string;
    problemBody: string;
    problemList: string[];
    solutionBadge: string;
    solutionTitle: string;
    solutionBody: string;
    solutionList: Array<{ strong: string; text: string }>;
    pillars: Array<{ num: string; title: string; body: string }>;
    disclaimerBadge: string;
    disclaimerTitle: string;
    disclaimerBodyPrefix: string;
    disclaimerBodyStrong: string;
    disclaimerBodySuffix: string;
    disclaimerSub: string;
  };
  voice: {
    title: string;
    privacyBadge: string;
    subtitle: string;
    recordBtn: string;
    reRecordBtn: string;
    stopAndFillBtn: string;
    cancelBtn: string;
    decodingBtn: string;
    listeningLabel: string;
    listeningPlaceholder: string;
    decodingStatus: string;
    filledTitle: string;
    filledBody: (categories: string) => string;
    anonymityNote: string;
    unsupportedBrowser: string;
    errMicDenied: string;
    errNoSpeech: string;
    errRecordingFailed: string;
    errDecodeFailed: string;
  };
  pageTitles: {
    submit: string;
    board: string;
    report: string;
    about: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  en: {
    brandSub: BRAND_MOTTO,
    nav: {
      submit: 'Submit Complaint',
      board: 'Public Complaints',
      report: 'AI Report',
      about: 'About Us',
      noLogin: 'No login required',
      languageLabel: 'Language',
    },
    disclaimer: {
      badge: 'Independent',
      stripPrefix: 'OndaClara is a community-run water transparency platform and is ',
      stripStrong: 'not affiliated with or sponsored by SABESP or any government agency',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Disclaimer: OndaClara is an independent community initiative and is not affiliated with, endorsed by, or sponsored by SABESP or any municipal, state, or federal government agency.',
    },
    categories: {
      'Water Outage': {
        label: 'Water Outage',
        description: 'No running water, unscheduled shutoffs, or recurring cutoffs',
      },
      'Low Water Pressure': {
        label: 'Low Water Pressure',
        description: 'Weak flow, pressure drops, or inability to fill water tanks',
      },
      'Water Leaks & Burst Pipes': {
        label: 'Water Leaks & Burst Pipes',
        description: 'Burst water mains, street water leaks, or damaged water lines',
      },
      'Water Quality': {
        label: 'Water Quality',
        description: 'Muddy or discolored water, unusual odor, sediment, or taste',
      },
      'Sewage & Wastewater': {
        label: 'Sewage & Wastewater',
        description: 'Sewage backups, wastewater overflows, or sanitation odors',
      },
      'Water Billing & Metering': {
        label: 'Water Billing & Metering',
        description: 'Unexpected water bill spikes, meter errors, or disputed charges',
      },
      'Water Customer Service': {
        label: 'Water Customer Service',
        description: 'Unanswered water tickets, missed repairs, or poor support',
      },
      'Other Water Issue': {
        label: 'Other Water Issue',
        description: 'Any other drinking water or sanitation service concern',
      },
    },
    submit: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Report a water issue',
      lead: 'No account or login needed. Select every water category that applies, add optional details or photo/video proof, and publish straight to the OndaClara public ledger.',
      publishedTitle: 'Complaint published',
      publishedBodyPrefix: 'Your water report tagged ',
      publishedBodySuffix: ' is now live on the Public Complaints board.',
      saveCodeTitle: 'Save this code to delete your post later',
      saveCodeHint: 'Works from any device · Shown once only',
      copyCode: 'Copy code',
      copied: 'Copied!',
      viewBoardBtn: 'View Public Complaints',
      errorTitle: 'Unable to submit',
      categoriesLabel: 'Water Categories',
      selectOnePlus: 'Select 1+',
      selectedCount: (n) => `${n} selected`,
      clearBtn: 'Clear',
      detailsLabel: 'Additional details',
      optionalBadge: 'Optional',
      detailsPlaceholder:
        'Share neighborhood or street name, when the water issue started, how long it has lasted, or any extra context...',
      detailsHint:
        'Avoid sharing private passwords, personal IDs, emails, or full phone numbers on the public board.',
      mediaLabel: 'Photos & Videos',
      filesCounter: (count, max, used, maxSize) =>
        `${count}/${max} files · ${used}/${maxSize}`,
      dropzonePreparing: 'Preparing your media...',
      dropzoneMaxReached: 'Maximum 4 attachments reached',
      dropzonePrompt: 'Drag & drop water photos or videos here, or browse files',
      dropzoneSub: (maxTotal) =>
        `JPG, PNG, WebP, GIF photos (auto-optimized) · MP4, WebM, MOV videos · Max ${maxTotal} total per post`,
      chooseMediaBtn: 'Choose Photos or Videos',
      photoBadge: 'Photo',
      videoBadge: 'Video',
      anonymousCheckbox: 'Post anonymously on the public board',
      displayNameLabel: 'Public display name',
      displayNamePlaceholder: 'Name or initials shown next to your complaint',
      uploadingMedia: 'Uploading complaint & media...',
      validatingPublishing: 'Validating and publishing...',
      submittingAsPrefix: 'Submitting as ',
      submittingAsSuffix:
        '. No login required — you will get a one-time deletion code after posting.',
      anonymousLabel: 'Anonymous',
      communityMemberLabel: 'Community Member',
      publishingBtn: 'Publishing...',
      submitBtn: 'Submit Complaint',
      howItWorksTitle: 'How OndaClara works',
      howItWorksItems: [
        {
          strong: 'Zero sign-in:',
          text: 'Report water outages, leaks, or quality issues immediately without an account.',
        },
        {
          strong: 'Private by design:',
          text: 'No user IDs are exposed on public posts, so anonymous reports cannot be correlated.',
        },
        {
          strong: 'Collective impact:',
          text: 'Every report feeds into OndaClara’s AI Community Report for government and SABESP officials.',
        },
      ],
      browseAll: (count) =>
        `Browse all ${count} ${count === 1 ? 'complaint' : 'complaints'} →`,
      sideDisclaimerTitle: 'Independent Water Platform',
      sideDisclaimerPrefix: 'OndaClara is ',
      sideDisclaimerStrong: 'not sponsored by or affiliated with SABESP',
      sideDisclaimerSuffix:
        ' or any government agency. For urgent water emergencies, also report directly to official utility channels.',
      readMissionLink: 'Read our mission →',
      errSelectCategory: 'Please select at least one water category that describes your issue.',
      errDetailsLength: (max) => `Additional details must be ${max} characters or fewer.`,
      errMediaLimit: (max) => `Total media size exceeds the ${max} limit per post.`,
      errMediaProcessing: 'Please wait while your selected photos or videos finish preparing.',
    },
    board: {
      kicker: 'Open Water Ledger · Sua voz, Sua comunidade.',
      heading: 'Public water complaints',
      lead: 'Browse resident-submitted water reports, filter across multiple water categories, inspect photo or video evidence, or generate an official community summary report.',
      fileComplaintBtn: 'Report Water Issue',
      generateReportBtn: 'AI Community Report',
      searchPlaceholder: 'Search by keyword, water category, neighborhood, or author...',
      searchAria: 'Search water complaints',
      mediaOnlyBtn: 'With photos/videos',
      sortNewest: 'Newest first',
      sortOldest: 'Oldest first',
      allCategories: 'All Water Categories',
      loadErrorTitle: 'Could not load complaints',
      actionErrorTitle: 'Action failed',
      emptyTitle: 'No water complaints yet',
      emptyBody:
        'Be the first to document a water issue in your neighborhood. Submitted reports with categories and photos or videos appear here immediately.',
      emptyBtn: 'Submit the First Report',
      noMatchTitle: 'No matching complaints',
      noMatchBody: (total) =>
        `No entries matched your selected water categories or search filter. Reset filters to view all ${total} reports.`,
      resetFiltersBtn: 'Reset Filters',
      showingMeta: (shown, total, catCount) =>
        `Showing ${shown} of ${total} ${total === 1 ? 'report' : 'reports'}${
          catCount > 0 ? ` · ${catCount} ${catCount === 1 ? 'category' : 'categories'} selected` : ''
        }`,
      clearFiltersBtn: 'Clear filters',
      noDetailsPlaceholder: 'No additional written details provided.',
      postedBy: 'Posted by',
      attachmentsCount: (n) => `${n} ${n === 1 ? 'attachment' : 'attachments'}`,
      deleteBtn: 'Delete',
      confirmDeleteBtn: 'Confirm delete',
      removingBtn: 'Removing...',
      cancelBtn: 'Cancel',
      deleteWithCodeBtn: 'Delete with code',
      enterCodeLabel: 'Enter one-time deletion code:',
      verifyDeleteBtn: 'Delete Post',
      verifyingBtn: 'Verifying...',
      justNow: 'Just now',
    },
    report: {
      kicker: 'AI Advocacy Summary · Sua voz, Sua comunidade.',
      heading: 'Resident Water Report for Government & SABESP',
      lead: 'Automatically synthesize all public water complaints into a clear, structured summary report written on behalf of affected residents—ready to share with SABESP, municipal authorities, or community leaders.',
      timeframeLabel: 'Timeframe',
      timeframeAll: 'All recorded reports',
      timeframe30d: 'Last 30 days',
      timeframe7d: 'Last 7 days',
      generateBtn: 'Generate AI Summary Report',
      generatingBtn: 'Synthesizing community report...',
      copyReportBtn: 'Copy Formal Report',
      copiedReportBtn: 'Report Copied!',
      printReportBtn: 'Print / Save PDF',
      engineGemini: 'AI-Generated Summary (Gemini)',
      engineAnalytics: 'OndaClara AI Civic Synthesis',
      generatedAtLabel: 'Generated',
      statTotal: 'Resident Reports',
      statTopIssue: 'Primary Issue',
      statMedia: 'Photo/Video Proof',
      statWindow: 'Reporting Window',
      noneYet: 'None yet',
      sectionRecipient: 'Addressed To',
      sectionExecutive: 'Executive Summary on Behalf of Residents',
      sectionBreakdown: 'Water Issue Breakdown',
      sectionPriority: 'Priority Public-Health & Service Concerns',
      sectionObservations: 'Key Resident Observations & Evidence',
      sectionActions: 'Requested Actions from SABESP & Public Authorities',
      sectionClosing: 'Closing Statement',
      emptyStateTitle: 'No complaints to summarize yet',
      emptyStateBody:
        'Once residents submit water reports, OndaClara will synthesize them here into a formal summary report for SABESP and government officials.',
      emptyStateBtn: 'Submit a Water Report',
      errorTitle: 'Could not generate report',
    },
    about: {
      eyebrow: 'About OndaClara',
      heroTitle: 'Sua voz, Sua comunidade.',
      heroLead:
        'OndaClara is an independent community water ledger built so residents can document water outages, leaks, water quality issues, and sanitation disruptions clearly, visually, and collectively.',
      reportIssueCta: 'Report a Water Issue',
      viewReportsCta: (count) =>
        `View ${count} ${count === 1 ? 'Public Report' : 'Public Reports'}`,
      generateSummaryCta: 'Open AI Community Report',
      problemBadge: 'The Problem',
      problemTitle: 'Water disruptions vanish inside closed service queues',
      problemBody:
        'When neighborhoods face water shutoffs, low pressure, burst pipes, discolored tap water, sewage overflows, or sudden water bill spikes, complaints usually disappear into private portals with zero public visibility.',
      problemList: [
        'Residents have no easy way to tell whether a water outage or pressure drop is isolated or affecting the whole neighborhood.',
        'Recurring water leaks, poor tap quality, and delayed repairs stay fragmented instead of forming a clear public record.',
        'Individual complaints are easy to overlook when there is no visual evidence or collective summary for public officials.',
      ],
      solutionBadge: 'Our Solution',
      solutionTitle: 'Transparent water tracking and collective resident reporting',
      solutionBody:
        'OndaClara turns everyday water complaints into a shared, searchable public record—and synthesizes them into a clear AI report on behalf of residents.',
      solutionList: [
        {
          strong: 'Water-focused multiselect reporting:',
          text: 'Tag every water issue that applies in seconds—no login required.',
        },
        {
          strong: 'Photo & video documentation:',
          text: 'Upload visual proof directly so murky water, leaks, and sewage overflows speak for themselves.',
        },
        {
          strong: 'AI report for SABESP & government:',
          text: 'Consolidate resident voices into an actionable, ready-to-share civic report.',
        },
      ],
      pillars: [
        {
          num: '01',
          title: 'Zero-Login Privacy',
          body: 'Post immediately without an account. Public posts never expose user IDs, and one-time deletion codes let you remove your report from any device.',
        },
        {
          num: '02',
          title: 'Multilingual Access',
          body: 'Available in English, Portuguese, and Spanish so every resident can report water issues and share community summaries effortlessly.',
        },
        {
          num: '03',
          title: 'Collective Resident Voice',
          body: 'Individual reports combine into an organized AI summary to help communities advocate clearly with SABESP and municipal authorities.',
        },
      ],
      disclaimerBadge: 'Independence Notice',
      disclaimerTitle: 'Not sponsored by SABESP or any government agency',
      disclaimerBodyPrefix: 'OndaClara is an independent community-driven platform. It is ',
      disclaimerBodyStrong:
        'not affiliated with, endorsed by, operated by, or sponsored by SABESP',
      disclaimerBodySuffix:
        ' (Companhia de Saneamento Básico do Estado de São Paulo) or any municipal, state, or federal government agency.',
      disclaimerSub:
        'Reports published on OndaClara create a public community record and do not automatically open an official utility ticket. For urgent water main breaks, contamination hazards, or emergencies, please also contact official utility and municipal channels directly.',
    },
    voice: {
      title: 'Speak your complaint',
      privacyBadge: 'Audio never saved',
      subtitle:
        'Describe your water problem aloud — OndaClara will pick the matching categories and draft the details for you.',
      recordBtn: 'Record Voice',
      reRecordBtn: 'Re-record Voice',
      stopAndFillBtn: 'Stop & Fill Form',
      cancelBtn: 'Cancel',
      decodingBtn: 'Decoding...',
      listeningLabel: 'Listening live...',
      listeningPlaceholder:
        'Speak naturally — e.g., “We have had no water and brown muddy water in our taps on Rua Augusta since yesterday.”',
      decodingStatus: 'Decoding speech into water categories and summary...',
      filledTitle: 'Form filled from your voice.',
      filledBody: (cats) =>
        `Selected: ${cats}. Review or edit the categories and details below before submitting.`,
      anonymityNote:
        'For your anonymity, your voice recording is never uploaded, saved, or attached to the complaint — only the decoded text is placed in the form.',
      unsupportedBrowser:
        'Voice dictation is supported in Chrome, Edge, and Safari.',
      errMicDenied:
        'Microphone access was blocked. Allow microphone permission in your browser to use voice input.',
      errNoSpeech:
        'No speech was detected. Please try recording again and speak clearly.',
      errRecordingFailed:
        'Could not start voice recording. Check your microphone and try again.',
      errDecodeFailed:
        'Could not decode your voice report. Please try again or type your details below.',
    },
    pageTitles: {
      submit: 'OndaClara — Report a Water Issue',
      board: 'OndaClara — Public Water Complaints',
      report: 'OndaClara — AI Community Water Report',
      about: 'OndaClara — About Us',
    },
  },

  pt: {
    brandSub: BRAND_MOTTO,
    nav: {
      submit: 'Registrar Reclamação',
      board: 'Reclamações Públicas',
      report: 'Relatório IA',
      about: 'Sobre Nós',
      noLogin: 'Sem login',
      languageLabel: 'Idioma',
    },
    disclaimer: {
      badge: 'Independente',
      stripPrefix: 'A OndaClara é uma plataforma comunitária de transparência hídrica e ',
      stripStrong: 'não é afiliada nem patrocinada pela SABESP ou por qualquer órgão governamental',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Aviso legal: A OndaClara é uma iniciativa comunitária independente e não é afiliada, endossada ou patrocinada pela SABESP ou por qualquer órgão municipal, estadual ou federal.',
    },
    categories: {
      'Water Outage': {
        label: 'Falta de Água',
        description: 'Interrupção no abastecimento, cortes sem aviso ou falta recorrente',
      },
      'Low Water Pressure': {
        label: 'Baixa Pressão de Água',
        description: 'Água fraca nas torneiras ou pressão insuficiente para a caixa d’água',
      },
      'Water Leaks & Burst Pipes': {
        label: 'Vazamentos e Canos Rompidos',
        description: 'Vazamento na rede, tubulação rompida ou desperdício de água na rua',
      },
      'Water Quality': {
        label: 'Qualidade da Água',
        description: 'Água turva, com cor alterada, cheiro forte, resíduos ou gosto estranho',
      },
      'Sewage & Wastewater': {
        label: 'Esgoto e Saneamento',
        description: 'Retorno de esgoto, vazamento de rede sanitária ou mau cheiro',
      },
      'Water Billing & Metering': {
        label: 'Conta de Água e Hidrômetro',
        description: 'Cobrança abusiva, erro de leitura ou problema no hidrômetro',
      },
      'Water Customer Service': {
        label: 'Atendimento de Água',
        description: 'Protocolos sem resposta, reparos atrasados ou falta de retorno',
      },
      'Other Water Issue': {
        label: 'Outro Problema Hídrico',
        description: 'Qualquer outra ocorrência relacionada à água ou saneamento',
      },
    },
    submit: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Registre um problema de água',
      lead: 'Sem conta nem login. Selecione todas as categorias de água que se aplicam, adicione detalhes ou fotos/vídeos e publique imediatamente no mural público da OndaClara.',
      publishedTitle: 'Reclamação publicada',
      publishedBodyPrefix: 'Seu registro em ',
      publishedBodySuffix: ' já está visível no mural de Reclamações Públicas.',
      saveCodeTitle: 'Guarde este código para excluir sua postagem depois',
      saveCodeHint: 'Funciona em qualquer dispositivo · Exibido apenas uma vez',
      copyCode: 'Copiar código',
      copied: 'Copiado!',
      viewBoardBtn: 'Ver Reclamações Públicas',
      errorTitle: 'Não foi possível enviar',
      categoriesLabel: 'Categorias de Água',
      selectOnePlus: 'Selecione 1+',
      selectedCount: (n) => `${n} selecionada${n === 1 ? '' : 's'}`,
      clearBtn: 'Limpar',
      detailsLabel: 'Detalhes adicionais',
      optionalBadge: 'Opcional',
      detailsPlaceholder:
        'Informe o bairro ou rua, quando o problema começou, há quanto tempo dura ou qualquer detalhe útil...',
      detailsHint:
        'Evite publicar senhas, documentos pessoais, e-mails ou telefones completos no mural público.',
      mediaLabel: 'Fotos e Vídeos',
      filesCounter: (count, max, used, maxSize) =>
        `${count}/${max} arquivos · ${used}/${maxSize}`,
      dropzonePreparing: 'Preparando seus arquivos...',
      dropzoneMaxReached: 'Limite máximo de 4 anexos atingido',
      dropzonePrompt: 'Arraste fotos ou vídeos sobre o problema de água aqui, ou escolha arquivos',
      dropzoneSub: (maxTotal) =>
        `Fotos JPG, PNG, WebP, GIF (otimizadas automaticamente) · Vídeos MP4, WebM, MOV · Máx. ${maxTotal} no total`,
      chooseMediaBtn: 'Escolher Fotos ou Vídeos',
      photoBadge: 'Foto',
      videoBadge: 'Vídeo',
      anonymousCheckbox: 'Publicar anonimamente no mural público',
      displayNameLabel: 'Nome público de exibição',
      displayNamePlaceholder: 'Nome ou iniciais exibidos na sua reclamação',
      uploadingMedia: 'Enviando reclamação e mídia...',
      validatingPublishing: 'Validando e publicando...',
      submittingAsPrefix: 'Enviando como ',
      submittingAsSuffix:
        '. Sem login — você receberá um código único de exclusão após enviar.',
      anonymousLabel: 'Anônimo',
      communityMemberLabel: 'Morador(a)',
      publishingBtn: 'Publicando...',
      submitBtn: 'Enviar Reclamação',
      howItWorksTitle: 'Como a OndaClara funciona',
      howItWorksItems: [
        {
          strong: 'Sem login:',
          text: 'Relate falta de água, vazamentos ou qualidade ruim na hora, sem precisar criar conta.',
        },
        {
          strong: 'Privacidade em primeiro lugar:',
          text: 'Nenhum ID de usuário aparece nas postagens públicas, impedindo rastreamento entre envios.',
        },
        {
          strong: 'Força coletiva:',
          text: 'Cada relato alimenta o Relatório IA da OndaClara para enviar ao governo e à SABESP.',
        },
      ],
      browseAll: (count) =>
        `Ver ${count === 1 ? 'a reclamação registrada' : `todas as ${count} reclamações`} →`,
      sideDisclaimerTitle: 'Plataforma Hídrica Independente',
      sideDisclaimerPrefix: 'A OndaClara ',
      sideDisclaimerStrong: 'não é patrocinada nem afiliada à SABESP',
      sideDisclaimerSuffix:
        ' ou a qualquer órgão do governo. Em emergências, acione também os canais oficiais da concessionária.',
      readMissionLink: 'Conheça nossa missão →',
      errSelectCategory: 'Selecione pelo menos uma categoria de água para descrever o problema.',
      errDetailsLength: (max) => `Os detalhes adicionais devem ter no máximo ${max} caracteres.`,
      errMediaLimit: (max) => `O tamanho total dos anexos ultrapassa o limite de ${max} por postagem.`,
      errMediaProcessing: 'Aguarde enquanto suas fotos ou vídeos terminam de ser preparados.',
    },
    board: {
      kicker: 'Mural Hídrico Aberto · Sua voz, Sua comunidade.',
      heading: 'Reclamações públicas de água',
      lead: 'Acompanhe relatos dos moradores, filtre por múltiplas categorias de água, veja fotos e vídeos ou gere um relatório oficial resumido pela IA.',
      fileComplaintBtn: 'Registrar Problema',
      generateReportBtn: 'Relatório IA da Comunidade',
      searchPlaceholder: 'Buscar por palavra-chave, categoria, bairro ou autor...',
      searchAria: 'Buscar reclamações de água',
      mediaOnlyBtn: 'Com fotos/vídeos',
      sortNewest: 'Mais recentes',
      sortOldest: 'Mais antigas',
      allCategories: 'Todas as Categorias',
      loadErrorTitle: 'Não foi possível carregar as reclamações',
      actionErrorTitle: 'Falha na ação',
      emptyTitle: 'Nenhuma reclamação de água ainda',
      emptyBody:
        'Seja a primeira pessoa a documentar um problema de água no seu bairro. Os relatos com categorias e fotos ou vídeos aparecem aqui na hora.',
      emptyBtn: 'Enviar o Primeiro Relato',
      noMatchTitle: 'Nenhuma reclamação encontrada',
      noMatchBody: (total) =>
        `Nenhum registro corresponde aos filtros selecionados. Limpe os filtros para ver todos os ${total} relatos.`,
      resetFiltersBtn: 'Limpar Filtros',
      showingMeta: (shown, total, catCount) =>
        `Exibindo ${shown} de ${total} ${total === 1 ? 'relato' : 'relatos'}${
          catCount > 0 ? ` · ${catCount} ${catCount === 1 ? 'categoria' : 'categorias'}` : ''
        }`,
      clearFiltersBtn: 'Limpar filtros',
      noDetailsPlaceholder: 'Nenhum detalhe adicional informado.',
      postedBy: 'Publicado por',
      attachmentsCount: (n) => `${n} ${n === 1 ? 'anexo' : 'anexos'}`,
      deleteBtn: 'Excluir',
      confirmDeleteBtn: 'Confirmar exclusão',
      removingBtn: 'Removendo...',
      cancelBtn: 'Cancelar',
      deleteWithCodeBtn: 'Excluir com código',
      enterCodeLabel: 'Digite o código único de exclusão:',
      verifyDeleteBtn: 'Excluir Postagem',
      verifyingBtn: 'Verificando...',
      justNow: 'Agora mesmo',
    },
    report: {
      kicker: 'Síntese Comunitária com IA · Sua voz, Sua comunidade.',
      heading: 'Relatório dos Moradores para Governo e SABESP',
      lead: 'Consolide automaticamente todas as reclamações públicas de água em um relatório claro e formal em nome dos moradores — pronto para enviar à SABESP, prefeituras ou lideranças comunitárias.',
      timeframeLabel: 'Período',
      timeframeAll: 'Todos os registros',
      timeframe30d: 'Últimos 30 dias',
      timeframe7d: 'Últimos 7 dias',
      generateBtn: 'Gerar Relatório com IA',
      generatingBtn: 'Sintetizando relatório da comunidade...',
      copyReportBtn: 'Copiar Relatório Formal',
      copiedReportBtn: 'Relatório Copiado!',
      printReportBtn: 'Imprimir / Salvar PDF',
      engineGemini: 'Resumo Gerado por IA (Gemini)',
      engineAnalytics: 'Síntese Cívica IA OndaClara',
      generatedAtLabel: 'Gerado em',
      statTotal: 'Relatos de Moradores',
      statTopIssue: 'Problema Principal',
      statMedia: 'Provas em Foto/Vídeo',
      statWindow: 'Janela de Relatos',
      noneYet: 'Nenhum ainda',
      sectionRecipient: 'Destinatário',
      sectionExecutive: 'Resumo Executivo em Nome dos Moradores',
      sectionBreakdown: 'Distribuição por Tipo de Problema Hídrico',
      sectionPriority: 'Prioridades de Saúde Pública e Abastecimento',
      sectionObservations: 'Principais Relatos e Evidências da Comunidade',
      sectionActions: 'Providências Solicitadas à SABESP e ao Poder Público',
      sectionClosing: 'Considerações Finais',
      emptyStateTitle: 'Ainda não há reclamações para resumir',
      emptyStateBody:
        'Assim que moradores registrarem ocorrências de água, a OndaClara consolidará os dados aqui em um relatório formal para a SABESP e o governo.',
      emptyStateBtn: 'Registrar Problema de Água',
      errorTitle: 'Não foi possível gerar o relatório',
    },
    about: {
      eyebrow: 'Sobre a OndaClara',
      heroTitle: 'Sua voz, Sua comunidade.',
      heroLead:
        'A OndaClara é uma plataforma comunitária independente criada para que moradores documentem falta de água, vazamentos, qualidade da água e problemas de esgoto com clareza, provas visuais e força coletiva.',
      reportIssueCta: 'Registrar Problema de Água',
      viewReportsCta: (count) =>
        `Ver ${count} ${count === 1 ? 'Relato Público' : 'Relatos Públicos'}`,
      generateSummaryCta: 'Abrir Relatório IA',
      problemBadge: 'O Problema',
      problemTitle: 'Problemas de água somem em protocolos fechados',
      problemBody:
        'Quando bairros enfrentam falta de água, baixa pressão, canos rompidos, água turva, retorno de esgoto ou contas abusivas, as reclamações individuais ficam presas em sistemas privados sem visibilidade pública.',
      problemList: [
        'Moradores não conseguem saber facilmente se a falta de água atinge apenas uma casa ou todo o bairro.',
        'Vazamentos recorrentes, água de má qualidade e reparos atrasados ficam dispersos sem formar um histórico público.',
        'Queixas isoladas perdem força quando não há provas visuais nem um relatório consolidado para cobrar soluções.',
      ],
      solutionBadge: 'Nossa Solução',
      solutionTitle: 'Transparência hídrica e voz coletiva para moradores',
      solutionBody:
        'A OndaClara transforma relatos do dia a dia em um registro público transparente — e os sintetiza em um relatório claro com IA em nome da comunidade.',
      solutionList: [
        {
          strong: 'Categorias hídricas com múltipla escolha:',
          text: 'Marque todos os problemas de água de uma só vez em segundos, sem login.',
        },
        {
          strong: 'Provas em foto e vídeo:',
          text: 'Anexe imagens e vídeos curtos para mostrar a realidade nas ruas e torneiras.',
        },
        {
          strong: 'Relatório IA para SABESP e governo:',
          text: 'Reúna os relatos em um documento objetivo pronto para envio às autoridades.',
        },
      ],
      pillars: [
        {
          num: '01',
          title: 'Privacidade Sem Login',
          body: 'Publique na hora sem conta. Nenhum ID de usuário fica exposto no mural e o código único permite excluir sua postagem de qualquer dispositivo.',
        },
        {
          num: '02',
          title: 'Acesso Multilíngue',
          body: 'Disponível em Português, Inglês e Espanhol para facilitar a participação de toda a comunidade.',
        },
        {
          num: '03',
          title: 'Voz Coletiva da Comunidade',
          body: 'Relatos individuais se unem em um relatório consolidado por IA para dialogar com clareza com a SABESP e órgãos públicos.',
        },
      ],
      disclaimerBadge: 'Aviso de Independência',
      disclaimerTitle: 'Não patrocinado pela SABESP ou por órgãos do governo',
      disclaimerBodyPrefix: 'A OndaClara é uma plataforma comunitária independente. Ela ',
      disclaimerBodyStrong:
        'não é afiliada, endossada, operada nem patrocinada pela SABESP',
      disclaimerBodySuffix:
        ' (Companhia de Saneamento Básico do Estado de São Paulo) nem por qualquer órgão municipal, estadual ou federal.',
      disclaimerSub:
        'Os relatos publicados na OndaClara formam um registro comunitário público e não abrem protocolo oficial na concessionária. Em casos urgentes de rompimento de adutora, contaminação ou emergência, acione também os canais oficiais.',
    },
    voice: {
      title: 'Grave sua reclamação por voz',
      privacyBadge: 'Áudio nunca salvo',
      subtitle:
        'Fale sobre o problema de água — a OndaClara seleciona automaticamente as categorias e preenche os detalhes para você.',
      recordBtn: 'Gravar por Voz',
      reRecordBtn: 'Gravar Novamente',
      stopAndFillBtn: 'Parar e Preencher',
      cancelBtn: 'Cancelar',
      decodingBtn: 'Decodificando...',
      listeningLabel: 'Ouvindo ao vivo...',
      listeningPlaceholder:
        'Fale naturalmente — ex.: “Estamos sem água e com água barrenta nas torneiras do bairro desde ontem.”',
      decodingStatus: 'Decodificando sua fala em categorias de água e resumo...',
      filledTitle: 'Formulário preenchido com sua voz.',
      filledBody: (cats) =>
        `Selecionado: ${cats}. Revise ou edite as categorias e os detalhes abaixo antes de enviar.`,
      anonymityNote:
        'Para proteger seu anonimato, o áudio da sua voz nunca é enviado, salvo ou anexado à reclamação — apenas o texto decodificado preenche o formulário.',
      unsupportedBrowser:
        'O ditado por voz é compatível com Chrome, Edge e Safari.',
      errMicDenied:
        'O acesso ao microfone foi bloqueado. Permita o uso do microfone no navegador para gravar por voz.',
      errNoSpeech:
        'Nenhuma fala foi detectada. Tente gravar novamente falando com clareza.',
      errRecordingFailed:
        'Não foi possível iniciar a gravação de voz. Verifique seu microfone e tente novamente.',
      errDecodeFailed:
        'Não foi possível decodificar o relato por voz. Tente novamente ou digite abaixo.',
    },
    pageTitles: {
      submit: 'OndaClara — Registrar Problema de Água',
      board: 'OndaClara — Reclamações Públicas de Água',
      report: 'OndaClara — Relatório IA da Comunidade',
      about: 'OndaClara — Sobre Nós',
    },
  },

  es: {
    brandSub: BRAND_MOTTO,
    nav: {
      submit: 'Enviar Queja',
      board: 'Quejas Públicas',
      report: 'Informe IA',
      about: 'Sobre Nosotros',
      noLogin: 'Sin inicio de sesión',
      languageLabel: 'Idioma',
    },
    disclaimer: {
      badge: 'Independiente',
      stripPrefix: 'OndaClara es una plataforma comunitaria de transparencia del agua y ',
      stripStrong: 'no está afiliada ni patrocinada por SABESP ni por ninguna agencia gubernamental',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Aviso legal: OndaClara es una iniciativa comunitaria independiente y no está afiliada, respaldada ni patrocinada por SABESP ni por ningún organismo municipal, estatal o federal.',
    },
    categories: {
      'Water Outage': {
        label: 'Corte de Agua',
        description: 'Sin suministro de agua, cortes imprevistos o interrupciones frecuentes',
      },
      'Low Water Pressure': {
        label: 'Baja Presión de Agua',
        description: 'Flujo débil, caídas de presión o dificultad para llenar tanques',
      },
      'Water Leaks & Burst Pipes': {
        label: 'Fugas y Tuberías Rotas',
        description: 'Rotura de cañerías principales, fugas en la calle o tuberías dañadas',
      },
      'Water Quality': {
        label: 'Calidad del Agua',
        description: 'Agua turbia o decolorada, mal olor, sedimentos o sabor extraño',
      },
      'Sewage & Wastewater': {
        label: 'Alcantarillado y Aguas Residuales',
        description: 'Desbordamientos de aguas residuales, obstrucciones o malos olores',
      },
      'Water Billing & Metering': {
        label: 'Facturación y Medidor de Agua',
        description: 'Aumentos inesperados en la factura, errores de medidor o cobros indebidos',
      },
      'Water Customer Service': {
        label: 'Atención al Cliente de Agua',
        description: 'Reportes sin respuesta, reparaciones retrasadas o mal soporte',
      },
      'Other Water Issue': {
        label: 'Otro Problema de Agua',
        description: 'Cualquier otro inconveniente de agua potable o saneamiento',
      },
    },
    submit: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Reporta un problema de agua',
      lead: 'Sin cuenta ni registro. Selecciona todas las categorías de agua que correspondan, agrega detalles opcionales o fotos/videos y publícalo de inmediato en OndaClara.',
      publishedTitle: 'Queja publicada',
      publishedBodyPrefix: 'Tu reporte en ',
      publishedBodySuffix: ' ya está publicado en el tablero de Quejas Públicas.',
      saveCodeTitle: 'Guarda este código para eliminar tu publicación más tarde',
      saveCodeHint: 'Funciona desde cualquier dispositivo · Se muestra una sola vez',
      copyCode: 'Copiar código',
      copied: '¡Copiado!',
      viewBoardBtn: 'Ver Quejas Públicas',
      errorTitle: 'No se pudo enviar',
      categoriesLabel: 'Categorías de Agua',
      selectOnePlus: 'Selecciona 1+',
      selectedCount: (n) => `${n} seleccionada${n === 1 ? '' : 's'}`,
      clearBtn: 'Limpiar',
      detailsLabel: 'Detalles adicionales',
      optionalBadge: 'Opcional',
      detailsPlaceholder:
        'Indica el barrio o calle, cuándo comenzó el problema de agua, cuánto tiempo lleva o cualquier contexto útil...',
      detailsHint:
        'Evita compartir contraseñas, documentos personales, correos o números telefónicos completos.',
      mediaLabel: 'Fotos y Videos',
      filesCounter: (count, max, used, maxSize) =>
        `${count}/${max} archivos · ${used}/${maxSize}`,
      dropzonePreparing: 'Preparando tus archivos...',
      dropzoneMaxReached: 'Se alcanzó el máximo de 4 archivos adjuntos',
      dropzonePrompt: 'Arrastra fotos o videos sobre el problema de agua aquí, o selecciona archivos',
      dropzoneSub: (maxTotal) =>
        `Fotos JPG, PNG, WebP, GIF (optimizadas) · Videos MP4, WebM, MOV · Máx. ${maxTotal} en total`,
      chooseMediaBtn: 'Elegir Fotos o Videos',
      photoBadge: 'Foto',
      videoBadge: 'Video',
      anonymousCheckbox: 'Publicar de forma anónima en el tablero público',
      displayNameLabel: 'Nombre público visible',
      displayNamePlaceholder: 'Nombre o iniciales mostrados junto a tu reporte',
      uploadingMedia: 'Subiendo queja y archivos...',
      validatingPublishing: 'Validando y publicando...',
      submittingAsPrefix: 'Enviando como ',
      submittingAsSuffix:
        '. Sin inicio de sesión — recibirás un código único de eliminación al enviar.',
      anonymousLabel: 'Anónimo',
      communityMemberLabel: 'Residente',
      publishingBtn: 'Publicando...',
      submitBtn: 'Enviar Queja',
      howItWorksTitle: 'Cómo funciona OndaClara',
      howItWorksItems: [
        {
          strong: 'Sin registro:',
          text: 'Reporta cortes, fugas o problemas de calidad del agua al instante, sin cuenta.',
        },
        {
          strong: 'Privacidad protegida:',
          text: 'Ningún identificador de usuario aparece en las publicaciones públicas.',
        },
        {
          strong: 'Impacto colectivo:',
          text: 'Cada reporte se integra en el Informe IA comunitario dirigido al gobierno y SABESP.',
        },
      ],
      browseAll: (count) =>
        `Ver ${count === 1 ? 'el reporte registrado' : `los ${count} reportes`} →`,
      sideDisclaimerTitle: 'Plataforma Hídrica Independiente',
      sideDisclaimerPrefix: 'OndaClara ',
      sideDisclaimerStrong: 'no está patrocinada ni afiliada a SABESP',
      sideDisclaimerSuffix:
        ' ni a ninguna agencia gubernamental. Para emergencias urgentes, contacta también a los canales oficiales.',
      readMissionLink: 'Conoce nuestra misión →',
      errSelectCategory: 'Selecciona al menos una categoría de agua para describir el problema.',
      errDetailsLength: (max) => `Los detalles adicionales deben tener ${max} caracteres o menos.`,
      errMediaLimit: (max) => `El tamaño total de los archivos supera el límite de ${max} por envío.`,
      errMediaProcessing: 'Espera mientras terminan de prepararse tus fotos o videos.',
    },
    board: {
      kicker: 'Registro Abierto del Agua · Sua voz, Sua comunidade.',
      heading: 'Quejas públicas de agua',
      lead: 'Explora los reportes comunitarios sobre el agua, filtra por múltiples categorías, revisa fotos y videos o genera un informe resumido con IA.',
      fileComplaintBtn: 'Reportar Problema',
      generateReportBtn: 'Informe IA Comunitario',
      searchPlaceholder: 'Buscar por palabra clave, categoría de agua, barrio o autor...',
      searchAria: 'Buscar quejas de agua',
      mediaOnlyBtn: 'Con fotos/videos',
      sortNewest: 'Más recientes',
      sortOldest: 'Más antiguos',
      allCategories: 'Todas las Categorías',
      loadErrorTitle: 'No se pudieron cargar las quejas',
      actionErrorTitle: 'Acción fallida',
      emptyTitle: 'Aún no hay quejas de agua',
      emptyBody:
        'Sé la primera persona en documentar un problema de agua en tu barrio. Los reportes con categorías y fotos o videos aparecerán aquí de inmediato.',
      emptyBtn: 'Enviar el Primer Reporte',
      noMatchTitle: 'No hay reportes coincidentes',
      noMatchBody: (total) =>
        `Ningún registro coincide con tus filtros actuales. Restablece los filtros para ver los ${total} reportes.`,
      resetFiltersBtn: 'Restablecer Filtros',
      showingMeta: (shown, total, catCount) =>
        `Mostrando ${shown} de ${total} ${total === 1 ? 'reporte' : 'reportes'}${
          catCount > 0 ? ` · ${catCount} ${catCount === 1 ? 'categoría' : 'categorías'}` : ''
        }`,
      clearFiltersBtn: 'Limpiar filtros',
      noDetailsPlaceholder: 'No se proporcionaron detalles escritos adicionales.',
      postedBy: 'Publicado por',
      attachmentsCount: (n) => `${n} ${n === 1 ? 'adjunto' : 'adjuntos'}`,
      deleteBtn: 'Eliminar',
      confirmDeleteBtn: 'Confirmar eliminación',
      removingBtn: 'Eliminando...',
      cancelBtn: 'Cancelar',
      deleteWithCodeBtn: 'Eliminar con código',
      enterCodeLabel: 'Ingresa el código único de eliminación:',
      verifyDeleteBtn: 'Eliminar Reporte',
      verifyingBtn: 'Verificando...',
      justNow: 'Ahora mismo',
    },
    report: {
      kicker: 'Resumen Cívico con IA · Sua voz, Sua comunidade.',
      heading: 'Informe Ciudadano de Agua para Gobierno y SABESP',
      lead: 'Sintetiza automáticamente todas las quejas públicas de agua en un informe claro y estructurado en nombre de los residentes, listo para compartir con SABESP o autoridades públicas.',
      timeframeLabel: 'Período',
      timeframeAll: 'Todos los reportes',
      timeframe30d: 'Últimos 30 días',
      timeframe7d: 'Últimos 7 días',
      generateBtn: 'Generar Informe con IA',
      generatingBtn: 'Sintetizando informe comunitario...',
      copyReportBtn: 'Copiar Informe Formal',
      copiedReportBtn: '¡Informe Copiado!',
      printReportBtn: 'Imprimir / Guardar PDF',
      engineGemini: 'Resumen Generado por IA (Gemini)',
      engineAnalytics: 'Síntesis Cívica IA OndaClara',
      generatedAtLabel: 'Generado',
      statTotal: 'Reportes de Residentes',
      statTopIssue: 'Problema Principal',
      statMedia: 'Pruebas Foto/Video',
      statWindow: 'Ventana de Reportes',
      noneYet: 'Ninguno aún',
      sectionRecipient: 'Dirigido A',
      sectionExecutive: 'Resumen Ejecutivo en Nombre de los Residentes',
      sectionBreakdown: 'Desglose por Categoría de Agua',
      sectionPriority: 'Prioridades de Salud Pública y Servicio',
      sectionObservations: 'Observaciones y Evidencias Clave de los Residentes',
      sectionActions: 'Acciones Solicitadas a SABESP y Autoridades Públicas',
      sectionClosing: 'Declaración de Cierre',
      emptyStateTitle: 'Aún no hay quejas para resumir',
      emptyStateBody:
        'Cuando los residentes envíen reportes de agua, OndaClara los sintetizará aquí en un informe formal para SABESP y el gobierno.',
      emptyStateBtn: 'Enviar un Reporte de Agua',
      errorTitle: 'No se pudo generar el informe',
    },
    about: {
      eyebrow: 'Sobre OndaClara',
      heroTitle: 'Sua voz, Sua comunidade.',
      heroLead:
        'OndaClara es una plataforma comunitaria independiente creada para que los residentes documenten cortes de agua, fugas, calidad del agua y problemas de saneamiento de forma clara, visual y colectiva.',
      reportIssueCta: 'Reportar Problema de Agua',
      viewReportsCta: (count) =>
        `Ver ${count} ${count === 1 ? 'Reporte Público' : 'Reportes Públicos'}`,
      generateSummaryCta: 'Abrir Informe IA',
      problemBadge: 'El Problema',
      problemTitle: 'Los problemas de agua desaparecen en colas privadas',
      problemBody:
        'Cuando los vecindarios sufren cortes de agua, baja presión, tuberías rotas, agua turbia, desbordes de aguas residuales o cobros elevados, las quejas quedan ocultas en portales cerrados sin visibilidad pública.',
      problemList: [
        'Los vecinos no pueden saber fácilmente si un corte o baja presión afecta solo a su hogar o a todo el barrio.',
        'Las fugas recurrentes, la mala calidad del agua y las demoras en reparaciones quedan dispersas sin registro público.',
        'Las quejas aisladas son fáciles de ignorar sin evidencia visual ni un informe colectivo para las autoridades.',
      ],
      solutionBadge: 'Nuestra Solución',
      solutionTitle: 'Transparencia hídrica e informes colectivos para residentes',
      solutionBody:
        'OndaClara convierte las quejas diarias de agua en un registro público abierto y las sintetiza en un informe claro con IA en nombre de la comunidad.',
      solutionList: [
        {
          strong: 'Selección múltiple enfocada en agua:',
          text: 'Etiqueta todos los problemas de agua en segundos, sin iniciar sesión.',
        },
        {
          strong: 'Evidencia en foto y video:',
          text: 'Sube pruebas visuales para mostrar fugas, agua turbia o desbordamientos.',
        },
        {
          strong: 'Informe IA para SABESP y gobierno:',
          text: 'Consolida las voces de los residentes en un documento claro y accionable.',
        },
      ],
      pillars: [
        {
          num: '01',
          title: 'Privacidad Sin Registro',
          body: 'Publica de inmediato sin cuenta. No se exponen identificadores de usuario y el código único permite eliminar tu reporte desde cualquier dispositivo.',
        },
        {
          num: '02',
          title: 'Acceso Multilingüe',
          body: 'Disponible en Español, Portugués e Inglés para que cada residente participe y comparta informes con facilidad.',
        },
        {
          num: '03',
          title: 'Voz Comunitaria Colectiva',
          body: 'Los reportes individuales se unen en un informe resumido por IA para exigir respuestas claras a SABESP y al gobierno.',
        },
      ],
      disclaimerBadge: 'Aviso de Independencia',
      disclaimerTitle: 'No patrocinado por SABESP ni por agencias gubernamentales',
      disclaimerBodyPrefix: 'OndaClara es una plataforma comunitaria independiente. ',
      disclaimerBodyStrong:
        'No está afiliada, respaldada, operada ni patrocinada por SABESP',
      disclaimerBodySuffix:
        ' (Companhia de Saneamento Básico do Estado de São Paulo) ni por ningún organismo municipal, estatal o federal.',
      disclaimerSub:
        'Los reportes publicados en OndaClara crean un registro comunitario público y no generan automáticamente un ticket oficial. Ante emergencias urgentes, comunícate también con los canales oficiales.',
    },
    voice: {
      title: 'Graba tu queja por voz',
      privacyBadge: 'Audio nunca guardado',
      subtitle:
        'Explica tu problema de agua hablando — OndaClara elegirá las categorías correspondientes y redactará los detalles por ti.',
      recordBtn: 'Grabar por Voz',
      reRecordBtn: 'Volver a Grabar',
      stopAndFillBtn: 'Detener y Llenar',
      cancelBtn: 'Cancelar',
      decodingBtn: 'Decodificando...',
      listeningLabel: 'Escuchando en vivo...',
      listeningPlaceholder:
        'Habla con naturalidad — ej.: “Llevamos dos días sin agua y con baja presión en el barrio.”',
      decodingStatus: 'Decodificando tu voz en categorías de agua y resumen...',
      filledTitle: 'Formulario completado con tu voz.',
      filledBody: (cats) =>
        `Seleccionado: ${cats}. Revisa o edita las categorías y los detalles abajo antes de enviar.`,
      anonymityNote:
        'Para proteger tu anonimato, tu grabación de voz nunca se sube, guarda ni adjunta al reporte — solo el texto decodificado llena el formulario.',
      unsupportedBrowser:
        'El dictado por voz es compatible con Chrome, Edge y Safari.',
      errMicDenied:
        'El acceso al micrófono fue bloqueado. Permite el micrófono en tu navegador para usar la entrada de voz.',
      errNoSpeech:
        'No se detectó voz. Intenta grabar de nuevo hablando con claridad.',
      errRecordingFailed:
        'No se pudo iniciar la grabación de voz. Revisa tu micrófono e inténtalo de nuevo.',
      errDecodeFailed:
        'No se pudo decodificar tu reporte de voz. Inténtalo de nuevo o escribe los detalles abajo.',
    },
    pageTitles: {
      submit: 'OndaClara — Reportar Problema de Agua',
      board: 'OndaClara — Quejas Públicas de Agua',
      report: 'OndaClara — Informe IA Comunitario de Agua',
      about: 'OndaClara — Sobre Nosotros',
    },
  },
};

export function getCategoryLabel(
  category: string,
  lang: SupportedLanguage
): string {
  const bundle = TRANSLATIONS[lang];
  if (category in bundle.categories) {
    return bundle.categories[category as ComplaintCategory].label;
  }
  // Map any legacy category strings gracefully into water-context labels
  switch (category) {
    case 'Leaks & Pipe Damage':
      return bundle.categories['Water Leaks & Burst Pipes'].label;
    case 'Sewage & Sanitation':
      return bundle.categories['Sewage & Wastewater'].label;
    case 'Billing & Metering':
    case 'Billing':
      return bundle.categories['Water Billing & Metering'].label;
    case 'Customer Service':
    case 'Service':
      return bundle.categories['Water Customer Service'].label;
    default:
      return bundle.categories['Other Water Issue'].label;
  }
}

export function detectInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem('ondaclara_lang');
    if (saved === 'en' || saved === 'pt' || saved === 'es') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  const navLang = (navigator.language || '').toLowerCase();
  if (navLang.startsWith('pt')) return 'pt';
  if (navLang.startsWith('es')) return 'es';
  return 'en';
}
