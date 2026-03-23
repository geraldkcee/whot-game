const SHAPES = ["circle", "triangle", "cross", "square", "star"];
const SHAPE_SYMBOLS = {
  circle: "●",
  triangle: "▲",
  cross: "✚",
  square: "■",
  star: "★",
  whot: "WHOT",
};

const SHAPE_NUMBERS = {
  circle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  triangle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  cross: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  square: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  star: [1, 2, 3, 4, 5, 7, 8],
};

const SPECIAL_RULES = {
  1: "Hold On — same player plays again",
  2: "Pick Two — opponent draws 2",
  5: "Pick Three — opponent draws 3",
  8: "Suspension — opponent misses turn",
  14: "General Market — opponent draws 1",
  20: "WHOT — choose any shape",
};

let deck = [];
let playerHand = [];
let computerHand = [];
let discardPile = [];
let currentPlayer = "player";
let requestedShape = null;
let gameOver = false;
let playerHasDrawn = false;
let awaitingShapeChoice = false;

const playerHandEl = document.getElementById("playerHand");
const computerHandEl = document.getElementById("computerHand");
const topCardEl = document.getElementById("topCard");
const deckCountEl = document.getElementById("deckCount");
const playerCountEl = document.getElementById("playerCount");
const computerCountEl = document.getElementById("computerCount");
const turnDisplayEl = document.getElementById("turnDisplay");
const statusTextEl = document.getElementById("statusText");
const ruleTextEl = document.getElementById("ruleText");
const requestedShapeBoxEl = document.getElementById("requestedShapeBox");
const requestedShapeTextEl = document.getElementById("requestedShapeText");
const drawBtnEl = document.getElementById("drawBtn");
const passBtnEl = document.getElementById("passBtn");
const marketPileEl = document.getElementById("marketPile");
const newGameBtnEl = document.getElementById("newGameBtn");
const shapeModalEl = document.getElementById("shapeModal");
const endModalEl = document.getElementById("endModal");
const endTitleEl = document.getElementById("endTitle");
const endMessageEl = document.getElementById("endMessage");
const playAgainBtnEl = document.getElementById("playAgainBtn");

function createDeck() {
  const cards = [];

  for (const shape of SHAPES) {
    for (const number of SHAPE_NUMBERS[shape]) {
      cards.push({
        id: crypto.randomUUID(),
        shape,
        number,
      });
    }
  }

  for (let i = 0; i < 5; i++) {
    cards.push({
      id: crypto.randomUUID(),
      shape: "whot",
      number: 20,
    });
  }

  return shuffle(cards);
}

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function startGame() {
  deck = createDeck();
  playerHand = [];
  computerHand = [];
  discardPile = [];
  currentPlayer = "player";
  requestedShape = null;
  gameOver = false;
  playerHasDrawn = false;
  awaitingShapeChoice = false;

  for (let i = 0; i < 6; i++) {
    playerHand.push(deck.pop());
    computerHand.push(deck.pop());
  }

  let firstCard = deck.pop();
  while (firstCard.number === 20) {
    deck.unshift(firstCard);
    deck = shuffle(deck);
    firstCard = deck.pop();
  }

  discardPile.push(firstCard);

  updateStatus("Game started. Your turn.");
  render();
}

function render() {
  renderTopCard();
  renderPlayerHand();
  renderComputerHand();
  renderInfo();
  updateButtons();
}

function renderTopCard() {
  const top = getTopCard();
  topCardEl.className = `card face-card big-card ${getCardClass(top)}`;
  topCardEl.innerHTML = getCardHTML(top);
  topCardEl.classList.add("flash");
  setTimeout(() => topCardEl.classList.remove("flash"), 450);
}

function renderPlayerHand() {
  playerHandEl.innerHTML = "";

  playerHand.forEach((card, index) => {
    const isPlayableNow =
      currentPlayer === "player" && !gameOver && isPlayable(card);
    const cardEl = document.createElement("div");
    cardEl.className = `card face-card player-card ${getCardClass(card)} ${isPlayableNow ? "playable" : "disabled"}`;
    cardEl.innerHTML = getCardHTML(card);
    cardEl.title = `${formatShape(card.shape)} ${card.number}`;

    cardEl.addEventListener("click", () => {
      if (!isPlayableNow || awaitingShapeChoice) return;
      playCard("player", index);
    });

    playerHandEl.appendChild(cardEl);
  });
}

function renderComputerHand() {
  computerHandEl.innerHTML = "";
  computerHand.forEach(() => {
    const cardEl = document.createElement("div");
    cardEl.className = "card computer-card back-card";
    cardEl.innerHTML = "<span>WHOT</span>";
    computerHandEl.appendChild(cardEl);
  });
}

function renderInfo() {
  playerCountEl.textContent = `${playerHand.length} card${playerHand.length !== 1 ? "s" : ""}`;
  computerCountEl.textContent = `${computerHand.length} card${computerHand.length !== 1 ? "s" : ""}`;
  turnDisplayEl.textContent = currentPlayer === "player" ? "You" : "Computer";
  deckCountEl.textContent = `${deck.length} cards`;

  if (requestedShape) {
    requestedShapeBoxEl.classList.remove("hidden");
    requestedShapeTextEl.textContent = `${formatShape(requestedShape)} ${SHAPE_SYMBOLS[requestedShape]}`;
  } else {
    requestedShapeBoxEl.classList.add("hidden");
  }

  const top = getTopCard();
  const ruleText = SPECIAL_RULES[top.number]
    ? `Top effect: ${SPECIAL_RULES[top.number]}`
    : "Play a card that matches shape or number.";
  ruleTextEl.textContent = ruleText;
}

function updateButtons() {
  const canPlayerAct =
    currentPlayer === "player" && !gameOver && !awaitingShapeChoice;
  drawBtnEl.disabled = !canPlayerAct;
  passBtnEl.disabled =
    !canPlayerAct || !playerHasDrawn || hasPlayableCard(playerHand);
  marketPileEl.style.pointerEvents = canPlayerAct ? "auto" : "none";
}

function getCardHTML(card) {
  const symbol = card.number === 20 ? "WHOT" : SHAPE_SYMBOLS[card.shape];
  return `
    <div class="shape">${symbol}</div>
    <div class="number">${card.number}</div>
    <div class="card-center">${symbol}</div>
    <div class="shape bottom">${symbol}</div>
  `;
}

function getCardClass(card) {
  if (card.number === 20 || card.shape === "whot") return "card-whot";
  return `card-${card.shape}`;
}

function getTopCard() {
  return discardPile[discardPile.length - 1];
}

function formatShape(shape) {
  return shape.charAt(0).toUpperCase() + shape.slice(1);
}

function isPlayable(card) {
  const top = getTopCard();

  if (card.number === 20) return true;

  if (requestedShape) {
    return card.shape === requestedShape || card.number === 20;
  }

  return card.shape === top.shape || card.number === top.number;
}

function hasPlayableCard(hand) {
  return hand.some(isPlayable);
}

function drawCards(target, count) {
  ensureDeck(count);

  for (let i = 0; i < count; i++) {
    if (deck.length === 0) break;
    const card = deck.pop();
    target.push(card);
  }
}

function ensureDeck(minNeeded = 1) {
  if (deck.length >= minNeeded) return;
  if (discardPile.length <= 1) return;

  const top = discardPile.pop();
  deck = shuffle(discardPile);
  discardPile = [top];
}

function updateStatus(text) {
  statusTextEl.textContent = text;
}

function playCard(by, index) {
  if (gameOver) return;

  const hand = by === "player" ? playerHand : computerHand;
  const card = hand[index];

  if (!card || !isPlayable(card)) return;

  hand.splice(index, 1);
  discardPile.push(card);
  requestedShape = null;
  playerHasDrawn = false;

  render();

  if (checkWin(by)) return;

  if (card.number === 20) {
    if (by === "player") {
      awaitingShapeChoice = true;
      shapeModalEl.classList.remove("hidden");
      updateStatus("Choose a shape for WHOT 20.");
      return;
    } else {
      requestedShape = chooseBestShapeForComputer();
      updateStatus(
        `Computer played WHOT and requested ${formatShape(requestedShape)}.`,
      );
      finishTurnAfterEffect(by, card);
      return;
    }
  }

  finishTurnAfterEffect(by, card);
}

function finishTurnAfterEffect(by, card) {
  const opponent = by === "player" ? "computer" : "player";
  const opponentHand = opponent === "player" ? playerHand : computerHand;

  switch (card.number) {
    case 1:
      updateStatus(`${nameOf(by)} played Hold On. ${nameOf(by)} plays again.`);
      currentPlayer = by;
      break;

    case 2:
      drawCards(opponentHand, 2);
      updateStatus(
        `${nameOf(by)} played Pick Two. ${nameOf(opponent)} draws 2.`,
      );
      currentPlayer = by === "player" ? "computer" : "player";
      break;

    case 5:
      drawCards(opponentHand, 3);
      updateStatus(
        `${nameOf(by)} played Pick Three. ${nameOf(opponent)} draws 3.`,
      );
      currentPlayer = by === "player" ? "computer" : "player";
      break;

    case 8:
      updateStatus(
        `${nameOf(by)} played Suspension. ${nameOf(opponent)} misses a turn.`,
      );
      currentPlayer = by;
      break;

    case 14:
      drawCards(opponentHand, 1);
      updateStatus(
        `${nameOf(by)} played General Market. ${nameOf(opponent)} draws 1.`,
      );
      currentPlayer = by === "player" ? "computer" : "player";
      break;

    case 20:
      currentPlayer = by === "player" ? "computer" : "player";
      break;

    default:
      currentPlayer = by === "player" ? "computer" : "player";
      updateStatus(`${nameOf(by)} played ${formatCard(card)}.`);
  }

  render();

  if (!gameOver && currentPlayer === "computer") {
    setTimeout(computerTurn, 850);
  }
}

function nameOf(side) {
  return side === "player" ? "You" : "Computer";
}

function formatCard(card) {
  return `${formatShape(card.shape)} ${card.number}`;
}

function chooseBestShapeForComputer() {
  const counts = {
    circle: 0,
    triangle: 0,
    cross: 0,
    square: 0,
    star: 0,
  };

  computerHand.forEach((card) => {
    if (card.shape !== "whot") counts[card.shape]++;
  });

  let bestShape = "circle";
  let max = -1;

  for (const shape of SHAPES) {
    if (counts[shape] > max) {
      max = counts[shape];
      bestShape = shape;
    }
  }

  return bestShape;
}

function computerTurn() {
  if (gameOver || currentPlayer !== "computer") return;

  updateStatus("Computer is thinking...");

  setTimeout(() => {
    let playableIndex = computerHand.findIndex(isPlayable);

    if (playableIndex === -1) {
      drawCards(computerHand, 1);
      render();
      updateStatus("Computer drew from market.");

      playableIndex = computerHand.findIndex(isPlayable);

      if (playableIndex === -1) {
        currentPlayer = "player";
        render();
        updateStatus("Computer passed. Your turn.");
        return;
      }
    }

    playCard("computer", playableIndex);
  }, 600);
}

function playerDraw() {
  if (gameOver || currentPlayer !== "player" || awaitingShapeChoice) return;
  drawCards(playerHand, 1);
  playerHasDrawn = true;
  render();
  updateStatus("You drew one card from market.");
}

function playerPass() {
  if (gameOver || currentPlayer !== "player" || awaitingShapeChoice) return;
  if (!playerHasDrawn) {
    updateStatus("Draw from market first before passing.");
    return;
  }

  if (hasPlayableCard(playerHand)) {
    updateStatus("You have a playable card. You cannot pass.");
    return;
  }

  currentPlayer = "computer";
  playerHasDrawn = false;
  render();
  updateStatus("You passed. Computer's turn.");
  setTimeout(computerTurn, 700);
}

function checkWin(side) {
  const hand = side === "player" ? playerHand : computerHand;
  if (hand.length === 0) {
    gameOver = true;
    render();
    showEndModal(
      side === "player" ? "You Win 🎉" : "Computer Wins 🤖",
      side === "player"
        ? "Nice one. Your Whot game works."
        : "Computer cleared all cards. Start again and beat it.",
    );
    return true;
  }
  return false;
}

function showEndModal(title, message) {
  endTitleEl.textContent = title;
  endMessageEl.textContent = message;
  endModalEl.classList.remove("hidden");
}

function handleShapeChoice(shape) {
  requestedShape = shape;
  awaitingShapeChoice = false;
  shapeModalEl.classList.add("hidden");
  updateStatus(`You requested ${formatShape(shape)}.`);
  currentPlayer = "computer";
  render();
  setTimeout(computerTurn, 700);
}

document.querySelectorAll(".shape-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const shape = btn.dataset.shape;
    handleShapeChoice(shape);
  });
});

drawBtnEl.addEventListener("click", playerDraw);
passBtnEl.addEventListener("click", playerPass);
marketPileEl.addEventListener("click", playerDraw);
newGameBtnEl.addEventListener("click", startGame);
playAgainBtnEl.addEventListener("click", () => {
  endModalEl.classList.add("hidden");
  startGame();
});

startGame();
