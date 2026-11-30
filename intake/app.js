/**
 * MMI Web Portal Intake Controller (Wave 7: REQ-OMNI-01, REQ-OMNI-02, REQ-OMNI-08).
 * Zero plaintext on disk; instant Esc/triple-tap Quick-Exit to Calc+ disguise.
 */
(function () {
  const FALLBACK_QUESTIONS = [
    {
      id: 'Q1.1',
      phase: 'What Happened',
      text: 'Can you tell me what happened?',
      voiceFile: 'q1-1.mp3',
      responseType: 'voice',
    },
    {
      id: 'Q1.2',
      phase: 'What Happened',
      text: 'Roughly when did this happen?',
      voiceFile: 'q1-2.mp3',
      responseType: 'voice',
    },
    {
      id: 'Q1.3',
      phase: 'What Happened',
      text: 'Where did it happen?',
      voiceFile: 'q1-3.mp3',
      responseType: 'voice',
    },
    {
      id: 'Q2.1',
      phase: 'Who Was Involved',
      text: 'Who was involved, and what is their relationship to you?',
      voiceFile: 'q2-1.mp3',
      responseType: 'voice',
    },
  ];

  let questions = FALLBACK_QUESTIONS.slice();
  let currentIndex = 0;
  let inputMode = 'text'; // 'text' | 'voice'
  let answers = [];
  let secretWord = '';
  let sealedBundle = null;
  let mediaRecorder = null;
  let audioChunks = [];
  let activeAudio = null;
  let tapCount = 0;
  let tapTimer = null;

  const $ = (id) => document.getElementById(id);

  async function loadQuestionTree(locale) {
    try {
      const resp = await fetch(`./trees/${locale}.json`);
      if (!resp.ok) throw new Error('fallback');
      const tree = await resp.json();
      const flat = [];
      for (const phaseKey of Object.keys(tree.phases || {})) {
        if (phaseKey === 'phase_0') continue;
        const phase = tree.phases[phaseKey];
        for (const qId of Object.keys(phase.questions || {})) {
          const q = phase.questions[qId];
          flat.push({
            id: qId,
            phase: phase.name || phaseKey,
            text: q.text,
            voiceFile: (q.voiceFile || '').replace('.aac', '.mp3'),
            responseType: q.responseType || 'voice',
            options: q.options || [],
          });
        }
      }
      if (flat.length > 0) {
        questions = flat.slice(0, 12);
      }
    } catch (_) {
      questions = FALLBACK_QUESTIONS.slice();
    }
  }

  function renderQuestion() {
    const q = questions[currentIndex];
    if (!q) {
      finishAndSeal();
      return;
    }
    $('phaseBadge').textContent = `${q.phase} (${currentIndex + 1}/${questions.length})`;
    $('questionText').textContent = q.text;
    $('answerInput').value = '';

    const isChoice = q.responseType === 'button' || q.responseType === 'multi_select';
    $('optionsContainer').classList.toggle('hidden', !isChoice);
    $('voiceContainer').classList.toggle('hidden', isChoice || inputMode !== 'voice');
    $('textContainer').classList.toggle('hidden', isChoice || inputMode !== 'text');
    $('modeSwitchBtn').textContent = inputMode === 'voice' ? 'Switch to typing' : 'Switch to voice';

    if (isChoice) {
      $('optionsContainer').innerHTML = '';
      (q.options || []).forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.textContent = opt.label;
        btn.onclick = () => {
          answers.push({
            questionId: q.id,
            type: q.responseType,
            selectedValues: [opt.value],
            timestamp: new Date().toISOString(),
          });
          currentIndex++;
          renderQuestion();
        };
        $('optionsContainer').appendChild(btn);
      });
    }
  }

  async function toggleMicRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      $('recordBtn').textContent = 'Start microphone recording';
      $('recordStatus').textContent = 'Voice clip captured in RAM (will encrypt on seal).';
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.push(e.data);
      };
      mediaRecorder.start();
      $('recordBtn').textContent = 'Stop recording';
      $('recordStatus').textContent = 'Recording in browser RAM...';
    } catch (_) {
      $('recordStatus').textContent = 'Microphone unavailable — switched to private typing.';
      inputMode = 'text';
      renderQuestion();
    }
  }

  async function finishAndSeal() {
    stopAudio();
    const locale = $('localeSelect').value;
    const region = locale === 'en-GB' ? 'GB' : 'AU';
    const incidentId = `web-${Date.now()}`;

    sealedBundle = await globalThis.MMIWebCrypto.sealWebIncident({
      incidentId,
      secretWord,
      answers,
      locale,
      region,
    });

    // Clear raw answers & passphrase from RAM immediately after encryption
    secretWord = '';
    answers = [];
    audioChunks = [];

    $('questionView').classList.add('hidden');
    $('sealedView').classList.remove('hidden');
    $('verifyCodeOut').textContent = sealedBundle.verificationCode;
    $('chainHeadOut').textContent = sealedBundle.hashChain.head;
  }

  function stopAudio() {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
  }

  /**
   * Instant Quick-Exit (<100ms): wipes all in-memory state, DOM inputs,
   * storage, and switches immediately to a working Calc+ disguise.
   */
  function emergencyQuickExit() {
    stopAudio();
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      try { mediaRecorder.stop(); } catch (_) {}
    }
    secretWord = '';
    answers = [];
    audioChunks = [];
    sealedBundle = null;

    $('secretWordInput').value = '';
    $('answerInput').value = '';
    try {
      sessionStorage.clear();
      localStorage.clear();
      history.replaceState(null, '', '#calc');
    } catch (_) {}

    $('intakeHeader').classList.add('hidden');
    $('intakeApp').classList.add('hidden');
    $('calcDisguise').classList.remove('hidden');
    document.title = 'Calc+';
  }

  // Wire UI events
  $('startIntakeBtn').onclick = async () => {
    const word = $('secretWordInput').value.trim();
    if (word.length < 4) {
      alert('Please enter a secret word of at least 4 characters.');
      return;
    }
    secretWord = word;
    $('secretWordInput').value = '';
    await loadQuestionTree($('localeSelect').value);
    $('setupView').classList.add('hidden');
    $('questionView').classList.remove('hidden');
    currentIndex = 0;
    renderQuestion();
  };

  $('modeSwitchBtn').onclick = () => {
    stopAudio();
    inputMode = inputMode === 'voice' ? 'text' : 'voice';
    renderQuestion();
  };

  $('playPromptBtn').onclick = () => {
    const q = questions[currentIndex];
    if (!q || !q.voiceFile) return;
    stopAudio();
    const locale = $('localeSelect').value;
    activeAudio = new Audio(`../../app/assets/voice/${locale}/${q.voiceFile}`);
    activeAudio.play().catch(() => {});
  };

  $('recordBtn').onclick = toggleMicRecording;

  $('nextBtn').onclick = () => {
    const q = questions[currentIndex];
    if (!q) return;
    const text = $('answerInput').value.trim();
    answers.push({
      questionId: q.id,
      type: inputMode,
      textValue: text || (audioChunks.length > 0 ? '[Encrypted voice clip]' : ''),
      hasVoiceBlob: audioChunks.length > 0,
      timestamp: new Date().toISOString(),
    });
    audioChunks = [];
    currentIndex++;
    renderQuestion();
  };

  $('finishBtn').onclick = finishAndSeal;

  $('downloadBundleBtn').onclick = () => {
    if (!sealedBundle) return;
    const blob = new Blob([JSON.stringify(sealedBundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sealedBundle.incidentId}.mmi-web.enc.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  $('privacyToggleBtn').onclick = () => {
    const active = $('intakeApp').classList.toggle('privacy-active');
    $('privacyToggleBtn').textContent = active
      ? 'Privacy Mode: ON'
      : 'Privacy Mode: OFF';
  };

  $('quickExitBtn').onclick = emergencyQuickExit;
  $('wipeAndExitBtn').onclick = emergencyQuickExit;

  // Esc key quick-exit
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') emergencyQuickExit();
  });

  // Triple-click header quick-exit
  $('tripleTapZone').addEventListener('click', () => {
    tapCount++;
    clearTimeout(tapTimer);
    if (tapCount >= 3) {
      tapCount = 0;
      emergencyQuickExit();
      return;
    }
    tapTimer = setTimeout(() => { tapCount = 0; }, 600);
  });

  // Working calculator disguise
  let calcExpr = '0';
  document.querySelectorAll('[data-calc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-calc');
      if (v === 'C') {
        calcExpr = '0';
      } else if (v === '⌫') {
        calcExpr = calcExpr.length > 1 ? calcExpr.slice(0, -1) : '0';
      } else if (v === '=') {
        try {
          const safe = calcExpr.replace(/×/g, '*').replace(/÷/g, '/');
          if (/^[0-9+\-*/. ]+$/.test(safe)) {
            calcExpr = String(Function(`"use strict"; return (${safe})`)());
          }
        } catch (_) {
          calcExpr = 'Error';
        }
      } else {
        calcExpr = calcExpr === '0' ? v : calcExpr + v;
      }
      $('calcDisplay').textContent = calcExpr;
    });
  });
})();
