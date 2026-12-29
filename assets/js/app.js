/*
 * 命运之轮 · 塔罗占卜 —— 交互逻辑
 * 无依赖、无网络请求；所有状态与定时器集中管理，避免快速连点/切牌阵时的竞态。
 */
(function () {
  'use strict';

  const CARDS = window.TAROT_CARDS || [];
  if (!CARDS.length) { console.error('tarot: 缺少牌义数据 (assets/js/cards.js)'); return; }

  // ── 牌阵配置 ──────────────────────────────────────────────
  // positions 的顺序 = 选牌/翻牌顺序；cross 通过 areas 指定网格位置
  const SPREADS = {
    single: {
      name: '单张指引', count: 1, positions: ['启示'],
      hint: '单张指引 · 一张牌，回应此刻最需要听见的话'
    },
    three: {
      name: '时间流三牌', count: 3, positions: ['过往', '当下', '未来'],
      hint: '时间流三牌 · 过往 → 当下 → 未来'
    },
    guidance: {
      name: '三牌指引', count: 3, positions: ['现状', '阻碍', '建议'],
      hint: '三牌指引 · 现状 → 阻碍 → 建议'
    },
    cross: {
      name: '五牌十字', count: 5, positions: ['过去', '现状', '阻碍', '建议', '未来'],
      areas: ['left', 'mid', 'top', 'bottom', 'right'],
      hint: '五牌十字 · 中心是现状，上下左右给出方向'
    },
    daily: {
      name: '今日一牌', count: 1, positions: ['今日讯息'],
      hint: '今日一牌 · 由今天的日期为你锁定一张牌，每天都可来看看'
    }
  };

  const STORAGE_KEY = 'tarot-reading.history.v1';
  const HISTORY_LIMIT = 20;
  const QUESTION_MAX = 60;
  const SHUFFLE_MS = 700;
  const FLIP_TO_READING_MS = 900;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => (prefersReducedMotion.matches ? 'auto' : 'smooth');

  // ── DOM ───────────────────────────────────────────────────
  const $ = (sel, root) => (root || document).querySelector(sel);
  const els = {
    deckArea: $('#deckArea'),
    revealArea: $('#revealArea'),
    instruction: $('#instruction'),
    spreadHint: $('#spreadHint'),
    modeBtns: Array.from(document.querySelectorAll('.mode-btn')),
    questionField: $('#questionField'),
    questionInput: $('#questionInput'),
    reading: $('#reading'),
    readingEyebrow: $('#readingEyebrow'),
    readingTitle: $('#readingTitle'),
    readingDate: $('#readingDate'),
    readingQuestion: $('#readingQuestion'),
    readingChips: $('#readingChips'),
    summaryText: $('#summaryText'),
    readingList: $('#readingList'),
    copyBtn: $('#copyBtn'),
    againBtn: $('#againBtn'),
    historyBtn: $('#historyBtn'),
    historyCount: $('#historyCount'),
    historyDialog: $('#historyDialog'),
    historyList: $('#historyList'),
    historyCloseBtn: $('#historyCloseBtn'),
    historyClearBtn: $('#historyClearBtn'),
    liveRegion: $('#liveRegion')
  };

  // ── 状态 ──────────────────────────────────────────────────
  const state = {
    spreadId: 'three',
    screen: 'deck',        // deck | fan | reveal | reading
    fanCards: [],          // [{ card, isReversed }] 当前选牌区展示的全部 22 张
    selected: [],          // 已选中的扇面索引（按选择顺序）
    drawn: [],             // [{ card, isReversed, position }]
    flippedCount: 0,
    busy: false,           // 洗牌动画期间锁定输入
    daily: null,           // 今日一牌 { key, label, card, isReversed }
    view: null,            // 当前展示的解读（用于复制 / 回看）
    timers: new Set(),
    token: 0               // 每次重置自增，使旧异步回调失效
  };

  // ── 通用小工具 ─────────────────────────────────────────────
  function pad(n) { return String(n).padStart(2, '0'); }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function announce(message) {
    if (!els.liveRegion) return;
    els.liveRegion.textContent = '';
    window.setTimeout(() => { els.liveRegion.textContent = message; }, 30);
  }

  function later(fn, ms) {
    const id = window.setTimeout(() => { state.timers.delete(id); fn(); }, ms);
    state.timers.add(id);
    return id;
  }

  function clearTimers() {
    state.timers.forEach(id => window.clearTimeout(id));
    state.timers.clear();
  }

  function debounce(fn, ms) {
    let id = 0;
    return function () {
      window.clearTimeout(id);
      id = window.setTimeout(fn, ms);
    };
  }

  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function formatDateTime(ts, withTime) {
    const d = new Date(ts);
    const date = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    return withTime ? `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}` : date;
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  }

  function scrollToEl(el) {
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top - 18;
    window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
  }

  // 今日一牌：同一天、同一台设备得到同一张牌（本地日期 + 确定性哈希）
  function fnv1a(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDaily() {
    const now = new Date();
    const key = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const rnd = mulberry32(fnv1a('wheel-of-fortune|' + key));
    const card = CARDS[Math.floor(rnd() * CARDS.length)];
    const isReversed = rnd() < 0.5;
    const label = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    return { key, label, card, isReversed };
  }

  function readQuestion() {
    if (state.spreadId === 'daily') return '';
    return (els.questionInput.value || '').replace(/\s+/g, ' ').trim().slice(0, QUESTION_MAX);
  }

  // ═══════════════════════════════════════════════════════════
  //  牌阵切换 / 回合重置
  // ═══════════════════════════════════════════════════════════
  function syncModeUI() {
    const spread = SPREADS[state.spreadId];
    els.modeBtns.forEach(btn => {
      const on = btn.dataset.spread === state.spreadId;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    els.questionField.hidden = state.spreadId === 'daily';
    els.spreadHint.textContent = spread ? spread.hint : '';
  }

  function hideReading() {
    els.reading.classList.remove('active');
    els.reading.style.display = 'none';
    els.reading.setAttribute('aria-hidden', 'true');
    els.copyBtn.textContent = '复制文字解读';
  }

  function resetRound(opts) {
    opts = opts || {};
    state.token++;
    clearTimers();
    state.busy = false;
    state.screen = 'deck';
    state.fanCards = [];
    state.selected = [];
    state.drawn = [];
    state.flippedCount = 0;
    state.daily = null;
    state.view = null;

    hideReading();
    els.revealArea.innerHTML = '';
    els.revealArea.classList.remove('active');
    els.instruction.classList.remove('is-hidden', 'is-muted');
    els.instruction.innerHTML = state.spreadId === 'daily'
      ? '今日一牌，是今天为你预留的那一张<br>轻触牌堆，翻开今日讯息'
      : '静心凝神，在心中默念你想问的事';

    renderDeck();
    if (opts.scroll) scrollToTop();
    if (opts.focusPile) {
      const pile = $('#deckPile');
      if (pile) pile.focus({ preventScroll: true });
    }
  }

  function setSpread(id, opts) {
    if (!SPREADS[id]) return;
    opts = opts || {};
    state.spreadId = id;
    syncModeUI();
    resetRound({ scroll: opts.scroll !== false });
    announce(`已切换到${SPREADS[id].name}`);
  }

  // ═══════════════════════════════════════════════════════════
  //  牌堆
  // ═══════════════════════════════════════════════════════════
  function renderDeck() {
    const daily = state.spreadId === 'daily';
    const stacks = '<span class="stack-card" aria-hidden="true"></span>'.repeat(5);
    els.deckArea.innerHTML =
      `<button class="deck-pile" id="deckPile" type="button" aria-label="${daily ? '翻开今日一牌' : `轻触牌堆，洗牌并展开全部 ${CARDS.length} 张牌`}">` +
      stacks +
      `<span class="deck-hint" aria-hidden="true">${daily ? '今日一牌 · 轻触翻开' : '轻触牌堆 · 抽取命运'}</span>` +
      `</button>`;
    const pile = $('#deckPile');
    if (pile) pile.addEventListener('click', onDeckClick);
  }

  function onDeckClick() {
    if (state.busy || state.screen !== 'deck') return;
    const pile = $('#deckPile');
    if (!pile) return;

    state.busy = true;
    pile.classList.add('shuffling');
    pile.setAttribute('aria-disabled', 'true');
    const token = state.token;
    const daily = state.spreadId === 'daily';
    els.instruction.innerHTML = daily ? '正在翻开今日的牌…' : '洗牌中 · 静心等待…';

    later(() => {
      if (token !== state.token) return;
      state.busy = false;
      if (daily) {
        state.daily = getDaily();
        startReveal([{ card: state.daily.card, isReversed: state.daily.isReversed, position: SPREADS.daily.positions[0] }], 'daily');
      } else {
        state.fanCards = shuffle(CARDS).map(card => ({ card, isReversed: Math.random() < 0.5 }));
        state.selected = [];
        state.screen = 'fan';
        renderFan();
        updateFanInstruction();
      }
    }, SHUFFLE_MS);
  }

  // ═══════════════════════════════════════════════════════════
  //  选牌区：22 张牌全部背面朝上（宽屏 11+11 两排，窄屏 8+7+7 三排）
  //  位置全部由 JS 计算：--dx / --dy / --rot / --w / --h
  // ═══════════════════════════════════════════════════════════
  function renderFan() {
    const count = SPREADS[state.spreadId].count;
    els.revealArea.innerHTML = '';
    els.revealArea.classList.remove('active');
    els.deckArea.innerHTML = `<div class="fan" id="fan" role="group" aria-label="全部 ${CARDS.length} 张背面朝上的牌，请选择 ${count} 张"></div>`;
    const fan = $('#fan');
    if (!fan) return;

    state.fanCards.forEach((fc, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fan-card';
      btn.dataset.index = String(i);
      btn.style.setProperty('--delay', `${i * 22}ms`);
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', `第 ${i + 1} 张牌，背面朝上`);
      btn.addEventListener('click', () => selectFan(i));
      fan.appendChild(btn);
    });

    layoutFan();
    // 键盘友好：牌堆按钮已从 DOM 移除，把焦点交给第一排中间那张
    const focusIndex = Number(fan.dataset.focusIndex || 0);
    const focusTarget = fan.querySelector(`.fan-card[data-index="${focusIndex}"]`) || fan.querySelector('.fan-card');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    // 下一帧再加 ready，让牌阵展开的进场过渡生效
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (fan.isConnected) fan.classList.add('ready');
    }));
  }

  function layoutFan() {
    const fan = $('#fan');
    if (!fan) return;
    const W = fan.clientWidth;
    if (!W) return;

    const n = state.fanCards.length;
    if (n < 2) return;

    // 分排、牌宽、每排最大倾角与下沉量（随容器宽度分档）
    let rows, w, maxAngle, drop;
    if (W >= 700) { rows = [11, 11]; w = 96; maxAngle = 10; drop = 7; }
    else if (W >= 540) { rows = [11, 11]; w = 88; maxAngle = 9; drop = 6; }
    else if (W >= 380) { rows = [8, 7, 7]; w = 76; maxAngle = 7; drop = 5; }
    else if (W >= 340) { rows = [8, 7, 7]; w = 70; maxAngle = 6; drop = 4; }
    else { rows = [8, 7, 7]; w = 62; maxAngle = 5; drop = 3; }

    // 按实际牌数顺次分排（当前恒为 22 张）
    const groups = [];
    let cursor = 0;
    for (const rowCount of rows) {
      if (cursor >= n) break;
      const group = [];
      for (let k = 0; k < rowCount && cursor < n; k++, cursor++) group.push(cursor);
      groups.push(group);
    }

    const h = w * 729 / 420;
    const gapY = W < 540 ? 13 : 18;
    const padTop = W < 540 ? 22 : 24;
    const padBottom = 8;
    const fanH = Math.ceil(padTop + groups.length * h + (groups.length - 1) * (gapY + drop) + padBottom + 12);
    fan.style.setProperty('--fan-h', `${fanH}px`);

    const cards = fan.querySelectorAll('.fan-card');
    const rad = maxAngle * Math.PI / 180;
    const halfWEff = (w / 2) * Math.cos(rad) + (h / 2) * Math.sin(rad);
    let focusIndex = 0;

    groups.forEach((group, rowIndex) => {
      const m = group.length;
      const mid = (m - 1) / 2;
      const maxStep = (W / 2 - 4 - halfWEff) / Math.max(1, mid);
      const step = Math.max(16, Math.min(W < 540 ? 64 : 80, maxStep));
      const rowTop = padTop + rowIndex * (h + gapY + drop);
      if (rowIndex === 0) focusIndex = group[Math.floor(m / 2)];

      group.forEach((cardIndex, j) => {
        const el = cards[cardIndex];
        if (!el) return;
        const t = j - mid;
        const norm = Math.pow(Math.abs(t) / Math.max(1, mid), 1.25);
        const dx = t * step;
        const dy = rowTop + h / 2 + norm * drop - fanH / 2;
        el.style.setProperty('--w', `${w}px`);
        el.style.setProperty('--h', `${h.toFixed(1)}px`);
        el.style.setProperty('--dx', `${dx.toFixed(2)}px`);
        el.style.setProperty('--dy', `${dy.toFixed(2)}px`);
        el.style.setProperty('--rot', `${(t * maxAngle / Math.max(1, mid)).toFixed(2)}deg`);
        // 同一排中间压在两侧之上；下方排整体压在上方排之上（选中的牌抬起时盖住上一排）
        el.style.zIndex = String(rowIndex * 100 + (100 - Math.round(Math.abs(t))));
        el.classList.toggle('side-left', t < 0);
      });
    });
    fan.dataset.focusIndex = String(focusIndex);
  }

  function updateFanInstruction() {
    const count = SPREADS[state.spreadId].count;
    const sel = state.selected.length;
    if (sel >= count) {
      els.instruction.innerHTML =
        `命运之线已牵起<br><button type="button" class="inline-btn" id="revealBtn">✦ 揭开这 ${count} 张牌 ✦</button>`;
      const rb = $('#revealBtn');
      if (rb) rb.addEventListener('click', revealSelected);
    } else {
      els.instruction.innerHTML =
        `${CARDS.length} 张牌已全部展开<br>凭直觉选择 <span class="counter">${sel}</span> / <span class="counter">${count}</span> 张`;
    }
  }

  function syncFanSelection() {
    const fan = $('#fan');
    if (!fan) return;
    fan.querySelectorAll('.fan-card').forEach(el => {
      const i = Number(el.dataset.index);
      const sel = state.selected.includes(i);
      el.classList.toggle('selected', sel);
      el.setAttribute('aria-pressed', String(sel));
      el.setAttribute('aria-label', sel
        ? `第 ${i + 1} 张牌，已选中，再按一次可取消`
        : `第 ${i + 1} 张牌，背面朝上`);
    });
  }

  function selectFan(i) {
    if (state.screen !== 'fan' || state.busy) return;
    const count = SPREADS[state.spreadId].count;
    if (!state.fanCards[i]) return;

    const pos = state.selected.indexOf(i);
    if (pos !== -1) {
      // 选满后再点已选中的牌 → 直接揭晓
      if (state.selected.length >= count) { revealSelected(); return; }
      state.selected.splice(pos, 1);
    } else {
      if (state.selected.length >= count) state.selected.shift();
      state.selected.push(i);
    }
    syncFanSelection();
    updateFanInstruction();
    announce(`已选 ${state.selected.length} / ${count} 张`);
  }

  function revealSelected() {
    if (state.screen !== 'fan') return;
    const spread = SPREADS[state.spreadId];
    if (state.selected.length !== spread.count) return;
    const cards = state.selected.map((fi, k) => ({
      card: state.fanCards[fi].card,
      isReversed: state.fanCards[fi].isReversed,
      position: spread.positions[k]
    }));
    startReveal(cards, state.spreadId);
  }

  // ═══════════════════════════════════════════════════════════
  //  揭晓与翻牌
  // ═══════════════════════════════════════════════════════════
  function startReveal(cards, spreadId) {
    state.token++;
    clearTimers();
    state.spreadId = spreadId;
    state.screen = 'reveal';
    state.drawn = cards;
    state.flippedCount = 0;
    state.selected = [];
    els.deckArea.innerHTML = '';
    els.instruction.classList.remove('is-hidden', 'is-muted');
    renderReveal(cards, spreadId, { preFlipped: false });
    updateRevealHint();
    // 揭开按钮会随牌堆一起移除，把焦点交给第一张牌
    later(() => {
      const firstCard = els.revealArea.querySelector('.card');
      if (firstCard) firstCard.focus({ preventScroll: true });
    }, 90);
    announce(`已准备好 ${cards.length} 张牌，轻触牌面翻开`);
  }

  function cardFaceHTML(item) {
    const card = item.card;
    const rev = item.isReversed;
    return (
      `<span class="card-face card-back" aria-hidden="true"></span>` +
      `<span class="card-face card-front">` +
        `<img class="card-img" src="images/cards/${card.id}.webp" ` +
          `srcset="images/cards/${card.id}-sm.webp 200w, images/cards/${card.id}.webp 420w" ` +
          `sizes="(max-width: 560px) 110px, 170px" width="420" height="729" alt="" draggable="false">` +
        `<span class="card-badge ${rev ? 'reversed' : 'upright'}">${rev ? '逆位' : '正位'}</span>` +
        `<span class="card-title"><span class="card-name">${escapeHtml(card.name)}</span>` +
          `<span class="card-meta">${escapeHtml(card.roman)} · ${escapeHtml(card.en)}</span></span>` +
      `</span>`
    );
  }

  function renderReveal(cards, spreadId, opts) {
    opts = opts || {};
    const spread = SPREADS[spreadId];
    const board = document.createElement('div');
    board.className = `board board-${spreadId}`;
    els.revealArea.innerHTML = '';

    cards.forEach((item, i) => {
      const slot = document.createElement('div');
      slot.className = 'card-slot' + (opts.preFlipped ? ' revealed' : '');
      slot.dataset.slot = String(i);
      if (spread.areas) slot.style.gridArea = spread.areas[i];

      const label = document.createElement('div');
      label.className = 'card-label';
      label.textContent = item.position;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card' + (item.isReversed ? ' reversed' : '') + (opts.preFlipped ? ' flipped' : '');
      btn.dataset.slot = String(i);
      btn.innerHTML = cardFaceHTML(item);

      if (opts.preFlipped) {
        btn.disabled = true;
        btn.setAttribute('aria-label', `「${item.position}」${item.card.name}，${item.isReversed ? '逆位' : '正位'}，已翻开`);
      } else {
        btn.setAttribute('aria-label', `翻开「${item.position}」的牌`);
        btn.addEventListener('click', () => flipCard(i));
      }

      slot.append(label, btn);
      board.appendChild(slot);
    });

    els.revealArea.appendChild(board);
    els.revealArea.classList.add('active');

    if (!opts.preFlipped) {
      cards.forEach((_, i) => {
        later(() => {
          const slot = board.querySelector(`.card-slot[data-slot="${i}"]`);
          if (slot) slot.classList.add('revealed');
        }, 60 + i * 120);
      });
    }
  }

  function getFlippedCount() {
    const board = els.revealArea.querySelector('.board');
    return board ? board.querySelectorAll('.card.flipped').length : 0;
  }

  function updateRevealHint() {
    if (state.screen !== 'reveal') return;
    const total = state.drawn.length;
    const flipped = getFlippedCount();
    if (flipped >= total) return;
    const remain = total - flipped;
    const progress = total === 1 ? '' : ` <span class="counter">${flipped}</span> / <span class="counter">${total}</span>`;
    els.instruction.innerHTML =
      `轻触牌面，逐张翻开${progress}` +
      (remain > 1 ? `<button type="button" class="inline-btn" id="flipAllBtn">✦ 全部翻开 ✦</button>` : '');
    const fb = $('#flipAllBtn');
    if (fb) fb.addEventListener('click', flipAll);
  }

  function flipCard(i) {
    if (state.screen !== 'reveal') return;
    const board = els.revealArea.querySelector('.board');
    const item = state.drawn[i];
    if (!board || !item) return;
    const btn = board.querySelector(`.card[data-slot="${i}"]`);
    const slot = board.querySelector(`.card-slot[data-slot="${i}"]`);
    if (!btn || btn.classList.contains('flipped')) return;

    btn.classList.add('flipped');
    if (slot) slot.classList.add('revealed');
    btn.setAttribute('aria-label', `「${item.position}」${item.card.name}，${item.isReversed ? '逆位' : '正位'}，已翻开`);
    state.flippedCount = getFlippedCount();
    announce(`${item.position}：${item.card.name}，${item.isReversed ? '逆位' : '正位'}`);

    if (state.flippedCount >= state.drawn.length) {
      els.instruction.innerHTML = '牌面已全部翻开<br>正在整理你的解读…';
      const token = state.token;
      later(() => {
        if (token === state.token && state.screen === 'reveal') showReading();
      }, FLIP_TO_READING_MS);
    } else {
      updateRevealHint();
    }
  }

  function flipAll() {
    if (state.screen !== 'reveal') return;
    const board = els.revealArea.querySelector('.board');
    if (!board) return;
    let delay = 0;
    state.drawn.forEach((item, i) => {
      const btn = board.querySelector(`.card[data-slot="${i}"]`);
      if (btn && !btn.classList.contains('flipped')) {
        const d = delay;
        delay += 180;
        later(() => flipCard(i), d);
      }
    });
  }

  // ═══════════════════════════════════════════════════════════
  //  解读
  // ═══════════════════════════════════════════════════════════
  function buildSummary(spreadId, total, rev) {
    const up = total - rev;
    let tone;
    if (total === 1) {
      tone = rev
        ? '这张牌以逆位出现——它不是否定，而是提醒你先看看内在的阻力，或那些还没被看见的部分。'
        : '这张牌以正位出现——能量顺畅，适合把牌面的提示落到今天一个具体的小行动里。';
    } else if (rev === 0) {
      tone = '牌面全部正位，整体能量顺畅，适合顺着当下的方向推进；别把好运当成免于思考的理由。';
    } else if (rev === total) {
      tone = '牌面全部逆位，这并不意味着厄运，而是提醒你：能量正在向内收拢，先整理好自己，再回应外界。';
    } else if (rev > up) {
      tone = '逆位偏多，阻力与内耗更明显——先处理让你最卡的那一件事，比同时用力更有效。';
    } else {
      tone = '正逆交错，有推进也有提醒——分清哪些可以顺势而为，哪些需要先停一停、调一调。';
    }
    const closingMap = {
      single: '把这张牌当作今天的一面镜子，带着它去观察生活里的回响。',
      three: '从「过往」到「当下」再到「未来」，这是一条线索，而不是一个定论——真正要落脚的，永远是此刻你能做的那一步。',
      guidance: '看清「现状」、正视「阻碍」、采纳「建议」，比追问一个确定的答案更有用。',
      cross: '把五张牌当作一张地图：先站稳「现状」，照看「阻碍」与「建议」，来路与去向自然会更清楚。',
      daily: '这张牌陪你度过今天；不必急着求解，先留意它在生活里回响的那个瞬间。'
    };
    return { tone, closing: closingMap[spreadId] || '', up, rev, total };
  }

  function showReading() {
    if (state.screen !== 'reveal') return;
    const spreadId = state.spreadId;
    const daily = spreadId === 'daily';
    const question = daily ? '' : readQuestion();
    const ts = Date.now();
    const record = {
      id: `${ts.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      ts,
      spread: spreadId,
      question,
      cards: state.drawn.map(d => ({ id: d.card.id, reversed: !!d.isReversed }))
    };
    if (daily && state.daily) {
      record.dailyKey = state.daily.key;
      record.dailyLabel = state.daily.label;
    }

    state.screen = 'reading';
    const view = {
      recordId: record.id,
      ts,
      spreadId,
      cards: state.drawn.map(d => ({ card: d.card, isReversed: !!d.isReversed, position: d.position })),
      question,
      dailyLabel: record.dailyLabel || ''
    };
    state.view = view;
    saveHistory(record);
    els.instruction.classList.add('is-hidden');
    renderReading(view, { scroll: true, focus: true });
    announce(`解读已生成，共 ${view.cards.length} 张牌`);
  }

  function renderReading(view, opts) {
    opts = opts || {};
    const spread = SPREADS[view.spreadId];
    if (!spread) return;
    const total = view.cards.length;
    const rev = view.cards.filter(c => c.isReversed).length;
    const up = total - rev;
    const summary = buildSummary(view.spreadId, total, rev);

    els.readingEyebrow.textContent = view.spreadId === 'daily' ? '✦ 今日一牌 ✦' : '✦ 命运的低语 ✦';
    els.readingTitle.textContent = spread.name;
    if (view.spreadId === 'daily') {
      els.readingDate.textContent = `${view.dailyLabel || formatDateTime(view.ts, false)} · 仅属于今天的一张牌`;
    } else {
      els.readingDate.textContent = formatDateTime(view.ts, true);
    }

    if (view.question) {
      els.readingQuestion.hidden = false;
      els.readingQuestion.textContent = `「${view.question}」`;
    } else {
      els.readingQuestion.hidden = true;
      els.readingQuestion.textContent = '';
    }

    // chips
    els.readingChips.innerHTML = '';
    const chipTexts = [spread.name, `正位 ${up}`];
    if (rev) chipTexts.push(`逆位 ${rev}`);
    chipTexts.forEach(text => {
      const span = document.createElement('span');
      span.className = 'chip' + (text.indexOf('逆位') === 0 ? ' chip-rev' : '');
      span.textContent = text;
      els.readingChips.appendChild(span);
    });

    els.summaryText.textContent = `${summary.tone}${summary.closing ? ' ' + summary.closing : ''}`;

    els.readingList.innerHTML = '';
    view.cards.forEach(item => {
      const c = item.card;
      const kw = item.isReversed ? c.keywordsR : c.keywords;
      const meaning = item.isReversed ? c.reversed : c.upright;
      const advice = item.isReversed ? c.adviceR : c.advice;
      const li = document.createElement('li');
      li.className = 'reading-item' + (item.isReversed ? ' rev' : '');
      li.innerHTML =
        `<div class="ri-thumb${item.isReversed ? ' rev' : ''}">` +
          `<img src="images/cards/${c.id}-sm.webp" width="200" height="347" alt="" loading="lazy" draggable="false">` +
        `</div>` +
        `<div class="ri-body">` +
          `<div class="ri-head">` +
            `<span class="ri-pos">${escapeHtml(item.position)}</span>` +
            `<span class="ri-name">${escapeHtml(c.name)}</span>` +
            `<span class="ri-badge ${item.isReversed ? 'reversed' : 'upright'}">${item.isReversed ? '逆位' : '正位'}</span>` +
            `<span class="ri-en">${escapeHtml(c.roman)} · ${escapeHtml(c.en)}</span>` +
          `</div>` +
          `<p class="ri-meta">${escapeHtml(c.element)}元素 · ${escapeHtml(c.astro)}　｜　关键词：${escapeHtml(kw)}</p>` +
          `<p class="ri-meaning">${escapeHtml(meaning)}</p>` +
          `<div class="ri-tips">` +
            `<p class="ri-tip"><b>给你的建议</b>${escapeHtml(advice)}</p>` +
            `<p class="ri-tip"><b>问自己</b>${escapeHtml(c.reflection)}</p>` +
          `</div>` +
        `</div>`;
      els.readingList.appendChild(li);
    });

    els.copyBtn.textContent = '复制文字解读';
    els.againBtn.textContent = view.spreadId === 'daily' ? '回到牌堆' : '再占一次';

    els.reading.style.display = 'block';
    els.reading.setAttribute('aria-hidden', 'false');
    els.reading.classList.remove('active');
    void els.reading.offsetWidth; // 强制回流，让进入过渡从初始态开始
    els.reading.classList.add('active');

    if (opts.scroll !== false) scrollToEl(els.reading);
    if (opts.focus !== false) {
      try { els.readingTitle.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    }
  }

  function buildCopyText(view) {
    const spread = SPREADS[view.spreadId];
    const total = view.cards.length;
    const rev = view.cards.filter(c => c.isReversed).length;
    const up = total - rev;
    const summary = buildSummary(view.spreadId, total, rev);
    const lines = [];
    lines.push('✦ 命运之轮 · 塔罗解读 ✦');
    lines.push(`牌阵：${spread.name}`);
    if (view.spreadId === 'daily') {
      lines.push(`日期：${view.dailyLabel || formatDateTime(view.ts, false)}（今日一牌）`);
    } else {
      lines.push(`时间：${formatDateTime(view.ts, true)}`);
    }
    if (view.question) lines.push(`提问：${view.question}`);
    lines.push('');
    lines.push(`【综读】${total} 张牌中正位 ${up} 张、逆位 ${rev} 张。${summary.tone}`);
    if (summary.closing) lines.push(summary.closing);
    lines.push('');
    view.cards.forEach((item, i) => {
      const c = item.card;
      lines.push(`${i + 1}. ${item.position}｜${c.name}（${item.isReversed ? '逆位' : '正位'}）`);
      lines.push(`   ${c.element}元素 · ${c.astro}｜关键词：${item.isReversed ? c.keywordsR : c.keywords}`);
      lines.push(`   牌义：${item.isReversed ? c.reversed : c.upright}`);
      lines.push(`   给你的建议：${item.isReversed ? c.adviceR : c.advice}`);
      lines.push(`   问自己：${c.reflection}`);
      lines.push('');
    });
    lines.push('—— 塔罗是一面照见内心的镜子，结果仅供娱乐与自我反思。');
    return lines.join('\n');
  }

  function copyReading() {
    if (!state.view) return;
    const text = buildCopyText(state.view);
    let resetTimer = 0;

    const feedback = (msg, ok) => {
      els.copyBtn.textContent = msg;
      announce(ok ? '解读已复制到剪贴板' : '复制失败，请手动选择文字复制');
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => { els.copyBtn.textContent = '复制文字解读'; }, 1800);
    };

    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        feedback(ok ? '已复制 ✓' : '复制失败', ok);
      } catch (e) {
        feedback('复制失败', false);
      }
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(() => feedback('已复制 ✓', true)).catch(fallback);
    } else {
      fallback();
    }
  }

  // ═══════════════════════════════════════════════════════════
  //  历史记录（localStorage，容错处理）
  // ═══════════════════════════════════════════════════════════
  function sanitizeRecord(r) {
    if (!r || typeof r !== 'object') return null;
    const spread = SPREADS[r.spread];
    if (!spread) return null;
    if (!Array.isArray(r.cards) || r.cards.length !== spread.count) return null;
    const cards = [];
    for (let i = 0; i < r.cards.length; i++) {
      const c = r.cards[i];
      if (!c || typeof c !== 'object') return null;
      const id = Number(c.id);
      if (!Number.isInteger(id) || id < 0 || id >= CARDS.length) return null;
      cards.push({ id, reversed: !!c.reversed });
    }
    const ts = Number(r.ts);
    if (!Number.isFinite(ts)) return null;
    const rec = {
      id: typeof r.id === 'string' && r.id ? r.id.slice(0, 40) : String(ts),
      ts,
      spread: r.spread,
      question: typeof r.question === 'string' ? r.question.replace(/\s+/g, ' ').trim().slice(0, QUESTION_MAX) : '',
      cards
    };
    if (r.spread === 'daily' && typeof r.dailyLabel === 'string') {
      rec.dailyKey = typeof r.dailyKey === 'string' ? r.dailyKey.slice(0, 20) : '';
      rec.dailyLabel = r.dailyLabel.slice(0, 30);
    }
    return rec;
  }

  function loadHistory() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.map(sanitizeRecord).filter(Boolean).slice(0, HISTORY_LIMIT);
    } catch (e) {
      return [];
    }
  }

  function persistList(list) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, HISTORY_LIMIT)));
    } catch (e) { /* 隐私模式或配额不足时静默降级，不阻断占卜 */ }
  }

  function saveHistory(record) {
    const list = loadHistory();
    list.unshift(record);
    persistList(list);
    updateHistoryCount();
  }

  function updateHistoryCount() {
    const n = loadHistory().length;
    els.historyCount.textContent = n ? `(${n})` : '';
    els.historyBtn.setAttribute('aria-label', n ? `查看占卜记录，共 ${n} 条` : '查看占卜记录');
  }

  function openHistory() {
    renderHistoryDialog();
    if (typeof els.historyDialog.showModal === 'function') {
      if (!els.historyDialog.open) els.historyDialog.showModal();
    } else {
      els.historyDialog.setAttribute('open', '');
    }
  }

  function closeHistory() {
    if (typeof els.historyDialog.close === 'function') {
      if (els.historyDialog.open) els.historyDialog.close();
    } else {
      els.historyDialog.removeAttribute('open');
    }
  }

  function renderHistoryDialog() {
    const list = loadHistory();
    els.historyList.innerHTML = '';
    els.historyClearBtn.disabled = list.length === 0;

    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'history-empty';
      li.textContent = '还没有占卜记录。静心抽一次牌，结果会自动保存在这里。';
      els.historyList.appendChild(li);
      return;
    }

    list.forEach(record => {
      const spread = SPREADS[record.spread];
      const when = formatDateTime(record.ts, true);
      const li = document.createElement('li');
      li.className = 'history-item';

      const main = document.createElement('div');
      main.className = 'hi-main';

      const top = document.createElement('div');
      top.className = 'hi-top';
      const sp = document.createElement('span');
      sp.className = 'hi-spread';
      sp.textContent = spread.name;
      const tm = document.createElement('span');
      tm.textContent = when;
      top.append(sp, tm);
      main.appendChild(top);

      if (record.question) {
        const q = document.createElement('p');
        q.className = 'hi-q';
        q.textContent = `「${record.question}」`;
        main.appendChild(q);
      }
      const cs = document.createElement('p');
      cs.className = 'hi-cards';
      cs.textContent = record.cards.map(c => `${CARDS[c.id].name}${c.reversed ? '（逆）' : '（正）'}`).join(' · ');
      main.appendChild(cs);

      const actions = document.createElement('div');
      actions.className = 'hi-actions';
      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'mini-btn';
      viewBtn.textContent = '回看';
      viewBtn.dataset.act = 'view';
      viewBtn.dataset.id = record.id;
      viewBtn.setAttribute('aria-label', `回看 ${spread.name}，${when}`);
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-btn danger';
      delBtn.textContent = '删除';
      delBtn.dataset.act = 'del';
      delBtn.dataset.id = record.id;
      delBtn.setAttribute('aria-label', `删除 ${spread.name}，${when} 的记录`);
      actions.append(viewBtn, delBtn);

      li.append(main, actions);
      els.historyList.appendChild(li);
    });
  }

  function restoreRecord(record) {
    if (!record) return;
    const spread = SPREADS[record.spread];
    if (!spread) return;

    state.token++;
    clearTimers();
    state.busy = false;
    state.spreadId = record.spread;
    state.screen = 'reading';
    state.fanCards = [];
    state.selected = [];
    state.drawn = record.cards.map((c, i) => ({ card: CARDS[c.id], isReversed: !!c.reversed, position: spread.positions[i] }));
    state.flippedCount = state.drawn.length;
    state.daily = record.spread === 'daily'
      ? { key: record.dailyKey || '', label: record.dailyLabel || '', card: state.drawn[0].card, isReversed: state.drawn[0].isReversed }
      : null;

    syncModeUI();
    els.questionInput.value = record.spread === 'daily' ? '' : (record.question || '');
    els.deckArea.innerHTML = '';
    els.instruction.classList.remove('is-muted', 'is-hidden');
    els.instruction.innerHTML = `这是一段被保存的占卜 · <span class="counter">${escapeHtml(formatDateTime(record.ts, false))}</span>`;

    renderReveal(state.drawn, record.spread, { preFlipped: true });

    const view = {
      recordId: record.id,
      ts: record.ts,
      spreadId: record.spread,
      cards: state.drawn.map(d => ({ card: d.card, isReversed: d.isReversed, position: d.position })),
      question: record.question || '',
      dailyLabel: record.dailyLabel || ''
    };
    state.view = view;
    renderReading(view, { scroll: true, focus: true });
    announce('已打开一条历史记录');
  }

  // ═══════════════════════════════════════════════════════════
  //  星空背景
  // ═══════════════════════════════════════════════════════════
  function initStarfield() {
    const canvas = $('#starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const TAU = Math.PI * 2;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let W = 0, H = 0, stars = [], shooting = [], raf = 0, running = false;

    function makeStars() {
      const count = Math.max(60, Math.min(220, Math.floor(W * H / 9000)));
      stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.15 + 0.35,
          phase: Math.random() * TAU,
          speed: 0.5 + Math.random() * 0.9,
          alpha: 0.22 + Math.random() * 0.55,
          gold: Math.random() < 0.18
        });
      }
    }

    function drawStars(time, still) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = still ? 0.8 : 0.55 + 0.45 * Math.sin(s.phase + time * 0.001 * s.speed);
        const a = s.alpha * tw;
        ctx.fillStyle = s.gold ? `rgba(214,186,134,${a})` : `rgba(216,206,255,${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
        if (s.r > 1.05) {
          ctx.fillStyle = s.gold ? `rgba(214,186,134,${a * 0.1})` : `rgba(190,165,255,${a * 0.1})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 2.5, 0, TAU);
          ctx.fill();
        }
      }
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      drawStars(0, true);
    }

    function draw(time) {
      ctx.clearRect(0, 0, W, H);
      drawStars(time, false);
      if (Math.random() < 0.003 && shooting.length < 2) {
        shooting.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.5,
          len: 40 + Math.random() * 70,
          speed: 4 + Math.random() * 6,
          angle: Math.PI / 4 + (Math.random() - 0.5) * 0.25,
          life: 0,
          maxLife: 36 + Math.random() * 24
        });
      }
      for (let i = shooting.length - 1; i >= 0; i--) {
        const s = shooting[i];
        s.life++;
        if (s.life > s.maxLife) { shooting.splice(i, 1); continue; }
        const p = s.life / s.maxLife;
        const a = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
        const ex = s.x - Math.cos(s.angle) * s.len;
        const ey = s.y + Math.sin(s.angle) * s.len;
        const g = ctx.createLinearGradient(s.x, s.y, ex, ey);
        g.addColorStop(0, `rgba(255,250,235,${a * 0.85})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        s.x -= Math.cos(s.angle) * s.speed;
        s.y += Math.sin(s.angle) * s.speed;
      }
    }

    function frame(t) {
      if (!running) return;
      draw(t);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running || reduce.matches || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      makeStars();
      shooting = [];
      if (reduce.matches) drawStatic();
      else if (!running) draw(performance.now());
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
    if (typeof reduce.addEventListener === 'function') {
      reduce.addEventListener('change', () => {
        stop();
        if (reduce.matches) drawStatic();
        else start();
      });
    }
    window.addEventListener('resize', debounce(resize, 150));

    resize();
    if (reduce.matches) drawStatic();
    else start();
  }

  // ═══════════════════════════════════════════════════════════
  //  初始化与事件绑定
  // ═══════════════════════════════════════════════════════════
  function init() {
    els.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.spread;
        if (!SPREADS[id]) return;
        setSpread(id, { scroll: true });
      });
    });

    els.questionInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const pile = $('#deckPile');
        if (pile) pile.focus();
      }
    });

    els.copyBtn.addEventListener('click', copyReading);
    els.againBtn.addEventListener('click', () => {
      resetRound({ scroll: true, focusPile: true });
      announce(state.spreadId === 'daily' ? '已回到牌堆，轻触牌堆翻开今日一牌' : '已回到牌堆，可以再占一次');
    });

    els.historyBtn.addEventListener('click', openHistory);
    els.historyCloseBtn.addEventListener('click', closeHistory);
    els.historyDialog.addEventListener('click', e => {
      if (e.target === els.historyDialog) closeHistory();
    });
    els.historyList.addEventListener('click', e => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const id = btn.dataset.id;
      const list = loadHistory();
      const record = list.find(r => r.id === id);
      if (btn.dataset.act === 'view') {
        if (record) { closeHistory(); restoreRecord(record); }
      } else if (btn.dataset.act === 'del') {
        persistList(list.filter(r => r.id !== id));
        renderHistoryDialog();
        updateHistoryCount();
        const nextFocus = els.historyList.querySelector('button[data-act="view"]') || els.historyCloseBtn;
        if (nextFocus) nextFocus.focus({ preventScroll: true });
        announce('已删除一条记录');
      }
    });
    els.historyClearBtn.addEventListener('click', () => {
      if (!loadHistory().length) return;
      if (!window.confirm('确定清空全部占卜记录？此操作不可恢复。')) return;
      persistList([]);
      renderHistoryDialog();
      updateHistoryCount();
      announce('已清空全部记录');
    });

    window.addEventListener('resize', debounce(() => {
      if (state.screen === 'fan') layoutFan();
    }, 120));

    syncModeUI();
    resetRound({ scroll: false });
    updateHistoryCount();
    initStarfield();
  }

  init();
})();
