const STORAGE_KEY = "study-cards-milestone-2";
const LEGACY_STORAGE_KEY = "study-cards-milestone-1";
const THEMES = ["system", "sage", "ocean", "sunset", "lavender"];

const libraryView = document.querySelector("#library-view");
const quizView = document.querySelector("#quiz-view");
const classSelect = document.querySelector("#class-select");
const classForm = document.querySelector("#class-form");
const newClassInput = document.querySelector("#new-class-input");
const setSelect = document.querySelector("#set-select");
const setForm = document.querySelector("#set-form");
const newSetInput = document.querySelector("#new-set-input");
const organizationStatus = document.querySelector("#organization-status");
const cardForm = document.querySelector("#card-form");
const noSetMessage = document.querySelector("#no-set-message");
const cardTypeSelect = document.querySelector("#card-type-select");
const questionInput = document.querySelector("#question-input");
const answerInput = document.querySelector("#answer-input");
const freeResponseFields = document.querySelector("#free-response-fields");
const multipleChoiceFields = document.querySelector("#multiple-choice-fields");
const choiceInputs = [...document.querySelectorAll(".choice-input")];
const formStatus = document.querySelector("#form-status");
const cardCount = document.querySelector("#card-count");
const cardList = document.querySelector("#card-list");
const emptyState = document.querySelector("#empty-state");
const setTitle = document.querySelector("#set-title");
const setHint = document.querySelector("#set-hint");
const shuffleCardsInput = document.querySelector("#shuffle-cards");
const startQuizButton = document.querySelector("#start-quiz-button");
const questionStage = document.querySelector("#question-stage");
const resultsStage = document.querySelector("#results-stage");
const quizProgress = document.querySelector("#quiz-progress");
const quizContext = document.querySelector("#quiz-context");
const progressFill = document.querySelector("#progress-fill");
const quizQuestion = document.querySelector("#quiz-question");
const quizAnswer = document.querySelector("#quiz-answer");
const answerArea = document.querySelector("#answer-area");
const revealAnswerButton = document.querySelector("#reveal-answer");
const selfGradeControls = document.querySelector("#self-grade-controls");
const multipleChoiceQuiz = document.querySelector("#multiple-choice-quiz");
const quizChoiceList = document.querySelector("#quiz-choice-list");
const choiceFeedback = document.querySelector("#choice-feedback");
const submitChoiceAnswer = document.querySelector("#submit-choice-answer");
const continueChoiceQuiz = document.querySelector("#continue-choice-quiz");
const scoreSummary = document.querySelector("#score-summary");
const scorePercent = document.querySelector("#score-percent");
const missedReview = document.querySelector("#missed-review");
const missedCount = document.querySelector("#missed-count");
const missedCardList = document.querySelector("#missed-card-list");
const allCorrectMessage = document.querySelector("#all-correct-message");

let appData = loadAppData();
appData.history ||= [];
appData.theme ||= "system";
const themeSelect = document.querySelector("#theme-select");
const statsContent = document.querySelector("#stats-content");
let selectedFolderId = appData.selectedFolderId;
let selectedSetId = appData.selectedSetId;
let quizCards = [];
let quizIndex = 0;
let correctCount = 0;
let selectedChoiceIndex = null;
let choiceWasAnswered = false;
let missedCards = [];

function makeId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function cleanCards(cards) {
  if (!Array.isArray(cards)) return [];
  return cards.flatMap((card) => {
    if (!card || typeof card.question !== "string") return [];
    if (card.type === "multiple-choice" && Array.isArray(card.choices)) {
      const choices = card.choices.filter((choice) => typeof choice === "string");
      if (choices.length >= 2 && Number.isInteger(card.answerIndex) && card.answerIndex >= 0 && card.answerIndex < choices.length) {
        return [{ type: "multiple-choice", question: card.question, choices, answerIndex: card.answerIndex }];
      }
    }
    if (typeof card.answer === "string") {
      return [{ type: "free-response", question: card.question, answer: card.answer }];
    }
    return [];
  });
}

function cleanFolders(folders) {
  if (!Array.isArray(folders)) return [];
  return folders
    .filter((folder) => folder && typeof folder.name === "string")
    .map((folder) => ({
      id: typeof folder.id === "string" ? folder.id : makeId(),
      name: folder.name,
      sets: Array.isArray(folder.sets)
        ? folder.sets
          .filter((set) => set && typeof set.name === "string")
          .map((set) => ({
            id: typeof set.id === "string" ? set.id : makeId(),
            name: set.name,
            cards: cleanCards(set.cards),
          }))
        : [],
    }));
}

function makeDefaultFolder(legacyCards = []) {
  const folderId = makeId();
  const setId = makeId();
  return {
    folders: [{
      id: folderId,
      name: "My Classes",
      sets: [{ id: setId, name: "My Flashcards", cards: cleanCards(legacyCards) }],
    }],
    selectedFolderId: folderId,
    selectedSetId: setId,
  };
}

function loadAppData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && Array.isArray(saved.folders)) {
      const folders = cleanFolders(saved.folders);
      if (folders.length > 0) {
        const folderExists = folders.some((folder) => folder.id === saved.selectedFolderId);
        const initialFolder = folders.find((folder) => folder.id === saved.selectedFolderId) || folders[0];
        const setExists = initialFolder.sets.some((set) => set.id === saved.selectedSetId);
        return {
          folders,
          selectedFolderId: folderExists ? initialFolder.id : folders[0].id,
          selectedSetId: setExists ? saved.selectedSetId : (initialFolder.sets[0]?.id || ""),
        };
      }
    }

    const legacyCards = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || "[]");
    return makeDefaultFolder(legacyCards);
  } catch {
    return makeDefaultFolder();
  }
}

function saveAppData() {
  appData.selectedFolderId = selectedFolderId;
  appData.selectedSetId = selectedSetId;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    return true;
  } catch {
    organizationStatus.textContent = "This browser couldn’t save your changes. Check its storage settings.";
    formStatus.textContent = "This browser couldn’t save the card. Check its storage settings.";
    return false;
  }
}

function applyTheme(theme = appData.theme) {
  const safeTheme = THEMES.includes(theme) ? theme : "system";
  document.documentElement.dataset.theme = safeTheme;
  if (themeSelect) themeSelect.value = safeTheme;
}

function renderStats() {
  if (!statsContent) return;
  statsContent.replaceChildren();
  const records = appData.history || [];
  if (!records.length) {
    statsContent.textContent = "Finish a quiz to start tracking progress over time.";
    return;
  }

  const recent = records.slice(-8);
  const change = recent.at(-1).percent - recent[0].percent;
  const summary = document.createElement("p");
  summary.className = "stats-summary";
  summary.textContent = recent.length > 1
    ? `Recent scores changed ${change >= 0 ? "up" : "down"} ${Math.abs(change)} points (${recent[0].percent}% to ${recent.at(-1).percent}%).`
    : `Your first recorded quiz score is ${recent[0].percent}%.`;
  statsContent.append(summary);

  const graphHeading = document.createElement("h3");
  graphHeading.className = "graph-heading";
  graphHeading.textContent = "Quiz scores";
  statsContent.append(graphHeading);
  const graph = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  graph.setAttribute("viewBox", "0 0 640 230");
  graph.setAttribute("role", "img");
  graph.setAttribute("aria-label", "Line graph of your last " + Math.min(records.length, 10) + " quiz scores");
  graph.classList.add("progress-chart");
  const chartRecords = records.slice(-10);
  const left = 42, right = 620, top = 18, bottom = 184;
  [0, 50, 100].forEach((value) => {
    const y = bottom - (value / 100) * (bottom - top);
    const line = document.createElementNS(graph.namespaceURI, "line");
    line.setAttribute("x1", String(left)); line.setAttribute("x2", String(right));
    line.setAttribute("y1", String(y)); line.setAttribute("y2", String(y));
    line.setAttribute("class", "chart-gridline"); graph.append(line);
    const label = document.createElementNS(graph.namespaceURI, "text");
    label.setAttribute("x", "4"); label.setAttribute("y", String(y + 4));
    label.setAttribute("class", "chart-axis-label"); label.textContent = value + "%";
    graph.append(label);
  });
  const points = chartRecords.map((record, index) => {
    const x = chartRecords.length === 1 ? (left + right) / 2 : left + index * (right - left) / (chartRecords.length - 1);
    const y = bottom - (Math.max(0, Math.min(100, record.percent)) / 100) * (bottom - top);
    return { x, y, record };
  });
  if (points.length > 1) {
    const line = document.createElementNS(graph.namespaceURI, "polyline");
    line.setAttribute("points", points.map((point) => point.x + "," + point.y).join(" "));
    line.setAttribute("class", "chart-line"); graph.append(line);
  }
  points.forEach((point, index) => {
    const dot = document.createElementNS(graph.namespaceURI, "circle");
    dot.setAttribute("cx", String(point.x)); dot.setAttribute("cy", String(point.y)); dot.setAttribute("r", "5");
    dot.setAttribute("class", "chart-point");
    const title = document.createElementNS(graph.namespaceURI, "title");
    title.textContent = `Quiz ${records.length - points.length + index + 1}: ${point.record.percent}%`;
    dot.append(title); graph.append(dot);
  });
  const xLabel = document.createElementNS(graph.namespaceURI, "text");
  xLabel.setAttribute("x", String((left + right) / 2)); xLabel.setAttribute("y", "220");
  xLabel.setAttribute("text-anchor", "middle"); xLabel.setAttribute("class", "chart-axis-label");
  xLabel.textContent = "Earlier quizzes  →  Recent quizzes";
  graph.append(xLabel); statsContent.append(graph);

  const groups = new Map();
  records.forEach((record) => {
    const key = record.folderId + "::" + record.setId;
    const group = groups.get(key) || { className: record.folderName, setName: record.setName, scores: [] };
    group.scores.push(record.percent);
    groups.set(key, group);
  });

  const list = document.createElement("div");
  list.className = "stats-list";
  groups.forEach((group) => {
    const row = document.createElement("div");
    row.className = "stats-row";
    const label = document.createElement("div");
    label.className = "stats-label";
    const title = document.createElement("strong");
    title.textContent = group.setName;
    const subtitle = document.createElement("span");
    subtitle.textContent = `${group.className} · ${group.scores.length} quiz${group.scores.length === 1 ? "" : "zes"}`;
    const score = document.createElement("span");
    score.className = "stats-score";
    const previous = group.scores.at(-2);
    const latest = group.scores.at(-1);
    score.textContent = previous === undefined ? `${latest}%` : `${latest}% (${latest >= previous ? "+" : ""}${latest - previous})`;
    label.append(title, subtitle);
    row.append(label, score);
    list.append(row);
  });
  statsContent.append(list);

  const weakest = [...groups.values()].sort((a, b) => a.scores.at(-1) - b.scores.at(-1))[0];
  const tip = document.createElement("p");
  tip.className = "stats-tip";
  tip.textContent = `Practice focus: ${weakest.setName} in ${weakest.className} (${weakest.scores.at(-1)}% on the latest quiz).`;
  statsContent.append(tip);
}

function getSelectedFolder() {
  return appData.folders.find((folder) => folder.id === selectedFolderId) || null;
}

function getSelectedSet() {
  const folder = getSelectedFolder();
  return folder?.sets.find((set) => set.id === selectedSetId) || null;
}

function appendOption(select, value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  select.append(option);
}

function renderOrganization() {
  applyTheme();
  renderStats();
  classSelect.replaceChildren();
  appData.folders.forEach((folder) => appendOption(classSelect, folder.id, folder.name));

  if (!appData.folders.some((folder) => folder.id === selectedFolderId)) {
    selectedFolderId = appData.folders[0]?.id || "";
  }
  classSelect.value = selectedFolderId;

  const folder = getSelectedFolder();
  setSelect.replaceChildren();
  if (!folder || folder.sets.length === 0) {
    appendOption(setSelect, "", "No study sets yet");
    setSelect.disabled = true;
    selectedSetId = "";
  } else {
    folder.sets.forEach((set) => appendOption(setSelect, set.id, set.name));
    if (!folder.sets.some((set) => set.id === selectedSetId)) {
      selectedSetId = folder.sets[0].id;
    }
    setSelect.value = selectedSetId;
    setSelect.disabled = false;
  }

  renderLibrary();
}

function renderLibrary() {
  const folder = getSelectedFolder();
  const set = getSelectedSet();
  const total = set?.cards.length || 0;
  const hasSet = Boolean(set);

  setTitle.textContent = set?.name || "Choose a study set";
  cardCount.textContent = `${total} ${total === 1 ? "card" : "cards"}`;
  cardForm.hidden = !hasSet;
  noSetMessage.hidden = hasSet;
  noSetMessage.textContent = folder
    ? `Create a study set in “${folder.name}” before adding cards.`
    : "Create a class folder before adding a study set.";
  startQuizButton.disabled = !hasSet || total === 0;
  shuffleCardsInput.disabled = total < 2;
  setHint.textContent = !hasSet
    ? "Choose or create a study set to get started."
    : total === 0
      ? "Add at least one card to start a quiz."
      : `${total} ${total === 1 ? "question" : "questions"} ready when you are.`;
  emptyState.hidden = total > 0;
  cardList.hidden = total === 0;
  cardList.setAttribute("aria-label", `Cards in ${set?.name || "the selected study set"}`);
  cardList.replaceChildren();

  if (total === 0) {
    emptyState.querySelector("h3").textContent = hasSet ? "Your set starts here" : "Choose or create a set";
    emptyState.querySelector("p").textContent = hasSet
      ? "Add a question and answer to create your first card."
      : "Create a study set to start adding cards.";
  }

  (set?.cards || []).forEach((card, index) => {
    const item = document.createElement("li");
    const number = document.createElement("span");
    const prompt = document.createElement("span");
    const format = document.createElement("span");
    number.className = "card-number";
    number.textContent = String(index + 1).padStart(2, "0");
    prompt.className = "card-prompt";
    prompt.textContent = card.question;
    format.className = "card-type-tag";
    format.textContent = card.type === "multiple-choice" ? "MC" : "Free response";
    item.append(number, prompt, format);
    cardList.append(item);
  });
}

function showLibrary() {
  quizView.hidden = true;
  libraryView.hidden = false;
  formStatus.textContent = "";
}

function showQuiz() {
  const set = getSelectedSet();
  if (!set || set.cards.length === 0) return;
  const folder = getSelectedFolder();
  quizCards = shuffleCardsInput.checked ? shuffle(set.cards) : [...set.cards];
  quizContext.textContent = `${folder.name} · ${set.name}`;
  quizIndex = 0;
  correctCount = 0;
  missedCards = [];
  libraryView.hidden = true;
  quizView.hidden = false;
  resultsStage.hidden = true;
  questionStage.hidden = false;
  renderQuestion();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderQuestion() {
  const card = quizCards[quizIndex];
  const isMultipleChoice = card.type === "multiple-choice";
  quizProgress.textContent = `Card ${quizIndex + 1} of ${quizCards.length}`;
  progressFill.style.width = `${(quizIndex / quizCards.length) * 100}%`;
  quizQuestion.textContent = card.question;
  multipleChoiceQuiz.hidden = !isMultipleChoice;
  answerArea.hidden = isMultipleChoice;
  selfGradeControls.hidden = isMultipleChoice;
  revealAnswerButton.hidden = isMultipleChoice;

  if (isMultipleChoice) {
    selectedChoiceIndex = null;
    choiceWasAnswered = false;
    choiceFeedback.hidden = true;
    choiceFeedback.textContent = "";
    submitChoiceAnswer.hidden = false;
    submitChoiceAnswer.disabled = true;
    continueChoiceQuiz.hidden = true;
    renderQuizChoices(card);
  } else {
    quizAnswer.textContent = card.answer;
    answerArea.hidden = true;
    selfGradeControls.hidden = true;
    revealAnswerButton.hidden = false;
  }
}

function renderQuizChoices(card) {
  quizChoiceList.replaceChildren();
  card.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    const letter = document.createElement("span");
    const label = document.createElement("span");
    button.type = "button";
    button.className = "quiz-choice";
    button.setAttribute("aria-pressed", "false");
    letter.className = "quiz-choice-letter";
    letter.textContent = String.fromCharCode(65 + index);
    label.className = "quiz-choice-label";
    label.textContent = choice;
    button.append(letter, label);
    button.addEventListener("click", () => selectQuizChoice(index));
    quizChoiceList.append(button);
  });
}

function selectQuizChoice(index) {
  if (choiceWasAnswered) return;
  selectedChoiceIndex = index;
  submitChoiceAnswer.disabled = false;
  [...quizChoiceList.children].forEach((button, buttonIndex) => {
    const selected = buttonIndex === index;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function revealAnswer() {
  answerArea.hidden = false;
  revealAnswerButton.hidden = true;
  selfGradeControls.hidden = false;
}

function markAnswer(wasCorrect) {
  if (wasCorrect) correctCount += 1;
  else missedCards.push({ card: quizCards[quizIndex], selectedAnswer: null });
  quizIndex += 1;

  if (quizIndex < quizCards.length) {
    renderQuestion();
    return;
  }

  showResults();
}

function showResults() {
  questionStage.hidden = true;
  resultsStage.hidden = false;
  progressFill.style.width = "100%";
  const percent = Math.round((correctCount / quizCards.length) * 100);
  scoreSummary.textContent = `You got ${correctCount} of ${quizCards.length} ${quizCards.length === 1 ? "answer" : "answers"} correct.`;
  scorePercent.textContent = `${percent}%`;
  const folder = getSelectedFolder();
  const set = getSelectedSet();
  appData.history.push({
    folderId: folder.id,
    folderName: folder.name,
    setId: set.id,
    setName: set.name,
    percent,
    date: new Date().toISOString(),
  });
  saveAppData();
  renderStats();
  renderMissedReview();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderMissedReview() {
  const total = missedCards.length;
  missedReview.hidden = total === 0;
  allCorrectMessage.hidden = total > 0;
  missedCount.textContent = `${total} ${total === 1 ? "card" : "cards"}`;
  missedCardList.replaceChildren();

  missedCards.forEach(({ card, selectedAnswer }, index) => {
    const item = document.createElement("li");
    const number = document.createElement("span");
    const content = document.createElement("div");
    const question = document.createElement("p");
    const answer = document.createElement("p");
    item.className = "missed-card-item";
    number.className = "card-number";
    number.textContent = String(index + 1).padStart(2, "0");
    content.className = "missed-card-content";
    question.className = "missed-question";
    question.textContent = card.question;
    if (selectedAnswer !== null) {
      const selected = document.createElement("p");
      selected.className = "missed-answer missed-answer-selected";
      selected.textContent = `Your choice: ${selectedAnswer}`;
      content.append(question, selected);
    } else {
      content.append(question);
    }
    answer.className = "missed-answer";
    answer.textContent = card.type === "multiple-choice"
      ? `Correct answer: ${card.choices[card.answerIndex]}`
      : `Saved answer: ${card.answer}`;
    content.append(answer);
    item.append(number, content);
    missedCardList.append(item);
  });
}

function checkMultipleChoiceAnswer() {
  if (selectedChoiceIndex === null || choiceWasAnswered) return;
  const card = quizCards[quizIndex];
  const isCorrect = selectedChoiceIndex === card.answerIndex;
  if (isCorrect) correctCount += 1;
  else missedCards.push({ card, selectedAnswer: card.choices[selectedChoiceIndex] });
  choiceWasAnswered = true;

  [...quizChoiceList.children].forEach((button, index) => {
    button.disabled = true;
    if (index === card.answerIndex) button.classList.add("is-correct");
    if (index === selectedChoiceIndex && !isCorrect) button.classList.add("is-incorrect");
  });

  choiceFeedback.hidden = false;
  choiceFeedback.textContent = isCorrect
    ? "Correct!"
    : `Not quite. The correct answer is ${card.choices[card.answerIndex]}.`;
  submitChoiceAnswer.hidden = true;
  continueChoiceQuiz.hidden = false;
  continueChoiceQuiz.textContent = quizIndex === quizCards.length - 1 ? "See my score →" : "Continue →";
}

function continueAfterMultipleChoice() {
  if (!choiceWasAnswered) return;
  quizIndex += 1;
  if (quizIndex < quizCards.length) {
    renderQuestion();
  } else {
    showResults();
  }
}

function updateCardTypeFields() {
  const isMultipleChoice = cardTypeSelect.value === "multiple-choice";
  freeResponseFields.hidden = isMultipleChoice;
  answerInput.disabled = isMultipleChoice;
  multipleChoiceFields.hidden = !isMultipleChoice;
  multipleChoiceFields.querySelectorAll("input").forEach((input) => {
    input.disabled = !isMultipleChoice;
  });
  formStatus.textContent = "";
}

classSelect.addEventListener("change", () => {
  selectedFolderId = classSelect.value;
  const folder = getSelectedFolder();
  selectedSetId = folder?.sets[0]?.id || "";
  organizationStatus.textContent = "";
  formStatus.textContent = "";
  saveAppData();
  renderOrganization();
});

setSelect.addEventListener("change", () => {
  selectedSetId = setSelect.value;
  organizationStatus.textContent = "";
  formStatus.textContent = "";
  saveAppData();
  renderLibrary();
});

classForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = newClassInput.value.trim();
  if (!name) return;
  if (appData.folders.some((folder) => folder.name.toLowerCase() === name.toLowerCase())) {
    organizationStatus.textContent = "A class folder with that name already exists.";
    return;
  }

  const folder = { id: makeId(), name, sets: [] };
  appData.folders.push(folder);
  selectedFolderId = folder.id;
  selectedSetId = "";
  const saved = saveAppData();
  classForm.reset();
  organizationStatus.textContent = saved ? `Class folder “${name}” added.` : organizationStatus.textContent;
  formStatus.textContent = "";
  renderOrganization();
  newClassInput.focus();
});

setForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = newSetInput.value.trim();
  const folder = getSelectedFolder();
  if (!folder || !name) return;
  if (folder.sets.some((set) => set.name.toLowerCase() === name.toLowerCase())) {
    organizationStatus.textContent = "A study set with that name already exists in this class.";
    return;
  }

  const set = { id: makeId(), name, cards: [] };
  folder.sets.push(set);
  selectedSetId = set.id;
  const saved = saveAppData();
  setForm.reset();
  organizationStatus.textContent = saved ? `Study set “${name}” added to “${folder.name}”.` : organizationStatus.textContent;
  formStatus.textContent = "";
  renderOrganization();
  newSetInput.focus();
});

cardForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const question = questionInput.value.trim();
  const set = getSelectedSet();

  if (!set) {
    formStatus.textContent = "Choose or create a study set before adding a card.";
    return;
  }
  if (!question) {
    formStatus.textContent = "Add a question to make a card.";
    return;
  }

  let card;
  if (cardTypeSelect.value === "multiple-choice") {
    const choices = choiceInputs.map((input) => input.value.trim());
    const correctChoice = cardForm.querySelector('input[name="correct-choice"]:checked');
    if (choices.some((choice) => !choice)) {
      formStatus.textContent = "Fill in all four answer choices.";
      return;
    }
    if (!correctChoice) {
      formStatus.textContent = "Choose which option is correct.";
      return;
    }
    card = { type: "multiple-choice", question, choices, answerIndex: Number(correctChoice.value) };
  } else {
    const answer = answerInput.value.trim();
    if (!answer) {
      formStatus.textContent = "Add an answer to make a card.";
      return;
    }
    card = { type: "free-response", question, answer };
  }

  set.cards.push(card);
  const saved = saveAppData();
  renderLibrary();
  cardForm.reset();
  cardTypeSelect.value = "free-response";
  updateCardTypeFields();
  questionInput.focus();
  if (saved) formStatus.textContent = `Card added to “${set.name}” and saved.`;
});

startQuizButton.addEventListener("click", showQuiz);
themeSelect.addEventListener("change", () => {
  appData.theme = themeSelect.value;
  applyTheme();
  saveAppData();
});
cardTypeSelect.addEventListener("change", updateCardTypeFields);
document.querySelector("#reveal-answer").addEventListener("click", revealAnswer);
document.querySelector("#mark-correct").addEventListener("click", () => markAnswer(true));
document.querySelector("#mark-incorrect").addEventListener("click", () => markAnswer(false));
document.querySelector("#back-to-library").addEventListener("click", showLibrary);
document.querySelector("#finish-quiz").addEventListener("click", showLibrary);
submitChoiceAnswer.addEventListener("click", checkMultipleChoiceAnswer);
continueChoiceQuiz.addEventListener("click", continueAfterMultipleChoice);

updateCardTypeFields();
renderOrganization();
saveAppData();
