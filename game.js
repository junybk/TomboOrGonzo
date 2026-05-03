(function () {
  var ROUND_SEC = 20;
  var ROUND_MS = ROUND_SEC * 1000;
  var ADVANCE_MS = 1000;

  var audioTombo = document.getElementById("audio-tombo");
  var audioGonzo = document.getElementById("audio-gonzo");
  var btnStart = document.getElementById("btn-start");
  var playLabel = document.getElementById("play-label");
  var feedback = document.getElementById("feedback");
  var remainingEl = document.getElementById("remaining");
  var roundCorrectEl = document.getElementById("round-correct");
  var roundAttemptsEl = document.getElementById("round-attempts");
  var choiceButtons = document.querySelectorAll(".btn-choice");

  var challengeActive = false;
  var roundEndTime = 0;
  var roundCorrect = 0;
  var roundAttempts = 0;
  var current = null;
  var answered = false;
  var uiTimerId = null;
  var advanceTimerId = null;

  function pickRandom() {
    return Math.random() < 0.5 ? "tombo" : "gonzo";
  }

  function getAudio(kind) {
    return kind === "tombo" ? audioTombo : audioGonzo;
  }

  function setFeedback(html, type) {
    feedback.hidden = false;
    feedback.className = "feedback " + (type || "");
    feedback.innerHTML = html;
  }

  function clearFeedback() {
    feedback.hidden = true;
    feedback.textContent = "";
    feedback.className = "feedback";
  }

  function labelFor(kind) {
    return kind === "tombo" ? "トンボ" : "ゴンゾ";
  }

  function stopAllAudio() {
    [audioTombo, audioGonzo].forEach(function (a) {
      a.pause();
      a.currentTime = 0;
    });
  }

  function formatRemaining() {
    if (!challengeActive) {
      return "—";
    }
    var ms = Math.max(0, roundEndTime - Date.now());
    return (ms / 1000).toFixed(1) + "秒";
  }

  function updateRoundStats() {
    remainingEl.textContent = formatRemaining();
    roundCorrectEl.textContent = String(roundCorrect);
    roundAttemptsEl.textContent = String(roundAttempts);
  }

  function stopUiTimer() {
    if (uiTimerId !== null) {
      clearInterval(uiTimerId);
      uiTimerId = null;
    }
  }

  function startUiTimer() {
    stopUiTimer();
    uiTimerId = setInterval(function () {
      updateRoundStats();
      if (challengeActive && Date.now() >= roundEndTime) {
        endChallenge();
      }
    }, 100);
  }

  function clearAdvanceTimer() {
    if (advanceTimerId !== null) {
      clearTimeout(advanceTimerId);
      advanceTimerId = null;
    }
  }

  function setIdleUi() {
    playLabel.textContent = "スタート";
    btnStart.disabled = false;
    choiceButtons.forEach(function (b) {
      b.disabled = true;
    });
    remainingEl.textContent = "—";
    roundCorrectEl.textContent = "0";
    roundAttemptsEl.textContent = "0";
  }

  function playCurrent() {
    if (!current) return;
    stopAllAudio();
    var a = getAudio(current);
    a.currentTime = 0;
    var p = a.play();
    choiceButtons.forEach(function (b) {
      b.disabled = false;
    });
    if (p !== undefined) {
      p.catch(function () {
        playLabel.textContent = "音声を許可してください";
      });
    }
  }

  function startQuestion() {
    if (!challengeActive) return;
    if (Date.now() >= roundEndTime) {
      endChallenge();
      return;
    }
    answered = false;
    current = pickRandom();
    clearFeedback();
    choiceButtons.forEach(function (b) {
      b.disabled = true;
    });
    playCurrent();
  }

  function startChallenge() {
    clearAdvanceTimer();
    clearFeedback();
    challengeActive = true;
    roundCorrect = 0;
    roundAttempts = 0;
    roundEndTime = Date.now() + ROUND_MS;
    btnStart.disabled = true;
    playLabel.textContent = "プレイ中";
    updateRoundStats();
    startUiTimer();
    startQuestion();
  }

  function endChallenge() {
    if (!challengeActive) return;
    challengeActive = false;
    clearAdvanceTimer();
    stopUiTimer();
    stopAllAudio();
    answered = false;
    current = null;
    choiceButtons.forEach(function (b) {
      b.disabled = true;
    });
    setFeedback(
      '<span class="final-line">' +
        ROUND_SEC +
        '秒チャレンジ終了</span><br /><span class="final-result">' +
        roundCorrect +
        " 問正解</span>",
      "summary"
    );
    setIdleUi();
  }

  function scheduleNextOrEnd() {
    clearAdvanceTimer();
    advanceTimerId = setTimeout(function () {
      advanceTimerId = null;
      if (!challengeActive) return;
      if (Date.now() >= roundEndTime) {
        endChallenge();
      } else {
        startQuestion();
      }
    }, ADVANCE_MS);
  }

  function onChoice(kind) {
    if (!challengeActive || answered || !current) return;
    answered = true;
    roundAttempts += 1;
    var ok = kind === current;
    if (ok) {
      roundCorrect += 1;
      setFeedback("正解！", "correct");
    } else {
      setFeedback(
        "不正解（正解は「" + labelFor(current) + "」）",
        "wrong"
      );
    }
    updateRoundStats();
    choiceButtons.forEach(function (b) {
      b.disabled = true;
    });
    scheduleNextOrEnd();
  }

  btnStart.addEventListener("click", function () {
    if (challengeActive) return;
    startChallenge();
  });

  choiceButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      onChoice(btn.getAttribute("data-answer"));
    });
  });

  setIdleUi();
})();
