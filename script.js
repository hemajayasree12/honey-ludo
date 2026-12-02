const board = document.getElementById("board");
const dice = document.getElementById("dice");
const message = document.getElementById("message");
const turnText = document.getElementById("turn");
const rollBtn = document.getElementById("rollBtn");
const players = [
    { name: "Red", color: "red", offset: 0 },
    { name: "Green", color: "green", offset: 13 },
    { name: "Yellow", color: "yellow", offset: 26 },
    { name: "Blue", color: "blue", offset: 39 }
];
const track = [];
for (let c = 1; c <= 5; c++) track.push([6, c]);
for (let r = 5; r >= 1; r--) track.push([r, 6]);
track.push([0, 6], [0, 7], [0, 8]);
for (let r = 1; r <= 5; r++) track.push([r, 8]);
for (let c = 9; c <= 13; c++) track.push([6, c]);
track.push([6, 14], [7, 14], [8, 14]);
for (let c = 13; c >= 9; c--) track.push([8, c]);
for (let r = 9; r <= 13; r++) track.push([r, 8]);
track.push([14, 8], [14, 7], [14, 6]);
for (let r = 13; r >= 9; r--) track.push([r, 6]);
for (let c = 5; c >= 1; c--) track.push([8, c]);
track.push([8, 0], [7, 0], [6, 0]);
const homeLanes = [
    [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
    [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
    [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]]
];
const basePositions = [
    [[2, 2], [2, 4], [4, 2], [4, 4]],
    [[2, 10], [2, 12], [4, 10], [4, 12]],
    [[10, 10], [10, 12], [12, 10], [12, 12]],
    [[10, 2], [10, 4], [12, 2], [12, 4]]
];
const safeCells = [0, 8, 13, 21, 26, 34, 39, 47];
let currentPlayer = 0;
let diceValue = 0;
let waitingForMove = false;
let gameOver = false;
let tokens = players.map(() => [ -1, -1, -1, -1 ]);
function createBoard() {
    board.innerHTML = "";
    for (let r = 0; r < 15; r++) {
        for (let c = 0; c < 15; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.id = `cell-${r}-${c}`;
            if (r < 6 && c < 6) cell.classList.add("red-yard");
            if (r < 6 && c > 8) cell.classList.add("green-yard");
            if (r > 8 && c > 8) cell.classList.add("yellow-yard");
            if (r > 8 && c < 6) cell.classList.add("blue-yard");
       board.appendChild(cell);
        }
    }
    track.forEach(([r, c], i) => {
        const cell = getCell(r, c);
        cell.classList.add("track");
        if (safeCells.includes(i)) {
            cell.classList.add("safe");
            cell.textContent = "★";
        }
    });
    homeLanes.forEach((lane, p) => {
        lane.forEach(([r, c]) => {
            getCell(r, c).classList.add(players[p].color + "-home");
        });
    });
    getCell(7, 7).classList.add("center");
    renderTokens();
}
function getCell(r, c) {
    return document.getElementById(`cell-${r}-${c}`);
}
function getTokenPosition(player, token) {
    const progress = tokens[player][token];
    if (progress === -1) {
        return basePositions[player][token];
    }
    if (progress <= 50) {
        return track[(players[player].offset + progress) % 52];
    }
    if (progress <= 56) {
        return homeLanes[player][progress - 51];
    }
    return [7, 7];
}
function renderTokens() {
    document.querySelectorAll(".token").forEach(t => t.remove());
    players.forEach((player, p) => {
        tokens[p].forEach((progress, t) => {
            const [r, c] = getTokenPosition(p, t);
            const cell = getCell(r, c);
            const token = document.createElement("button");
            token.className = `token ${player.color}`;
            token.textContent = t + 1;
            token.title = `${player.name} token ${t + 1}`;
            const canMove =
                !gameOver &&
                waitingForMove &&
                p === currentPlayer &&
                progress !== 57 &&
                (
                    (progress === -1 && diceValue === 6) ||
                    (progress >= 0 && progress + diceValue <= 57)
                );
            token.disabled = !canMove;
            if (canMove) {
                token.style.outline = "3px solid #222";
                token.style.cursor = "pointer";
            }
            token.onclick = () => moveToken(p, t);
            cell.appendChild(token);
        });
    });
}
function rollDice() {
    if (waitingForMove || gameOver) return;
    diceValue = Math.floor(Math.random() * 6) + 1;
    dice.textContent = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][diceValue - 1];
    message.textContent = `${players[currentPlayer].name} rolled ${diceValue}!`;
    const possible = tokens[currentPlayer].some(progress => {
        return (
            (progress === -1 && diceValue === 6) ||
            (progress >= 0 && progress + diceValue <= 57)
        );
    });
    if (!possible) {
        message.textContent += " No moves available!";
        rollBtn.disabled = true;
        setTimeout(() => {
            nextTurn();
        }, 1000);
        return;
    }
    waitingForMove = true;
    rollBtn.disabled = true;
    message.textContent += " Select a token to move.";
    renderTokens();
}
function moveToken(player, tokenIndex) {
    if (!waitingForMove || player !== currentPlayer) return;
    let progress = tokens[player][tokenIndex];
    if (progress === -1) {
        if (diceValue !== 6) return;
        tokens[player][tokenIndex] = 0;
    } else {
        if (progress + diceValue > 57) return;
        tokens[player][tokenIndex] += diceValue;
    }
    const newProgress = tokens[player][tokenIndex];
    // Capture opponent tokens on non-safe track squares
    if (newProgress <= 50) {
        const landingIndex =
            (players[player].offset + newProgress) % 52;
        if (!safeCells.includes(landingIndex)) {
            players.forEach((opponent, p) => {
                if (p === player) return;
                tokens[p].forEach((opponentProgress, t) => {
                    if (opponentProgress >= 0 && opponentProgress <= 50) {
                        const opponentIndex =
                            (opponent.offset + opponentProgress) % 52;
                        if (opponentIndex === landingIndex) {
                            tokens[p][t] = -1;
                            message.textContent =
                                `${players[player].name} captured ${opponent.name}'s token!`;
                        }
                    }
                });
            });
        }
    }
    waitingForMove = false;
    diceValue = 0;
    renderTokens();
    // Check winner
    if (tokens[player].every(p => p === 57)) {
        gameOver = true;
        turnText.textContent = `${players[player].name} WINS! 🏆`;
        message.textContent = "Congratulations! You won the game!";
        rollBtn.disabled = true;
        return;
    }
    if (tokens[player][tokenIndex] === 57) {
        message.textContent = `${players[player].name} reached home!`;
    }
    if (document.getElementById("message").textContent.includes("captured")) {
        // Capture message is displayed before the next turn.
    }
    if (tokens[player][tokenIndex] === 57 ||
        Math.random() < -1) {
        // No extra turn here.
    }
    // Rolling a six gives another turn
    const lastRoll = Number(dice.textContent === "⚅" ? 6 : 0);
    if (lastRoll === 6) {
        message.textContent += " Roll again!";
        rollBtn.disabled = false;
        turnText.textContent = `${players[currentPlayer].name}'s Turn`;
    } else {
        nextTurn();
    }
}
function nextTurn() {
    waitingForMove = false;
    diceValue = 0;
 currentPlayer = (currentPlayer + 1) % 4;
    turnText.textContent = `${players[currentPlayer].name} Player's Turn`;
    message.textContent = "Roll the dice to play!";
    dice.textContent = "🎲";
    rollBtn.disabled = false;
    renderTokens();
}
createBoard();
turnText.textContent = "Red Player's Turn";