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
    signIn: string;
    signOut: string;
    languageLabel: string;
  };
  navMobile: {
    submit: string;
    board: string;
    report: string;
    about: string;
  };
  disclaimer: {
    badge: string;
    stripPrefix: string;
    stripStrong: string;
    waterSafetyBadge: string;
    waterSafetyText: string;
    footerBrand: string;
    footerText: string;
  };
  auth: {
    signInBtn: string;
    openStandaloneBtn: string;
    dismissBtn: string;
    voiceLockedTitle: string;
    voiceLockedBody: string;
    reportLockedTitle: string;
    reportLockedBody: string;
  };
  categories: Record<ComplaintCategory, string>;
  submit: {
    heading: string;
    publishedTitle: string;
    publishedBodyPrefix: string;
    publishedBodySuffix: string;
    retentionNoticeTitle: string;
    retentionNoticeBody: (expiresDate: string) => string;
    viewBoardBtn: string;
    errorTitle: string;
    waterOnlyTitle: string;
    categoriesLabel: string;
    selectOnePlus: string;
    selectedCount: (n: number) => string;
    clearBtn: string;
    speakCategoryAria: (label: string) => string;
    stopSpeakingAria: (label: string) => string;
    detailsLabel: string;
    optionalBadge: string;
    detailsPlaceholder: string;
    detailsHint: string;
    mediaLabel: string;
    filesCounter: (
      count: number,
      max: number,
      used: string,
      maxSize: string
    ) => string;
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
    sortTrending: string;
    sortMostUpvoted: string;
    upvoteLabel: string;
    upvotedLabel: string;
    upvoteAria: (count: number) => string;
    upvoteSignInTooltip: string;
    upvoteErrorTitle: string;
    allCategories: string;
    loadErrorTitle: string;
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
    expiresOnLabel: (dateStr: string) => string;
    retentionBadge: string;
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
    shareBtn: string;
    shareModalTitle: string;
    shareModalSubtitle: string;
    sharePlatformWhatsapp: string;
    sharePlatformInstagram: string;
    sharePlatformFacebook: string;
    sharePlatformX: string;
    sharePlatformEmail: string;
    shareCopyLinkLabel: string;
    shareCopyBtn: string;
    shareCopiedBtn: string;
    shareInstagramPreparing: string;
    shareToastInstagramDesktop: string;
    shareToastInstagramDownloadedOnly: string;
    shareToastLinkCopied: string;
    shareInstagramBtn: string;
    sharingInstagramBtn: string;
    shareToastDownloadedAndCopied: string;
    shareToastDownloadedOnly: string;
    shareToastShared: string;
    shareError: string;
    engineGeminiUser: string;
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
      signIn: 'Sign in',
      signOut: 'Sign out',
      languageLabel: 'Language',
    },
    navMobile: {
      submit: 'Report',
      board: 'Board',
      report: 'Summary',
      about: 'About',
    },
    disclaimer: {
      badge: 'INDEPENDENT',
      stripPrefix: 'OndaClara is a community-run platform and is ',
      stripStrong:
        'NOT affiliated with, endorsed by, or sponsored by SABESP or any government agency',
      waterSafetyBadge: 'Water Safety Warning',
      waterSafetyText:
        'Community reports are not laboratory water tests. Any report of clean or clear water — or the absence of water-quality complaints — is NOT an indicator that water is safe to drink.',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Disclaimer: OndaClara is an independent community platform NOT affiliated with, endorsed by, or sponsored by SABESP or any municipal, state, or federal government agency.',
    },
    auth: {
      signInBtn: 'Sign in with Google',
      openStandaloneBtn: 'Open in Browser to Sign In',
      dismissBtn: 'Dismiss',
      voiceLockedTitle: 'Sign in to use Voice Reporting',
      voiceLockedBody:
        'You can still submit complaints manually without logging in. Sign in with Google to record your complaint by voice and automatically fill out the form.',
      reportLockedTitle: 'Sign in to generate the Community Report',
      reportLockedBody:
        'Sign in with Google to generate a structured Community Report summarizing resident water complaints for SABESP and public authorities.',
    },
    categories: {
      'Water Outage': 'Water Outage',
      'Low Water Pressure': 'Low Water Pressure',
      'Water Quality': 'Water Quality',
      'Other Water Issue': 'Other Water Issue',
    },
    submit: {
      heading: 'Report a water issue',
      publishedTitle: 'Complaint published',
      publishedBodyPrefix: 'Your water report tagged ',
      publishedBodySuffix: ' is now live on the Public Complaints board.',
      retentionNoticeTitle: 'Active for 30 days',
      retentionNoticeBody: (expiresDate) =>
        `Reports remain active on the public board for 30 days before automatically expiring (expires ${expiresDate}).`,
      viewBoardBtn: 'View Public Complaints',
      errorTitle: 'Please check your report',
      waterOnlyTitle: 'Water issues only',
      categoriesLabel: 'Water Categories',
      selectOnePlus: 'Select 1+',
      selectedCount: (n) => `${n} selected`,
      clearBtn: 'Clear',
      speakCategoryAria: (label) => `Read "${label}" aloud`,
      stopSpeakingAria: (label) => `Stop reading "${label}"`,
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
      submittingAsSuffix:
        ' · Reports remain active for 30 days before expiring automatically.',
      anonymousLabel: 'Anonymous',
      communityMemberLabel: 'Community Member',
      publishingBtn: 'Publishing...',
      submitBtn: 'Submit Complaint',
      errSelectCategory: 'Please select at least one water category.',
      errDetailsLength: (max) =>
        `Additional details must be ${max} characters or fewer.`,
      errMediaLimit: (max) =>
        `Total media size exceeds the ${max} limit per post.`,
      errMediaProcessing:
        'Please wait while your photos or videos finish preparing.',
    },
    board: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Public water complaints',
      lead: 'Showing active community water reports from the last 30 days. Reports expire automatically after 30 days.',
      fileComplaintBtn: 'Report Issue',
      generateReportBtn: 'Community Report',
      searchPlaceholder: 'Search keyword, water category, or neighborhood...',
      searchAria: 'Search water complaints',
      mediaOnlyBtn: 'With media',
      sortNewest: 'Newest first',
      sortOldest: 'Oldest first',
      sortTrending: 'Trending',
      sortMostUpvoted: 'Most upvoted',
      upvoteLabel: 'Upvote',
      upvotedLabel: 'Upvoted',
      upvoteAria: (count: number) => `Upvote this report (${count} ${count === 1 ? 'upvote' : 'upvotes'})`,
      upvoteSignInTooltip: 'Sign in with Google to upvote reports',
      upvoteErrorTitle: 'Could not update your upvote',
      allCategories: 'All',
      loadErrorTitle: 'Could not load complaints',
      emptyTitle: 'No active water complaints',
      emptyBody:
        'Be the first to report a water issue in your neighborhood. Submitted reports remain active here for 30 days.',
      emptyBtn: 'Submit the First Report',
      noMatchTitle: 'No matching complaints',
      noMatchBody: (total) =>
        `No entries matched your current filters. Reset filters to view all ${total} active reports.`,
      resetFiltersBtn: 'Reset Filters',
      showingMeta: (shown, total, catCount) =>
        `Showing ${shown} of ${total} active ${total === 1 ? 'report' : 'reports'} (30-day window)${
          catCount > 0
            ? ` · ${catCount} ${catCount === 1 ? 'category' : 'categories'}`
            : ''
        }`,
      clearFiltersBtn: 'Clear filters',
      noDetailsPlaceholder: 'No additional details provided.',
      postedBy: 'Posted by',
      attachmentsCount: (n) => `${n} ${n === 1 ? 'attachment' : 'attachments'}`,
      expiresOnLabel: (dateStr) => `Expires ${dateStr}`,
      retentionBadge: '30-day active window',
      justNow: 'Just now',
    },
    report: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Community Report for Government & SABESP',
      lead: 'Summarizes active public water complaints (up to 30 days) into a clear, formal report on behalf of residents.',
      timeframeLabel: 'Timeframe',
      timeframeAll: 'All active reports (30 days)',
      timeframe30d: 'Last 30 days',
      timeframe7d: 'Last 7 days',
      generateBtn: 'Generate Report',
      generatingBtn: 'Generating report...',
      copyReportBtn: 'Copy Formal Report',
      copiedReportBtn: 'Copied!',
      printReportBtn: 'Print / Save PDF',
      shareBtn: 'Share',
      shareModalTitle: 'Share report',
      shareModalSubtitle:
        'Share a live link with rich preview or save an Instagram Story card.',
      sharePlatformWhatsapp: 'WhatsApp',
      sharePlatformInstagram: 'Instagram',
      sharePlatformFacebook: 'Facebook',
      sharePlatformX: 'X',
      sharePlatformEmail: 'Email',
      shareCopyLinkLabel: 'Shareable link',
      shareCopyBtn: 'Copy',
      shareCopiedBtn: 'Copied!',
      shareInstagramPreparing: 'Preparing...',
      shareToastInstagramDesktop:
        'Link copied & Story card downloaded for Instagram',
      shareToastInstagramDownloadedOnly: 'Story card downloaded for Instagram',
      shareToastLinkCopied: 'Report link copied!',
      shareInstagramBtn: 'Share to Instagram',
      sharingInstagramBtn: 'Preparing image...',
      shareToastDownloadedAndCopied:
        'Report image downloaded & caption copied — ready to share on Instagram!',
      shareToastDownloadedOnly:
        'Report image downloaded — ready to share on Instagram!',
      shareToastShared: 'Ready to share on Instagram!',
      shareError:
        'Could not prepare the Instagram image. Please try again.',
      engineGeminiUser: 'Community Summary',
      engineAnalytics: 'Community Summary',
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
      emptyStateTitle: 'No active complaints to summarize yet',
      emptyStateBody:
        'Once residents submit water reports, OndaClara will summarize active reports from the last 30 days into a formal report for SABESP and public authorities.',
      emptyStateBtn: 'Submit a Water Report',
      errorTitle: 'Could not generate report',
    },
    about: {
      eyebrow: 'About OndaClara',
      heroTitle: 'Sua voz, Sua comunidade.',
      heroLead:
        'OndaClara is an independent community water ledger built so residents can document water outages, low pressure, and water quality issues clearly, visually, and collectively.',
      reportIssueCta: 'Report a Water Issue',
      viewReportsCta: (count) =>
        `View ${count} ${count === 1 ? 'Public Report' : 'Public Reports'}`,
      generateSummaryCta: 'Open Community Report',
      problemBadge: 'The Problem',
      problemTitle: 'Water disruptions vanish inside closed service queues',
      problemBody:
        'When neighborhoods face water shutoffs, low pressure, or discolored tap water, complaints usually disappear into private portals with zero public visibility.',
      problemList: [
        'Residents have no easy way to tell whether a water outage or pressure drop is isolated or affecting the whole neighborhood.',
        'Recurring water quality problems stay fragmented instead of forming a clear public record.',
        'Individual complaints are easy to overlook when there is no visual evidence or collective summary for public officials.',
      ],
      solutionBadge: 'Our Solution',
      solutionTitle: 'Accessible water tracking and collective resident reporting',
      solutionBody:
        'OndaClara turns everyday water complaints into an accessible, visual public record—and summarizes them into a clear Community Report on behalf of residents.',
      solutionList: [
        {
          strong: 'Accessible visual water categories:',
          text: 'Large pictograms with read-aloud audio let anyone report a water issue without needing to read or log in.',
        },
        {
          strong: 'Photo & video documentation:',
          text: 'Upload visual proof directly so murky water and dry taps speak for themselves.',
        },
        {
          strong: 'Community Report for SABESP & government:',
          text: 'Consolidate resident voices into an actionable, ready-to-share civic report.',
        },
      ],
      pillars: [
        {
          num: '01',
          title: 'Zero-Login Posting',
          body: 'Submit reports immediately without an account. Public posts never expose user IDs, and reports remain active for 30 days before automatically expiring.',
        },
        {
          num: '02',
          title: 'Accessible & Multilingual',
          body: 'Visual pictograms, read-aloud audio, and English, Portuguese, and Spanish support make reporting welcoming for every resident.',
        },
        {
          num: '03',
          title: 'Collective Resident Voice',
          body: 'Individual reports combine into an organized Community Report to help residents advocate clearly with SABESP and municipal authorities.',
        },
      ],
      disclaimerBadge: 'INDEPENDENT PLATFORM',
      disclaimerTitle: 'NOT sponsored by SABESP or any government agency',
      disclaimerBodyPrefix:
        'OndaClara is an independent community-driven platform. It is ',
      disclaimerBodyStrong:
        'NOT affiliated with, endorsed by, operated by, or sponsored by SABESP',
      disclaimerBodySuffix:
        ' (Companhia de Saneamento Básico do Estado de São Paulo) or any municipal, state, or federal government agency.',
      disclaimerSub:
        'Reports published on OndaClara create a public community record and do not automatically open an official utility ticket. For urgent water emergencies, please also contact official utility and municipal channels directly.',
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
      filledBody: (cats) =>
        `Selected: ${cats}. Review or edit below before submitting.`,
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
      signIn: 'Entrar',
      signOut: 'Sair',
      languageLabel: 'Idioma',
    },
    navMobile: {
      submit: 'Relatar',
      board: 'Mural',
      report: 'Resumo',
      about: 'Sobre',
    },
    disclaimer: {
      badge: 'INDEPENDENTE',
      stripPrefix: 'A OndaClara é uma plataforma comunitária e ',
      stripStrong:
        'NÃO é afiliada, endossada nem patrocinada pela SABESP ou por qualquer órgão governamental',
      waterSafetyBadge: 'Aviso de Segurança da Água',
      waterSafetyText:
        'Relatos comunitários não são análises laboratoriais. Qualquer relato de água limpa ou clara — ou a ausência de reclamações de qualidade — NÃO indica que a água seja segura para beber.',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Aviso legal: A OndaClara é uma plataforma comunitária independente e NÃO é afiliada, endossada ou patrocinada pela SABESP ou por qualquer órgão municipal, estadual ou federal.',
    },
    auth: {
      signInBtn: 'Entrar com Google',
      openStandaloneBtn: 'Abrir no Navegador para Entrar',
      dismissBtn: 'Fechar',
      voiceLockedTitle: 'Entre para usar o Relato por Voz',
      voiceLockedBody:
        'Você ainda pode enviar reclamações normalmente sem login. Entre com o Google para gravar sua reclamação por voz e preencher o formulário automaticamente.',
      reportLockedTitle: 'Entre para gerar o Relatório Comunitário',
      reportLockedBody:
        'Entre com o Google para gerar um Relatório Comunitário resumindo os relatos de água dos moradores para a SABESP e o poder público.',
    },
    categories: {
      'Water Outage': 'Falta de Água',
      'Low Water Pressure': 'Baixa Pressão de Água',
      'Water Quality': 'Qualidade da Água',
      'Other Water Issue': 'Outro Problema Hídrico',
    },
    submit: {
      heading: 'Registre um problema de água',
      publishedTitle: 'Reclamação publicada',
      publishedBodyPrefix: 'Seu registro em ',
      publishedBodySuffix:
        ' já está visível no mural de Reclamações Públicas.',
      retentionNoticeTitle: 'Ativo por 30 dias',
      retentionNoticeBody: (expiresDate) =>
        `Os relatos permanecem ativos no mural público por 30 dias antes de expirarem automaticamente (expira em ${expiresDate}).`,
      viewBoardBtn: 'Ver Reclamações Públicas',
      errorTitle: 'Verifique seu relato',
      waterOnlyTitle: 'Apenas problemas de água',
      categoriesLabel: 'Categorias de Água',
      selectOnePlus: 'Selecione 1+',
      selectedCount: (n) => `${n} selecionada${n === 1 ? '' : 's'}`,
      clearBtn: 'Limpar',
      speakCategoryAria: (label) => `Ouvir "${label}" em voz alta`,
      stopSpeakingAria: (label) => `Parar leitura de "${label}"`,
      detailsLabel: 'Detalhes adicionais',
      optionalBadge: 'Opcional',
      detailsPlaceholder:
        'Bairro ou rua, quando o problema começou ou qualquer detalhe útil...',
      detailsHint:
        'Evite publicar documentos pessoais, e-mails ou telefones completos.',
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
      submittingAsSuffix:
        ' · Os relatos permanecem ativos por 30 dias antes de expirarem automaticamente.',
      anonymousLabel: 'Anônimo',
      communityMemberLabel: 'Morador(a)',
      publishingBtn: 'Publicando...',
      submitBtn: 'Enviar Reclamação',
      errSelectCategory: 'Selecione pelo menos uma categoria de água.',
      errDetailsLength: (max) =>
        `Os detalhes adicionais devem ter no máximo ${max} caracteres.`,
      errMediaLimit: (max) =>
        `O tamanho total dos anexos ultrapassa o limite de ${max} por postagem.`,
      errMediaProcessing:
        'Aguarde enquanto suas fotos ou vídeos terminam de ser preparados.',
    },
    board: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Reclamações públicas de água',
      lead: 'Exibindo relatos ativos de água dos últimos 30 dias. Os relatos expiram automaticamente após 30 dias.',
      fileComplaintBtn: 'Registrar Problema',
      generateReportBtn: 'Relatório Comunitário',
      searchPlaceholder: 'Buscar palavra-chave, categoria ou bairro...',
      searchAria: 'Buscar reclamações de água',
      mediaOnlyBtn: 'Com mídia',
      sortNewest: 'Mais recentes',
      sortOldest: 'Mais antigas',
      sortTrending: 'Em alta',
      sortMostUpvoted: 'Mais apoiadas',
      upvoteLabel: 'Apoiar',
      upvotedLabel: 'Apoiado',
      upvoteAria: (count: number) => `Apoiar este relato (${count} ${count === 1 ? 'apoio' : 'apoios'})`,
      upvoteSignInTooltip: 'Entre com o Google para apoiar relatos',
      upvoteErrorTitle: 'Não foi possível atualizar seu apoio',
      allCategories: 'Todas',
      loadErrorTitle: 'Não foi possível carregar as reclamações',
      emptyTitle: 'Nenhuma reclamação ativa de água',
      emptyBody:
        'Seja a primeira pessoa a documentar um problema de água no seu bairro. Os relatos permanecem ativos aqui por 30 dias.',
      emptyBtn: 'Enviar o Primeiro Relato',
      noMatchTitle: 'Nenhuma reclamação encontrada',
      noMatchBody: (total) =>
        `Nenhum registro corresponde aos filtros selecionados. Limpe os filtros para ver todos os ${total} relatos ativos.`,
      resetFiltersBtn: 'Limpar Filtros',
      showingMeta: (shown, total, catCount) =>
        `Exibindo ${shown} de ${total} ${total === 1 ? 'relato ativo' : 'relatos ativos'} (janela de 30 dias)${
          catCount > 0
            ? ` · ${catCount} ${catCount === 1 ? 'categoria' : 'categorias'}`
            : ''
        }`,
      clearFiltersBtn: 'Limpar filtros',
      noDetailsPlaceholder: 'Nenhum detalhe adicional informado.',
      postedBy: 'Publicado por',
      attachmentsCount: (n) => `${n} ${n === 1 ? 'anexo' : 'anexos'}`,
      expiresOnLabel: (dateStr) => `Expira em ${dateStr}`,
      retentionBadge: 'Janela ativa de 30 dias',
      justNow: 'Agora mesmo',
    },
    report: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Relatório Comunitário para Governo e SABESP',
      lead: 'Consolida as reclamações públicas ativas de água (até 30 dias) em um relatório formal em nome dos moradores.',
      timeframeLabel: 'Período',
      timeframeAll: 'Todos os relatos ativos (30 dias)',
      timeframe30d: 'Últimos 30 dias',
      timeframe7d: 'Últimos 7 dias',
      generateBtn: 'Gerar Relatório',
      generatingBtn: 'Gerando relatório...',
      copyReportBtn: 'Copiar Relatório Formal',
      copiedReportBtn: 'Copiado!',
      printReportBtn: 'Imprimir / Salvar PDF',
      shareBtn: 'Compartilhar',
      shareModalTitle: 'Compartilhar relatório',
      shareModalSubtitle:
        'Compartilhe o link com prévia ou baixe o cartão Story para Instagram.',
      sharePlatformWhatsapp: 'WhatsApp',
      sharePlatformInstagram: 'Instagram',
      sharePlatformFacebook: 'Facebook',
      sharePlatformX: 'X',
      sharePlatformEmail: 'E-mail',
      shareCopyLinkLabel: 'Link compartilhável',
      shareCopyBtn: 'Copiar',
      shareCopiedBtn: 'Copiado!',
      shareInstagramPreparing: 'Preparando...',
      shareToastInstagramDesktop:
        'Link copiado e cartão Story baixado para o Instagram',
      shareToastInstagramDownloadedOnly: 'Cartão Story baixado para o Instagram',
      shareToastLinkCopied: 'Link do relatório copiado!',
      shareInstagramBtn: 'Compartilhar no Instagram',
      sharingInstagramBtn: 'Preparando imagem...',
      shareToastDownloadedAndCopied:
        'Imagem do relatório baixada e legenda copiada — pronta para compartilhar no Instagram!',
      shareToastDownloadedOnly:
        'Imagem do relatório baixada — pronta para compartilhar no Instagram!',
      shareToastShared: 'Pronto para compartilhar no Instagram!',
      shareError:
        'Não foi possível preparar a imagem para o Instagram. Tente novamente.',
      engineGeminiUser: 'Resumo Comunitário',
      engineAnalytics: 'Resumo Comunitário',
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
      emptyStateTitle: 'Ainda não há reclamações ativas para resumir',
      emptyStateBody:
        'Assim que moradores registrarem ocorrências de água, a OndaClara consolidará aqui os relatos ativos dos últimos 30 dias em um relatório formal para a SABESP e o governo.',
      emptyStateBtn: 'Registrar Problema de Água',
      errorTitle: 'Não foi possível gerar o relatório',
    },
    about: {
      eyebrow: 'Sobre a OndaClara',
      heroTitle: 'Sua voz, Sua comunidade.',
      heroLead:
        'A OndaClara é uma plataforma comunitária independente criada para que moradores documentem falta de água, baixa pressão e qualidade da água com clareza, provas visuais e força coletiva.',
      reportIssueCta: 'Registrar Problema de Água',
      viewReportsCta: (count) =>
        `Ver ${count} ${count === 1 ? 'Relato Público' : 'Relatos Públicos'}`,
      generateSummaryCta: 'Abrir Relatório Comunitário',
      problemBadge: 'O Problema',
      problemTitle: 'Problemas de água somem em protocolos fechados',
      problemBody:
        'Quando bairros enfrentam falta de água, baixa pressão ou água turva, as reclamações individuais ficam presas em sistemas privados sem visibilidade pública.',
      problemList: [
        'Moradores não conseguem saber facilmente se a falta de água atinge apenas uma casa ou todo o bairro.',
        'Problemas recorrentes de qualidade da água ficam dispersos sem formar um histórico público.',
        'Queixas isoladas perdem força quando não há provas visuais nem um relatório consolidado para cobrar soluções.',
      ],
      solutionBadge: 'Nossa Solução',
      solutionTitle: 'Transparência hídrica acessível e voz coletiva',
      solutionBody:
        'A OndaClara transforma relatos do dia a dia em um registro público acessível — e os resume em um Relatório Comunitário em nome dos moradores.',
      solutionList: [
        {
          strong: 'Categorias visuais acessíveis:',
          text: 'Pictogramas grandes com áudio de leitura permitem registrar problemas de água sem precisar ler ou fazer login.',
        },
        {
          strong: 'Provas em foto e vídeo:',
          text: 'Anexe imagens e vídeos curtos para mostrar a realidade nas torneiras.',
        },
        {
          strong: 'Relatório Comunitário para SABESP e governo:',
          text: 'Reúna os relatos em um documento objetivo pronto para envio às autoridades.',
        },
      ],
      pillars: [
        {
          num: '01',
          title: 'Envio Sem Login',
          body: 'Publique na hora sem conta. Nenhum ID de usuário fica exposto no mural e os relatos permanecem ativos por 30 dias antes de expirarem automaticamente.',
        },
        {
          num: '02',
          title: 'Acessível e Multilíngue',
          body: 'Pictogramas, leitura em voz alta e suporte em Português, Inglês e Espanhol para toda a comunidade.',
        },
        {
          num: '03',
          title: 'Voz Coletiva da Comunidade',
          body: 'Relatos individuais se unem em um Relatório Comunitário organizado para dialogar com clareza com a SABESP e órgãos públicos.',
        },
      ],
      disclaimerBadge: 'PLATAFORMA INDEPENDENTE',
      disclaimerTitle: 'NÃO patrocinado pela SABESP ou por órgãos do governo',
      disclaimerBodyPrefix:
        'A OndaClara é uma plataforma comunitária independente. Ela ',
      disclaimerBodyStrong:
        'NÃO é afiliada, endossada, operada nem patrocinada pela SABESP',
      disclaimerBodySuffix:
        ' (Companhia de Saneamento Básico do Estado de São Paulo) nem por qualquer órgão municipal, estadual ou federal.',
      disclaimerSub:
        'Os relatos publicados na OndaClara formam um registro comunitário público e não abrem protocolo oficial na concessionária. Em casos urgentes, acione também os canais oficiais.',
    },
    voice: {
      title: 'Grave sua reclamação por voz',
      privacyBadge: 'Áudio nunca salvo',
      subtitle:
        'Fale sobre o problema e nós selecionamos as categorias e os detalhes.',
      recordBtn: 'Gravar Voz',
      reRecordBtn: 'Regravar',
      stopAndFillBtn: 'Parar e Preencher',
      cancelBtn: 'Cancelar',
      decodingBtn: 'Decodificando...',
      listeningLabel: 'Ouvindo...',
      listeningPlaceholder: 'Fale naturalmente sobre o problema de água...',
      decodingStatus: 'Preenchendo categorias e detalhes a partir da sua voz...',
      filledTitle: 'Formulário preenchido com sua voz.',
      filledBody: (cats) =>
        `Selecionado: ${cats}. Revise ou edite abaixo antes de enviar.`,
      anonymityNote:
        'O áudio da sua voz nunca é enviado ou salvo — apenas o texto decodificado preenche o formulário.',
      unsupportedBrowser:
        'Entrada por voz compatível com Chrome, Edge e Safari.',
      errMicDenied: 'O acesso ao microfone foi bloqueado no navegador.',
      errNoSpeech: 'Nenhuma fala detectada. Tente novamente.',
      errRecordingFailed:
        'Não foi possível iniciar a gravação. Verifique seu microfone.',
      errDecodeFailed:
        'Não foi possível decodificar o relato por voz. Tente novamente.',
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
      signIn: 'Iniciar sesión',
      signOut: 'Salir',
      languageLabel: 'Idioma',
    },
    navMobile: {
      submit: 'Reportar',
      board: 'Muro',
      report: 'Informe',
      about: 'Acerca',
    },
    disclaimer: {
      badge: 'INDEPENDIENTE',
      stripPrefix: 'OndaClara es una plataforma comunitaria y ',
      stripStrong:
        'NO está afiliada, respaldada ni patrocinada por SABESP ni por ninguna agencia gubernamental',
      waterSafetyBadge: 'Advertencia de Seguridad del Agua',
      waterSafetyText:
        'Los reportes comunitarios no son pruebas de laboratorio. Cualquier reporte de agua limpia o clara — o la ausencia de quejas de calidad — NO indica que el agua sea segura para beber.',
      footerBrand: 'OndaClara — Sua voz, Sua comunidade.',
      footerText:
        'Aviso legal: OndaClara es una plataforma comunitaria independiente y NO está afiliada, respaldada ni patrocinada por SABESP ni por ningún organismo municipal, estatal o federal.',
    },
    auth: {
      signInBtn: 'Iniciar sesión con Google',
      openStandaloneBtn: 'Abrir en Navegador para Iniciar Sesión',
      dismissBtn: 'Cerrar',
      voiceLockedTitle: 'Inicia sesión para usar el Reporte por Voz',
      voiceLockedBody:
        'Aún puedes enviar quejas manualmente sin iniciar sesión. Inicia sesión con Google para grabar tu queja por voz y completar el formulario automáticamente.',
      reportLockedTitle: 'Inicia sesión para generar el Informe Comunitario',
      reportLockedBody:
        'Inicia sesión con Google para generar un Informe Comunitario que resume los reportes de agua de los residentes para SABESP y autoridades públicas.',
    },
    categories: {
      'Water Outage': 'Corte de Agua',
      'Low Water Pressure': 'Baja Presión de Agua',
      'Water Quality': 'Calidad del Agua',
      'Other Water Issue': 'Otro Problema de Agua',
    },
    submit: {
      heading: 'Reporta un problema de agua',
      publishedTitle: 'Queja publicada',
      publishedBodyPrefix: 'Tu reporte en ',
      publishedBodySuffix:
        ' ya está publicado en el tablero de Quejas Públicas.',
      retentionNoticeTitle: 'Activo por 30 días',
      retentionNoticeBody: (expiresDate) =>
        `Los reportes permanecen activos en el tablero público durante 30 días antes de expirar automáticamente (expira el ${expiresDate}).`,
      viewBoardBtn: 'Ver Quejas Públicas',
      errorTitle: 'Revisa tu reporte',
      waterOnlyTitle: 'Solo reportes de agua',
      categoriesLabel: 'Categorías de Agua',
      selectOnePlus: 'Selecciona 1+',
      selectedCount: (n) => `${n} seleccionada${n === 1 ? '' : 's'}`,
      clearBtn: 'Limpiar',
      speakCategoryAria: (label) => `Escuchar "${label}" en voz alta`,
      stopSpeakingAria: (label) => `Detener lectura de "${label}"`,
      detailsLabel: 'Detalles adicionales',
      optionalBadge: 'Opcional',
      detailsPlaceholder:
        'Barrio o calle, cuándo empezó el problema o cualquier contexto útil...',
      detailsHint:
        'Evita compartir documentos personales, correos o teléfonos completos.',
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
      submittingAsSuffix:
        ' · Los reportes permanecen activos durante 30 días antes de expirar automáticamente.',
      anonymousLabel: 'Anónimo',
      communityMemberLabel: 'Residente',
      publishingBtn: 'Publicando...',
      submitBtn: 'Enviar Queja',
      errSelectCategory: 'Selecciona al menos una categoría de agua.',
      errDetailsLength: (max) =>
        `Los detalles adicionales deben tener ${max} caracteres o menos.`,
      errMediaLimit: (max) =>
        `El tamaño total de los archivos supera el límite de ${max} por envío.`,
      errMediaProcessing:
        'Espera mientras terminan de prepararse tus fotos o videos.',
    },
    board: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Quejas públicas de agua',
      lead: 'Mostrando reportes comunitarios activos de agua de los últimos 30 días. Los reportes expiran automáticamente después de 30 días.',
      fileComplaintBtn: 'Reportar Problema',
      generateReportBtn: 'Informe Comunitario',
      searchPlaceholder: 'Buscar palabra clave, categoría o barrio...',
      searchAria: 'Buscar quejas de agua',
      mediaOnlyBtn: 'Con archivos',
      sortNewest: 'Más recientes',
      sortOldest: 'Más antiguos',
      sortTrending: 'Tendencia',
      sortMostUpvoted: 'Más apoyados',
      upvoteLabel: 'Apoyar',
      upvotedLabel: 'Apoyado',
      upvoteAria: (count: number) => `Apoyar este reporte (${count} ${count === 1 ? 'apoyo' : 'apoyos'})`,
      upvoteSignInTooltip: 'Inicia sesión con Google para apoyar reportes',
      upvoteErrorTitle: 'No se pudo actualizar tu apoyo',
      allCategories: 'Todas',
      loadErrorTitle: 'No se pudieron cargar las quejas',
      emptyTitle: 'No hay quejas de agua activas',
      emptyBody:
        'Sé la primera persona en documentar un problema de agua en tu barrio. Los reportes enviados permanecen activos aquí durante 30 días.',
      emptyBtn: 'Enviar el Primer Reporte',
      noMatchTitle: 'No hay reportes coincidentes',
      noMatchBody: (total) =>
        `Ningún registro coincide con tus filtros actuales. Restablece los filtros para ver los ${total} reportes activos.`,
      resetFiltersBtn: 'Restablecer Filtros',
      showingMeta: (shown, total, catCount) =>
        `Mostrando ${shown} de ${total} ${total === 1 ? 'reporte activo' : 'reportes activos'} (ventana de 30 días)${
          catCount > 0
            ? ` · ${catCount} ${catCount === 1 ? 'categoría' : 'categorías'}`
            : ''
        }`,
      clearFiltersBtn: 'Limpiar filtros',
      noDetailsPlaceholder: 'No se proporcionaron detalles adicionales.',
      postedBy: 'Publicado por',
      attachmentsCount: (n) => `${n} ${n === 1 ? 'adjunto' : 'adjuntos'}`,
      expiresOnLabel: (dateStr) => `Expira el ${dateStr}`,
      retentionBadge: 'Ventana activa de 30 días',
      justNow: 'Ahora mismo',
    },
    report: {
      kicker: 'Sua voz, Sua comunidade.',
      heading: 'Informe Comunitario para Gobierno y SABESP',
      lead: 'Resume las quejas públicas activas de agua (hasta 30 días) en un informe formal en nombre de los residentes.',
      timeframeLabel: 'Período',
      timeframeAll: 'Todos los reportes activos (30 días)',
      timeframe30d: 'Últimos 30 días',
      timeframe7d: 'Últimos 7 días',
      generateBtn: 'Generar Informe',
      generatingBtn: 'Generando informe...',
      copyReportBtn: 'Copiar Informe Formal',
      copiedReportBtn: '¡Copiado!',
      printReportBtn: 'Imprimir / Guardar PDF',
      shareBtn: 'Compartir',
      shareModalTitle: 'Compartir informe',
      shareModalSubtitle:
        'Comparte el enlace con vista previa o guarda la tarjeta Story para Instagram.',
      sharePlatformWhatsapp: 'WhatsApp',
      sharePlatformInstagram: 'Instagram',
      sharePlatformFacebook: 'Facebook',
      sharePlatformX: 'X',
      sharePlatformEmail: 'Correo',
      shareCopyLinkLabel: 'Enlace para compartir',
      shareCopyBtn: 'Copiar',
      shareCopiedBtn: '¡Copiado!',
      shareInstagramPreparing: 'Preparando...',
      shareToastInstagramDesktop:
        'Enlace copiado y tarjeta Story descargada para Instagram',
      shareToastInstagramDownloadedOnly: 'Tarjeta Story descargada para Instagram',
      shareToastLinkCopied: '¡Enlace del informe copiado!',
      shareInstagramBtn: 'Compartir en Instagram',
      sharingInstagramBtn: 'Preparando imagen...',
      shareToastDownloadedAndCopied:
        'Imagen del informe descargada y texto copiado — ¡listo para compartir en Instagram!',
      shareToastDownloadedOnly:
        'Imagen del informe descargada — ¡listo para compartir en Instagram!',
      shareToastShared: '¡Listo para compartir en Instagram!',
      shareError:
        'No se pudo preparar la imagen para Instagram. Inténtalo de nuevo.',
      engineGeminiUser: 'Resumen Comunitario',
      engineAnalytics: 'Resumen Comunitario',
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
      emptyStateTitle: 'Aún no hay quejas activas para resumir',
      emptyStateBody:
        'Cuando los residentes envíen reportes de agua, OndaClara sintetizará aquí los reportes activos de los últimos 30 días en un informe formal para SABESP y el gobierno.',
      emptyStateBtn: 'Enviar un Reporte de Agua',
      errorTitle: 'No se pudo generar el informe',
    },
    about: {
      eyebrow: 'Sobre OndaClara',
      heroTitle: 'Sua voz, Sua comunidade.',
      heroLead:
        'OndaClara es una plataforma comunitaria independiente creada para que los residentes documenten cortes de agua, baja presión y calidad del agua de forma clara, visual y colectiva.',
      reportIssueCta: 'Reportar Problema de Agua',
      viewReportsCta: (count) =>
        `Ver ${count} ${count === 1 ? 'Reporte Público' : 'Reportes Públicos'}`,
      generateSummaryCta: 'Abrir Informe Comunitario',
      problemBadge: 'El Problema',
      problemTitle: 'Los problemas de agua desaparecen en colas privadas',
      problemBody:
        'Cuando los vecindarios sufren cortes de agua, baja presión o agua turbia, las quejas quedan ocultas en portales cerrados sin visibilidad pública.',
      problemList: [
        'Los vecinos no pueden saber fácilmente si un corte o baja presión afecta solo a su hogar o a todo el barrio.',
        'Los problemas recurrentes de calidad del agua quedan dispersos sin registro público.',
        'Las quejas aisladas son fáciles de ignorar sin evidencia visual ni un informe colectivo para las autoridades.',
      ],
      solutionBadge: 'Nuestra Solución',
      solutionTitle: 'Transparencia hídrica accesible e informes colectivos',
      solutionBody:
        'OndaClara convierte las quejas diarias de agua en un registro público accesible y las resume en un Informe Comunitario en nombre de los residentes.',
      solutionList: [
        {
          strong: 'Categorías visuales accesibles:',
          text: 'Pictogramas grandes con audio de lectura permiten reportar sin necesidad de leer o iniciar sesión.',
        },
        {
          strong: 'Evidencia en foto y video:',
          text: 'Sube pruebas visuales para mostrar agua turbia o grifos secos.',
        },
        {
          strong: 'Informe Comunitario para SABESP y gobierno:',
          text: 'Consolida las voces de los residentes en un documento claro y accionable.',
        },
      ],
      pillars: [
        {
          num: '01',
          title: 'Envío Sin Registro',
          body: 'Publica de inmediato sin cuenta. No se exponen identificadores de usuario y los reportes permanecen activos durante 30 días antes de expirar automáticamente.',
        },
        {
          num: '02',
          title: 'Accesible y Multilingüe',
          body: 'Pictogramas visuales, audio de lectura y soporte en Español, Portugués e Inglés para cada residente.',
        },
        {
          num: '03',
          title: 'Voz Comunitaria Colectiva',
          body: 'Los reportes individuales se unen en un Informe Comunitario organizado para exigir respuestas claras a SABESP y al gobierno.',
        },
      ],
      disclaimerBadge: 'PLATAFORMA INDEPENDIENTE',
      disclaimerTitle: 'NO patrocinado por SABESP ni por agencias gubernamentales',
      disclaimerBodyPrefix: 'OndaClara es una plataforma comunitaria independiente. ',
      disclaimerBodyStrong:
        'NO está afiliada, respaldada, operada ni patrocinada por SABESP',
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
      filledBody: (cats) =>
        `Seleccionado: ${cats}. Revisa o edita abajo antes de enviar.`,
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
  return bundle.categories['Other Water Issue'];
}

export function getBcp47ForLanguage(lang: SupportedLanguage): string {
  if (lang === 'pt') return 'pt-BR';
  if (lang === 'es') return 'es-ES';
  return 'en-US';
}

export function detectInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const urlLang = new URLSearchParams(window.location.search)
      .get('lang')
      ?.trim()
      .toLowerCase();
    if (urlLang === 'en' || urlLang === 'pt' || urlLang === 'es') {
      return urlLang;
    }
  } catch {
    // Ignore malformed query string errors
  }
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
