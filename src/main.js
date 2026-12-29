/* 退潮档案 / The Ebb File — 无依赖叙事引擎。 */
(function () {
  'use strict';

  const VERSION = 'v1.0.0';
  const INPUT_LOCK_MS = 300;
  const STORY = window.STORY;
  const $ = (id) => document.getElementById(id);

  function freshState() {
    return {
      phase: 'menu',
      scene: null,
      evidence: [],
      flags: {},
      visited: [],
      history: [],
      inputs: 0,
      startedAt: null,
      endedAt: null,
      ending: null,
      lastAction: null,
      textDigest: '',
      textLength: 0
    };
  }

  let state = freshState();
  let modalOpener = null;
  let inputLockUntil = 0;

  function hashText(text) {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function applyEffects(effects) {
    if (!effects) return;
    if (Array.isArray(effects.addEvidence)) {
      for (const id of effects.addEvidence) {
        if (!state.evidence.includes(id)) state.evidence.push(id);
      }
    }
    if (effects.flags) {
      for (const [key, value] of Object.entries(effects.flags)) {
        state.flags[key] = value;
      }
    }
  }

  function getChoices(node) {
    if (!node || !Array.isArray(node.choices)) return [];
    return node.choices
      .filter((choice) => {
        if (choice.showIfFlag && !state.flags[choice.showIfFlag]) return false;
        if (choice.showIfNotFlag && state.flags[choice.showIfNotFlag]) return false;
        return true;
      })
      .map((choice) => {
        const missing = [];
        if (choice.needFlag && !state.flags[choice.needFlag]) {
          missing.push(choice.needHint || '尚未满足条件');
        }
        if (Array.isArray(choice.needFlags)) {
          for (const flag of choice.needFlags) {
            if (!state.flags[flag]) missing.push(choice.needHint || '尚未满足条件');
          }
        }
        return {
          id: choice.id,
          label: choice.label,
          available: missing.length === 0,
          hint: missing.length > 0 ? missing[0] : null
        };
      });
  }

  function currentNode() {
    return state.scene ? STORY.nodes[state.scene] : null;
  }

  function currentText() {
    const node = currentNode();
    if (!node) return [];
    return node.text;
  }

  function setDigest(lines) {
    const joined = lines.join('\n');
    state.textDigest = hashText(joined);
    state.textLength = joined.length;
  }

  function getState() {
    const node = currentNode();
    const choices = node && state.phase === 'playing' ? getChoices(node) : [];
    return {
      version: VERSION,
      phase: state.phase,
      scene: state.scene,
      act: node?.act ?? null,
      sceneTitle: node?.title ?? null,
      ending: state.ending
        ? { code: state.ending.code, title: state.ending.title, note: state.ending.note }
        : null,
      endingTitle: state.ending?.title ?? null,
      evidence: [...state.evidence],
      evidenceCount: state.evidence.length,
      flags: { ...state.flags },
      choices,
      choiceIds: choices.map((choice) => choice.id),
      inputs: state.inputs,
      historyCount: state.history.length,
      startedAt: state.startedAt,
      endedAt: state.endedAt,
      elapsedMs: state.startedAt ? (state.endedAt || Date.now()) - state.startedAt : 0,
      lastAction: state.lastAction ? { ...state.lastAction } : null,
      textDigest: state.textDigest,
      textLength: state.textLength,
      at: new Date().toISOString()
    };
  }

  function goToNode(id) {
    const node = STORY.nodes[id];
    if (!node) throw new Error(`Unknown node: ${id}`);
    state.scene = id;
    state.visited.push(id);
    applyEffects(node.onEnter);
    if (node.ending) {
      state.phase = 'ending';
      state.ending = node.ending;
      state.endedAt = Date.now();
    } else {
      state.phase = 'playing';
      state.ending = null;
    }
    setDigest(node.text);
    render();
  }

  function startGame() {
    state = freshState();
    state.phase = 'playing';
    state.startedAt = Date.now();
    state.inputs = 1;
    state.lastAction = { n: 1, id: 'start', from: 'menu', to: STORY.meta.start, at: Date.now() };
    state.history.push({ n: 1, id: 'start', from: 'menu', to: STORY.meta.start, at: state.lastAction.at });
    goToNode(STORY.meta.start);
  }

  function handleChoice(id) {
    if (Date.now() < inputLockUntil) return;
    const node = currentNode();
    const available = getChoices(node).find((choice) => choice.id === id);
    if (!available || !available.available) return;
    const original = node.choices.find((choice) => choice.id === id);
    if (!original) return;

    const from = state.scene;
    const at = Date.now();
    state.inputs += 1;
    state.lastAction = { n: state.inputs, id, from, to: original.restart ? STORY.meta.start : original.to, at };
    state.history.push({ n: state.inputs, id, from, to: original.restart ? STORY.meta.start : original.to, at });

    if (original.restart) {
      startGame();
      return;
    }
    if (original.setFlags) applyEffects({ flags: original.setFlags });
    inputLockUntil = Date.now() + INPUT_LOCK_MS;
    goToNode(original.to);
  }

  function renderEvidence() {
    const list = $('evidenceList');
    const count = $('evidenceCount');
    const topCount = $('topEvidenceCount');
    list.textContent = '';
    if (count) count.textContent = `${state.evidence.length} / ${STORY.meta.evidenceTotal}`;
    if (topCount) topCount.textContent = `${state.evidence.length}/${STORY.meta.evidenceTotal}`;
    $('topEvidenceBtn').disabled = state.evidence.length === 0;
    $('endingEvidenceBtn').disabled = state.evidence.length === 0;

    if (state.evidence.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'evidence-empty';
      empty.textContent = '证物袋还是空的。';
      list.appendChild(empty);
      return;
    }

    for (const id of state.evidence) {
      const item = STORY.evidence[id];
      if (!item) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'evidence-card';
      button.dataset.evidence = id;
      button.setAttribute('aria-label', `查看证物 ${item.numeral}：${item.name}`);
      const numeral = document.createElement('span');
      numeral.className = 'evidence-numeral';
      numeral.textContent = item.numeral;
      const copy = document.createElement('span');
      copy.className = 'evidence-copy';
      const kind = document.createElement('span');
      kind.className = 'evidence-kind';
      kind.textContent = item.kind;
      const name = document.createElement('span');
      name.className = 'evidence-name';
      name.textContent = item.name;
      copy.append(kind, name);
      button.append(numeral, copy);
      button.addEventListener('click', () => openEvidence(id, button));
      list.appendChild(button);
    }
  }

  function renderChoices(node) {
    const choicesEl = $('choices');
    choicesEl.textContent = '';
    const choices = getChoices(node);
    choices.forEach((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice';
      button.dataset.choice = choice.id;
      button.disabled = !choice.available;
      if (!choice.available) button.dataset.locked = 'true';

      const number = document.createElement('span');
      number.className = 'choice-number';
      number.textContent = String(index + 1).padStart(2, '0');

      const label = document.createElement('span');
      label.className = 'choice-label';
      label.textContent = choice.label;

      button.append(number, label);
      if (!choice.available && choice.hint) {
        const hint = document.createElement('span');
        hint.className = 'choice-hint';
        hint.textContent = choice.hint;
        button.appendChild(hint);
      }
      button.addEventListener('click', () => handleChoice(choice.id));
      choicesEl.appendChild(button);
    });
  }

  function renderProse(container, lines) {
    container.textContent = '';
    for (const line of lines) {
      const paragraph = document.createElement('p');
      paragraph.textContent = line;
      if (line.startsWith('“')) paragraph.classList.add('dialogue');
      container.appendChild(paragraph);
    }
  }

  function renderEnding() {
    const node = currentNode();
    const ending = node.ending;
    $('endingKicker').textContent = ending.kicker;
    $('endingTitle').textContent = ending.title;
    $('endingNote').textContent = ending.note;
    renderProse($('endingProse'), node.text);
    $('endingStats').textContent = `结局 ${ending.code} / ${STORY.meta.endingTotal} · 证物 ${state.evidence.length} / ${STORY.meta.evidenceTotal} · 选择 ${state.inputs - 1} 次`;
    $('endingEvidenceBtn').textContent = `回看证物（${state.evidence.length}）`;
  }

  function render() {
    window.scrollTo(0, 0);
    const app = $('app');
    app.dataset.phase = state.phase;
    const node = currentNode();
    $('menu').hidden = state.phase !== 'menu';
    $('playView').hidden = state.phase !== 'playing';
    $('endingView').hidden = state.phase !== 'ending';
    $('topbar').hidden = state.phase === 'menu';
    $('topEvidenceBtn').hidden = state.phase === 'menu';
    $('evidencePanel').hidden = state.phase !== 'playing';

    if (state.phase === 'playing' && node) {
      $('playAct').textContent = node.act;
      $('playKicker').textContent = node.kicker;
      $('playTitle').textContent = node.title;
      renderProse($('prose'), node.text);
      renderChoices(node);
      $('srStatus').textContent = `${node.act}，${node.title}。${node.text.length} 段文字，${getChoices(node).filter((choice) => choice.available).length} 个可选行动。`;
      const firstEnabled = $('choices').querySelector('button:not([disabled])');
      if (firstEnabled) firstEnabled.focus({ preventScroll: true });
    } else if (state.phase === 'ending' && node) {
      renderEnding();
      $('srStatus').textContent = `结局，${node.ending.title}。`;
      $('restartBtn').focus({ preventScroll: true });
    } else {
      $('srStatus').textContent = '退潮档案，等待开始。';
      $('startBtn').focus({ preventScroll: true });
    }
    renderEvidence();
  }

  function showEvidenceDetail(id) {
    const item = STORY.evidence[id];
    if (!item) return;
    const tapeLocked = id === 'tape' && !state.flags.heardTape;
    $('modalKind').textContent = item.kind;
    $('modalNumeral').textContent = item.numeral;
    $('modalTitle').textContent = item.name;
    $('modalDetail').textContent = tapeLocked ? item.lockedText : item.detail;
    $('modalFinding').textContent = tapeLocked
      ? '需要先在场景中播放这盘磁带。'
      : `可核对：${item.finding}`;
    for (const button of $('modalNav').querySelectorAll('button')) {
      button.setAttribute('aria-current', String(button.dataset.modalEvidence === id));
    }
  }

  function buildEvidenceNav(activeId) {
    const nav = $('modalNav');
    nav.textContent = '';
    for (const id of state.evidence) {
      const item = STORY.evidence[id];
      if (!item) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.modalEvidence = id;
      button.textContent = item.numeral;
      button.setAttribute('aria-label', `查看证物 ${item.numeral}：${item.name}`);
      button.setAttribute('aria-current', String(id === activeId));
      button.addEventListener('click', () => showEvidenceDetail(id));
      nav.appendChild(button);
    }
  }

  function openEvidence(id, opener) {
    const item = STORY.evidence[id];
    if (!item) return;
    modalOpener = opener || document.activeElement;
    buildEvidenceNav(id);
    showEvidenceDetail(id);
    $('modal').hidden = false;
    $('app').setAttribute('inert', '');
    $('modalClose').focus({ preventScroll: true });
  }

  function closeModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true;
    $('app').removeAttribute('inert');
    if (modalOpener && typeof modalOpener.focus === 'function') {
      modalOpener.focus({ preventScroll: true });
    }
    modalOpener = null;
  }

  function trapFocus(event) {
    if ($('modal').hidden || event.key !== 'Tab') return;
    const focusable = Array.from(
      $('modal').querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((element) => !element.disabled);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function bindEvents() {
    $('startBtn').addEventListener('click', startGame);
    $('restartBtn').addEventListener('click', startGame);
    $('menuBtn').addEventListener('click', () => {
      state = freshState();
      render();
    });
    $('topEvidenceBtn').addEventListener('click', (event) => openEvidence(state.evidence[0], event.currentTarget));
    $('endingEvidenceBtn').addEventListener('click', (event) => openEvidence(state.evidence[0], event.currentTarget));
    $('modalClose').addEventListener('click', closeModal);
    $('modal').addEventListener('click', (event) => {
      if (event.target === $('modal')) closeModal();
    });
    document.addEventListener('keydown', (event) => {
      if (!$('modal').hidden) {
        if (event.key === 'Escape') closeModal();
        trapFocus(event);
        return;
      }
      if (state.phase === 'playing' && !event.repeat && /^[1-9]$/.test(event.key)) {
        const index = Number.parseInt(event.key, 10) - 1;
        const buttons = Array.from($('choices').querySelectorAll('button'));
        const target = buttons[index];
        if (target && !target.disabled) {
          event.preventDefault();
          target.click();
        }
      }
    });
  }

  function init() {
    if (!STORY) throw new Error('STORY data missing');
    $('versionLabel').textContent = VERSION;
    $('menuEndingCount').textContent = STORY.meta.endingTotal;
    $('menuEvidenceCount').textContent = STORY.meta.evidenceTotal;
    bindEvents();
    render();
    window.__game = Object.freeze({ version: VERSION, getState });
    window.__ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
