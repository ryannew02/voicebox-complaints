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
  categories: Record<ComplaintCategory, string>;
  submit: {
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
      report: 'Community Report',
      about: 'About Us',
      noLogin: 'No login required',
      languageLabel: 'Language',
    },
    disclaimer: {
      badge: 'Independent',
      stripPrefix: 'OndaClara is a community-run water platform and is ',
      stripStrong: 'not affiliated with or sponsored by SABESP or any government agency',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Disclaimer: OndaClara is an independent community initiative and is not affiliated with, endorsed by, or sponsored by SABESP or any municipal, state, or federal government agency.',
    },
    categories: {
      'Water Outage': 'Water Outage',
      'Low Water Pressure': 'Low Water Pressure',
      'Water Leaks & Burst Pipes': 'Water Leaks & Burst Pipes',
      'Water Quality': 'Water Quality',
      'Sewage & Wastewater': 'Sewage & Wastewater',
      'Water Billing & Metering': 'Water Billing & Metering',
      'Water Customer Service': 'Water Customer Service',
      'Other Water Issue': 'Other Water Issue',
    },
    submit: {
      heading: 'Report a water issue',
      lead: 'Pick one or more water categories, add optional details or photos/videos, and post right away — no login needed.',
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
        'Neighborhood or street, when the issue started, or any helpful context...',
      detailsHint: 'Avoid posting private IDs, emails, or full phone numbers.',
      mediaLabel: 'Photos & Videos',
      filesCounter: (count, max, used, maxSize) =>
        `${count}/${max} files · ${used}/${maxSize}`,
      dropzonePreparing: 'Preparing your media...',
      dropzoneMaxReached: 'Maximum 4 attachments reached',
      dropzonePrompt: 'Drop photos or videos here, or browse',
      dropzoneSub: (maxTotal) =>
        `JPG, PNG, WebP, GIF · MP4, WebM, MOV · Max ${maxTotal} total`,
      chooseMediaBtn: 'Add Photos or Videos',
      photoBadge: 'Photo',
      videoBadge: 'Video',
      anonymousCheckbox: 'Post anonymously',
      displayNameLabel: 'Public display name',
      displayNamePlaceholder: 'Name or initials shown next to your report',
      uploadingMedia: 'Uploading...',
      validatingPublishing: 'Publishing...',
      submittingAsPrefix: 'Posting as ',
      submittingAsSuffix: ' · You will receive a one-time deletion code.',
      anonymousLabel: 'Anonymous',
      communityMemberLabel: 'Community Member',
      publishingBtn: 'Publishing...',
      submitBtn: 'Submit Complaint',
      errSelectCategory: 'Please select at least one water category.',
      errDetailsLength: (max) => `Additional details must be ${max} characters or fewer.`,
      errMediaLimit: (max) => `Total media size exceeds the ${max} limit per post.`,
      errMediaProcessing: 'Please wait while your photos or videos finish preparing.',
    },
    board: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Public water complaints',
      lead: 'Filter community water reports, view photos or videos, or open the Community Report.',
      fileComplaintBtn: 'Report Issue',
      generateReportBtn: 'Community Report',
      searchPlaceholder: 'Search keyword, water category, or neighborhood...',
      searchAria: 'Search water complaints',
      mediaOnlyBtn: 'With media',
      sortNewest: 'Newest first',
      sortOldest: 'Oldest first',
      allCategories: 'All',
      loadErrorTitle: 'Could not load complaints',
      actionErrorTitle: 'Action failed',
      emptyTitle: 'No water complaints yet',
      emptyBody:
        'Be the first to report a water issue in your neighborhood. Submitted reports appear here immediately.',
      emptyBtn: 'Submit the First Report',
      noMatchTitle: 'No matching complaints',
      noMatchBody: (total) =>
        `No entries matched your current filters. Reset filters to view all ${total} reports.`,
      resetFiltersBtn: 'Reset Filters',
      showingMeta: (shown, total, catCount) =>
        `Showing ${shown} of ${total} ${total === 1 ? 'report' : 'reports'}${
          catCount > 0 ? ` · ${catCount} ${catCount === 1 ? 'category' : 'categories'}` : ''
        }`,
      clearFiltersBtn: 'Clear filters',
      noDetailsPlaceholder: 'No additional details provided.',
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
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Community Report for Government & SABESP',
      lead: 'Automatically summarizes all public water complaints into a clear, formal report on behalf of residents.',
      timeframeLabel: 'Timeframe',
      timeframeAll: 'All recorded reports',
      timeframe30d: 'Last 30 days',
      timeframe7d: 'Last 7 days',
      generateBtn: 'Refresh Report',
      generatingBtn: 'Generating report...',
      copyReportBtn: 'Copy Formal Report',
      copiedReportBtn: 'Copied!',
      printReportBtn: 'Print / Save PDF',
      engineGemini: 'AI Summary (Gemini)',
      engineAnalytics: 'OndaClara Civic Summary',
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
        'Once residents submit water reports, OndaClara will summarize them here into a formal report for SABESP and public authorities.',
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
      generateSummaryCta: 'Open Community Report',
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
        'OndaClara turns everyday water complaints into a shared, searchable public record—and summarizes them into a clear Community Report on behalf of residents.',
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
          strong: 'Community Report for SABESP & government:',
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
          body: 'Individual reports combine into an organized Community Report to help residents advocate clearly with SABESP and municipal authorities.',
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
      subtitle: 'Speak aloud and we will pick the categories and draft the details.',
      recordBtn: 'Record Voice',
      reRecordBtn: 'Re-record',
      stopAndFillBtn: 'Stop & Fill',
      cancelBtn: 'Cancel',
      decodingBtn: 'Decoding...',
      listeningLabel: 'Listening...',
      listeningPlaceholder: 'Describe your water issue naturally...',
      decodingStatus: 'Filling categories and details from your voice...',
      filledTitle: 'Form filled from your voice.',
      filledBody: (cats) => `Selected: ${cats}. Review or edit below before submitting.`,
      anonymityNote:
        'Your voice recording is never uploaded or saved — only the decoded text fills out the form.',
      unsupportedBrowser: 'Voice input is supported in Chrome, Edge, and Safari.',
      errMicDenied: 'Microphone permission was blocked in your browser.',
      errNoSpeech: 'No speech detected. Please try again.',
      errRecordingFailed: 'Could not start voice recording. Check your microphone.',
      errDecodeFailed: 'Could not decode your voice report. Please try again.',
    },
    pageTitles: {
      submit: 'OndaClara — Report a Water Issue',
      board: 'OndaClara — Public Water Complaints',
      report: 'OndaClara — Community Water Report',
      about: 'OndaClara — About Us',
    },
  },

  pt: {
    brandSub: BRAND_MOTTO,
    nav: {
      submit: 'Registrar Reclamação',
      board: 'Reclamações Públicas',
      report: 'Relatório Comunitário',
      about: 'Sobre Nós',
      noLogin: 'Sem login',
      languageLabel: 'Idioma',
    },
    disclaimer: {
      badge: 'Independente',
      stripPrefix: 'A OndaClara é uma plataforma comunitária de água e ',
      stripStrong: 'não é afiliada nem patrocinada pela SABESP ou por qualquer órgão governamental',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Aviso legal: A OndaClara é uma iniciativa comunitária independente e não é afiliada, endossada ou patrocinada pela SABESP ou por qualquer órgão municipal, estadual ou federal.',
    },
    categories: {
      'Water Outage': 'Falta de Água',
      'Low Water Pressure': 'Baixa Pressão de Água',
      'Water Leaks & Burst Pipes': 'Vazamentos e Canos Rompidos',
      'Water Quality': 'Qualidade da Água',
      'Sewage & Wastewater': 'Esgoto e Saneamento',
      'Water Billing & Metering': 'Conta de Água e Hidrômetro',
      'Water Customer Service': 'Atendimento de Água',
      'Other Water Issue': 'Outro Problema Hídrico',
    },
    submit: {
      heading: 'Registre um problema de água',
      lead: 'Escolha uma ou mais categorias de água, adicione detalhes ou fotos/vídeos e publique na hora — sem login.',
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
        'Bairro ou rua, quando o problema começou ou qualquer detalhe útil...',
      detailsHint: 'Evite publicar documentos pessoais, e-mails ou telefones completos.',
      mediaLabel: 'Fotos e Vídeos',
      filesCounter: (count, max, used, maxSize) =>
        `${count}/${max} arquivos · ${used}/${maxSize}`,
      dropzonePreparing: 'Preparando seus arquivos...',
      dropzoneMaxReached: 'Limite máximo de 4 anexos atingido',
      dropzonePrompt: 'Arraste fotos ou vídeos aqui, ou escolha arquivos',
      dropzoneSub: (maxTotal) =>
        `JPG, PNG, WebP, GIF · MP4, WebM, MOV · Máx. ${maxTotal} no total`,
      chooseMediaBtn: 'Adicionar Fotos ou Vídeos',
      photoBadge: 'Foto',
      videoBadge: 'Vídeo',
      anonymousCheckbox: 'Publicar anonimamente',
      displayNameLabel: 'Nome público de exibição',
      displayNamePlaceholder: 'Nome ou iniciais exibidos na sua reclamação',
      uploadingMedia: 'Enviando...',
      validatingPublishing: 'Publicando...',
      submittingAsPrefix: 'Publicando como ',
      submittingAsSuffix: ' · Você receberá um código único de exclusão.',
      anonymousLabel: 'Anônimo',
      communityMemberLabel: 'Morador(a)',
      publishingBtn: 'Publicando...',
      submitBtn: 'Enviar Reclamação',
      errSelectCategory: 'Selecione pelo menos uma categoria de água.',
      errDetailsLength: (max) => `Os detalhes adicionais devem ter no máximo ${max} caracteres.`,
      errMediaLimit: (max) => `O tamanho total dos anexos ultrapassa o limite de ${max} por postagem.`,
      errMediaProcessing: 'Aguarde enquanto suas fotos ou vídeos terminam de ser preparados.',
    },
    board: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Reclamações públicas de água',
      lead: 'Filtre relatos da comunidade, veja fotos e vídeos ou abra o Relatório Comunitário.',
      fileComplaintBtn: 'Registrar Problema',
      generateReportBtn: 'Relatório Comunitário',
      searchPlaceholder: 'Buscar palavra-chave, categoria ou bairro...',
      searchAria: 'Buscar reclamações de água',
      mediaOnlyBtn: 'Com mídia',
      sortNewest: 'Mais recentes',
      sortOldest: 'Mais antigas',
      allCategories: 'Todas',
      loadErrorTitle: 'Não foi possível carregar as reclamações',
      actionErrorTitle: 'Falha na ação',
      emptyTitle: 'Nenhuma reclamação de água ainda',
      emptyBody:
        'Seja a primeira pessoa a documentar um problema de água no seu bairro. Os relatos aparecem aqui na hora.',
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
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Relatório Comunitário para Governo e SABESP',
      lead: 'Consolida automaticamente todas as reclamações públicas de água em um relatório formal em nome dos moradores.',
      timeframeLabel: 'Período',
      timeframeAll: 'Todos os registros',
      timeframe30d: 'Últimos 30 dias',
      timeframe7d: 'Últimos 7 dias',
      generateBtn: 'Atualizar Relatório',
      generatingBtn: 'Gerando relatório...',
      copyReportBtn: 'Copiar Relatório Formal',
      copiedReportBtn: 'Copiado!',
      printReportBtn: 'Imprimir / Salvar PDF',
      engineGemini: 'Resumo IA (Gemini)',
      engineAnalytics: 'Síntese Cívica OndaClara',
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
      generateSummaryCta: 'Abrir Relatório Comunitário',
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
        'A OndaClara transforma relatos do dia a dia em um registro público transparente — e os sintetiza em um Relatório Comunitário em nome dos moradores.',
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
          strong: 'Relatório Comunitário para SABESP e governo:',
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
          body: 'Relatos individuais se unem em um Relatório Comunitário organizado para dialogar com clareza com a SABESP e órgãos públicos.',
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
      subtitle: 'Fale sobre o problema e nós selecionamos as categorias e os detalhes.',
      recordBtn: 'Gravar Voz',
      reRecordBtn: 'Regravar',
      stopAndFillBtn: 'Parar e Preencher',
      cancelBtn: 'Cancelar',
      decodingBtn: 'Decodificando...',
      listeningLabel: 'Ouvindo...',
      listeningPlaceholder: 'Fale naturalmente sobre o problema de água...',
      decodingStatus: 'Preenchendo categorias e detalhes a partir da sua voz...',
      filledTitle: 'Formulário preenchido com sua voz.',
      filledBody: (cats) => `Selecionado: ${cats}. Revise ou edite abaixo antes de enviar.`,
      anonymityNote:
        'O áudio da sua voz nunca é enviado ou salvo — apenas o texto decodificado preenche o formulário.',
      unsupportedBrowser: 'Entrada por voz compatível com Chrome, Edge e Safari.',
      errMicDenied: 'O acesso ao microfone foi bloqueado no navegador.',
      errNoSpeech: 'Nenhuma fala detectada. Tente novamente.',
      errRecordingFailed: 'Não foi possível iniciar a gravação. Verifique seu microfone.',
      errDecodeFailed: 'Não foi possível decodificar o relato por voz. Tente novamente.',
    },
    pageTitles: {
      submit: 'OndaClara — Registrar Problema de Água',
      board: 'OndaClara — Reclamações Públicas de Água',
      report: 'OndaClara — Relatório Comunitário de Água',
      about: 'OndaClara — Sobre Nós',
    },
  },

  es: {
    brandSub: BRAND_MOTTO,
    nav: {
      submit: 'Enviar Queja',
      board: 'Quejas Públicas',
      report: 'Informe Comunitario',
      about: 'Sobre Nosotros',
      noLogin: 'Sin registro',
      languageLabel: 'Idioma',
    },
    disclaimer: {
      badge: 'Independiente',
      stripPrefix: 'OndaClara es una plataforma comunitaria de agua y ',
      stripStrong: 'no está afiliada ni patrocinada por SABESP ni por ninguna agencia gubernamental',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Aviso legal: OndaClara es una iniciativa comunitaria independiente y no está afiliada, respaldada ni patrocinada por SABESP ni por ningún organismo municipal, estatal o federal.',
    },
    categories: {
      'Water Outage': 'Corte de Agua',
      'Low Water Pressure': 'Baja Presión de Agua',
      'Water Leaks & Burst Pipes': 'Fugas y Tuberías Rotas',
      'Water Quality': 'Calidad del Agua',
      'Sewage & Wastewater': 'Alcantarillado y Aguas Residuales',
      'Water Billing & Metering': 'Facturación y Medidor de Agua',
      'Water Customer Service': 'Atención al Cliente de Agua',
      'Other Water Issue': 'Otro Problema de Agua',
    },
    submit: {
      heading: 'Reporta un problema de agua',
      lead: 'Elige una o más categorías de agua, agrega detalles o fotos/videos y publícalo al instante — sin registro.',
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
        'Barrio o calle, cuándo empezó el problema o cualquier contexto útil...',
      detailsHint: 'Evita compartir documentos personales, correos o teléfonos completos.',
      mediaLabel: 'Fotos y Videos',
      filesCounter: (count, max, used, maxSize) =>
        `${count}/${max} archivos · ${used}/${maxSize}`,
      dropzonePreparing: 'Preparando tus archivos...',
      dropzoneMaxReached: 'Se alcanzó el máximo de 4 archivos adjuntos',
      dropzonePrompt: 'Arrastra fotos o videos aquí, o selecciona archivos',
      dropzoneSub: (maxTotal) =>
        `JPG, PNG, WebP, GIF · MP4, WebM, MOV · Máx. ${maxTotal} en total`,
      chooseMediaBtn: 'Agregar Fotos o Videos',
      photoBadge: 'Foto',
      videoBadge: 'Video',
      anonymousCheckbox: 'Publicar de forma anónima',
      displayNameLabel: 'Nombre público visible',
      displayNamePlaceholder: 'Nombre o iniciales mostrados junto a tu reporte',
      uploadingMedia: 'Subiendo...',
      validatingPublishing: 'Publicando...',
      submittingAsPrefix: 'Publicando como ',
      submittingAsSuffix: ' · Recibirás un código único de eliminación.',
      anonymousLabel: 'Anónimo',
      communityMemberLabel: 'Residente',
      publishingBtn: 'Publicando...',
      submitBtn: 'Enviar Queja',
      errSelectCategory: 'Selecciona al menos una categoría de agua.',
      errDetailsLength: (max) => `Los detalles adicionales deben tener ${max} caracteres o menos.`,
      errMediaLimit: (max) => `El tamaño total de los archivos supera el límite de ${max} por envío.`,
      errMediaProcessing: 'Espera mientras terminan de prepararse tus fotos o videos.',
    },
    board: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Quejas públicas de agua',
      lead: 'Filtra reportes de la comunidad, revisa fotos y videos o abre el Informe Comunitario.',
      fileComplaintBtn: 'Reportar Problema',
      generateReportBtn: 'Informe Comunitario',
      searchPlaceholder: 'Buscar palabra clave, categoría o barrio...',
      searchAria: 'Buscar quejas de agua',
      mediaOnlyBtn: 'Con archivos',
      sortNewest: 'Más recientes',
      sortOldest: 'Más antiguos',
      allCategories: 'Todas',
      loadErrorTitle: 'No se pudieron cargar las quejas',
      actionErrorTitle: 'Acción fallida',
      emptyTitle: 'Aún no hay quejas de agua',
      emptyBody:
        'Sé la primera persona en documentar un problema de agua en tu barrio. Los reportes aparecerán aquí de inmediato.',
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
      noDetailsPlaceholder: 'No se proporcionaron detalles adicionales.',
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
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Informe Comunitario para Gobierno y SABESP',
      lead: 'Resume automáticamente todas las quejas públicas de agua en un informe formal en nombre de los residentes.',
      timeframeLabel: 'Período',
      timeframeAll: 'Todos los reportes',
      timeframe30d: 'Últimos 30 días',
      timeframe7d: 'Últimos 7 días',
      generateBtn: 'Actualizar Informe',
      generatingBtn: 'Generando informe...',
      copyReportBtn: 'Copiar Informe Formal',
      copiedReportBtn: '¡Copiado!',
      printReportBtn: 'Imprimir / Guardar PDF',
      engineGemini: 'Resumen IA (Gemini)',
      engineAnalytics: 'Síntesis Cívica OndaClara',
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
      generateSummaryCta: 'Abrir Informe Comunitario',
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
        'OndaClara convierte las quejas diarias de agua en un registro público abierto y las resume en un Informe Comunitario claro en nombre de los residentes.',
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
          strong: 'Informe Comunitario para SABESP y gobierno:',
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
          body: 'Los reportes individuales se unen en un Informe Comunitario organizado para exigir respuestas claras a SABESP y al gobierno.',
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
      subtitle: 'Habla sobre el problema y elegiremos las categorías y detalles.',
      recordBtn: 'Grabar Voz',
      reRecordBtn: 'Regrabar',
      stopAndFillBtn: 'Detener y Llenar',
      cancelBtn: 'Cancelar',
      decodingBtn: 'Decodificando...',
      listeningLabel: 'Escuchando...',
      listeningPlaceholder: 'Describe tu problema de agua con naturalidad...',
      decodingStatus: 'Completando categorías y detalles con tu voz...',
      filledTitle: 'Formulario completado con tu voz.',
      filledBody: (cats) => `Seleccionado: ${cats}. Revisa o edita abajo antes de enviar.`,
      anonymityNote:
        'Tu grabación de voz nunca se sube ni se guarda — solo el texto decodificado llena el formulario.',
      unsupportedBrowser: 'Entrada de voz compatible con Chrome, Edge y Safari.',
      errMicDenied: 'El permiso del micrófono fue bloqueado en tu navegador.',
      errNoSpeech: 'No se detectó voz. Inténtalo de nuevo.',
      errRecordingFailed: 'No se pudo iniciar la grabación. Revisa tu micrófono.',
      errDecodeFailed: 'No se pudo decodificar tu reporte de voz. Inténtalo de nuevo.',
    },
    pageTitles: {
      submit: 'OndaClara — Reportar Problema de Agua',
      board: 'OndaClara — Quejas Públicas de Agua',
      report: 'OndaClara — Informe Comunitario de Agua',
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
    return bundle.categories[category as ComplaintCategory];
  }
  switch (category) {
    case 'Leaks & Pipe Damage':
      return bundle.categories['Water Leaks & Burst Pipes'];
    case 'Sewage & Sanitation':
      return bundle.categories['Sewage & Wastewater'];
    case 'Billing & Metering':
    case 'Billing':
      return bundle.categories['Water Billing & Metering'];
    case 'Customer Service':
    case 'Service':
      return bundle.categories['Water Customer Service'];
    default:
      return bundle.categories['Other Water Issue'];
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
