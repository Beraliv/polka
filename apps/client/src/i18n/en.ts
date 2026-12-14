/**
 * Every user-facing phrase in the client, grouped by the page or component
 * that renders it. This is the single source for copy: components must not
 * contain hard-coded user-facing strings.
 *
 * All values are plain strings. `$name` placeholders (e.g. `$currentPage`)
 * are substituted by `i18n(key, options)` from the options object, so each
 * language controls its own word order.
 *
 * Keys used exclusively as `aria-label`s carry an `aria` prefix.
 */
export const en = {
  home: {
    addFromDeviceButton: 'Add from device',
    addFromNasButton: 'Add from NAS',
    appTitle: 'Polka',
    chatTooltip: 'Chat with the AI',
    emptyStateText: 'No books yet — tap "$addFromDevice" or "$addFromNas" to add one',
    finishedShelfHeading: 'Finished',
    missingSmbConfigError:
      'No SMB configuration found. Add your NAS credentials in Settings and re-open this book to continue reading',
    missingSmbPathError:
      'Re-open this book using "$addFromDevice" or "$addFromNas" to continue reading',
    readingShelfHeading: 'Reading',
    settingsTooltip: 'Settings',
    unsupportedFormatError: 'Only EPUB and FB2 files are supported',
  },
  chat: {
    backTooltip: 'Back',
    emptyStateText:
      'Ask the AI anything — translations, book recommendations, or general questions.',
    placeholder: 'Message the AI…',
    replyCutOffNotice: 'The reply was cut off because it got too long.',
    replyDeclinedNotice: 'The AI declined to answer this message.',
    sendButton: 'Send',
    title: 'Chat',
  },
  bookCard: {
    coverAlt: 'Cover of $bookName',
    finished: 'Finished',
    pageOfTotal: 'Page $currentPage of $totalPages, $percent%',
    redownloadTooltip: 'Tap to re-download from NAS',
    removeTooltip: 'Remove',
    totalPages: '$totalPages pages',
  },
  icons: {
    ariaHeartLabel: 'love',
  },
  fileBrowser: {
    closeTooltip: 'Close',
    goUpTooltip: 'Go up',
    sizeKilobytes: '$kilobytes KB',
    sizeMegabytes: '$megabytes MB',
  },
  reader: {
    ariaCloseFullscreenImage: 'Close full screen image',
    ariaCloseNote: 'Close footnote',
    ariaCloseToc: 'Close table of contents',
    backTooltip: 'Back',
    closeTooltip: 'Close',
    copyTooltip: 'Copy',
    explainTooltip: 'Explain',
    nextPage: 'Next page',
    previousPage: 'Previous page',
    searchInWebTooltip: 'Search in Web',
    spritzTooltip: 'Spritz reading mode',
    tocTitle: 'Contents',
    tocTooltip: 'Table of contents',
  },
  explanation: {
    ariaClose: 'Close explanation',
    cutOffNotice: 'The explanation was cut off because it got too long.',
    declinedNotice: 'The AI declined to explain this passage.',
    pendingStatus: 'Explaining…',
    title: 'Explanation',
  },
  settings: {
    activeProviderLabel: 'Active provider',
    aiConfigurationLabel: 'AI Configuration',
    aiProviderHint:
      'The AI service that answers the Chat page and explains selected text. Each one needs its API key set on the server.',
    backTooltip: 'Back',
    billingLinkLabel: 'Manage billing',
    clientVersion: 'Polka client v$version',
    connectionSuccessful: 'Connection successful',
    developedBy: 'by Alexey',
    developedWith: 'developed with',
    developerLabel: 'Developer',
    disconnectNasButton: 'Disconnect NAS',
    explanationGroupLabel: 'Explanation',
    explanationLanguageHint:
      'The AI explains the text you select in the reader in this language, whatever language the book is in.',
    forceRestartButton: 'Force Restart',
    forceRestartHint: 'Reloads the app right away. Useful if it feels stuck after an update.',
    githubLinkLabel: 'GitHub',
    ipAddressLabel: 'IP Address',
    ipAddressPlaceholder: '192.168.1.100',
    languageLabel: 'Language',
    nasConfigLabel: 'NAS Configuration',
    passwordLabel: 'Password',
    passwordPlaceholder: 'password',
    passwordUpdatePlaceholder: '(re-enter to update)',
    portLabel: 'Port',
    portPlaceholder: '445',
    providerGroupLabel: 'Provider',
    readingLabel: 'Reading',
    spritzEnabledLabel: 'Spritz reading mode',
    spritzGroupLabel: 'Spritz',
    spritzHint:
      'Shows one word at a time at a steady pace, for reading without turning pages. Open it from the reader header.',
    saveButton: 'Save',
    serverUrlHint:
      'Address of your self-hosted Polka server. Leave blank when the app is served from the same server.',
    serverUrlLabel: 'Server URL',
    serverUrlPlaceholder: 'http://192.168.1.100:3000',
    serverVersion: 'server v$version',
    shareNameLabel: 'Share Name',
    shareNamePlaceholder: 'books',
    testConnectionButton: 'Test Connection',
    testingButton: 'Testing…',
    title: 'Settings',
    usernameLabel: 'Username',
    usernamePlaceholder: 'username',
  },
  spritz: {
    close: 'Close',
    endOfBook: 'End of book',
    faster: 'Faster',
    nextSentence: 'Next sentence',
    pageOfTotal: 'Page $page of $total',
    pause: 'Pause',
    play: 'Play',
    previousSentence: 'Previous sentence',
    slower: 'Slower',
    speedValue: '$wpm wpm',
  },
} as const;
