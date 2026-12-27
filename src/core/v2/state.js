const state = {
  lang: (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en',
  scanning: false,
  minimized: false,
  timeline: [],
  stopRequested: false,
  scrollReversed: true,
  resources: new Map(),
  resourceObserver: null,
  hooksInstalled: false,
  filter: 'ALL',
  search: '',
  statusTone: 'idle',
  statusText: '',
  progress: 0,
  sessionStartedAt: new Date().toISOString(),
  finishedAt: '',
  selectedKeys: new Set(),
  reelMeta: new Map(),
  conversationTitle: '',
  headerAvatar: '',
  threadUrl: window.location.href,
  originalFetch: null,
  originalXhrOpen: null,
  originalXhrSend: null,
  originalCreateObjectURL: null,
  dialogObserver: null,
  dialogCaptureTimer: null,
  pendingReelAssignments: [],
  scanOptions: {
    includeImages: true,
    includeAudio: true,
    includeReels: true,
    includeBinaryMedia: true
  },
  stats: {
    messages: 0,
    sent: 0,
    received: 0,
    audio: 0,
    reels: 0
  }
};

const els = {};
