
const SIZE = 5;
const TOTAL_TIME = 60;

let solution = [];
let board = [];
let given = [];
let selected = null;
let mistakes = 0;
let timeLeft = TOTAL_TIME;
let timer = null;
let ended = false;

const grid = document.getElementById("grid");
const statusText = document.getElementById("status");
const dots = document.querySelectorAll(".dot");
const keys = document.querySelectorAll(".key");
const timeText = document.getElementById("time");
const fill = document.getElementById("fill");
const restart = document.getElementById("restart");

function shuffle(arr) {
    let a = [...arr];

    for (let i = a.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }

    return a;
}

// Every row is a freshly shuffled 1-5, with no repeats in any column.
function generateSolution() {
    const rows = [];

    while (rows.length < SIZE) {
        const row = shuffle([1, 2, 3, 4, 5]);
        const clash = rows.some(other => other.some((v, c) => v === row[c]));
        if (!clash) rows.push(row);
    }

    return rows;
}

// Counts the ways to complete a board (stops at 2).
function countSolutions(b) {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (b[r][c] !== 0) continue;

            let count = 0;
            for (let n = 1; n <= SIZE && count < 2; n++) {
                if (b[r].includes(n) || b.some(row => row[c] === n)) continue;
                b[r][c] = n;
                count += countSolutions(b);
                b[r][c] = 0;
            }
            return count;
        }
    }
    return 1;
}

// Blank up to 14 squares while keeping exactly one correct answer.
function generatePuzzle() {
    solution = generateSolution();
    board = solution.map(row => [...row]);

    let blanks = 0;

    for (const pos of shuffle(Array.from({length: 25}, (_, i) => i))) {
        if (blanks === 14) break;

        const r = Math.floor(pos / SIZE);
        const c = pos % SIZE;
        board[r][c] = 0;

        if (countSolutions(board) === 1) {
            blanks++;
        } else {
            board[r][c] = solution[r][c];
        }
    }

    given = board.map(row => row.map(v => v !== 0));
}

function renderGrid() {
    grid.innerHTML = "";

    board.forEach((row, r) => {
        row.forEach((value, c) => {
            const cell = document.createElement("button");

            cell.className = "cell";
            cell.textContent = value || "";

            if (value !== 0) {
                cell.classList.add(given[r][c] ? "given" : "solved");
                cell.disabled = true;
            }

            if (
                selected &&
                selected.r === r &&
                selected.c === c
            ) {
                cell.classList.add("selected");
            }

            cell.onclick = () => {
                if (ended || board[r][c] !== 0) return;

                selected = {r, c};
                renderGrid();
            };

            grid.appendChild(cell);
        });
    });

    updateKeys();
}

function updateKeys() {
    keys.forEach(key => {
        key.disabled = ended || !selected;
    });
}


function moveSelection(dr, dc) {
    if (ended) return;

    // If nothing is selected yet, start from the first empty cell.
    if (!selected) {
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                if (board[r][c] === 0) {
                    selected = { r, c };
                    renderGrid();
                    setStatus("Square selected. Enter a number from 1 to 5.");
                    return;
                }
            }
        }
        return;
    }

    // Jump to the closest empty square in the chosen direction.
    let best = null;
    let bestScore = Infinity;

    board.forEach((row, r) => {
        row.forEach((value, c) => {
            const ahead = (r - selected.r) * dr + (c - selected.c) * dc;
            const side = Math.abs((r - selected.r) * dc) + Math.abs((c - selected.c) * dr);
            const score = ahead + side * SIZE;

            if (value === 0 && ahead > 0 && score < bestScore) {
                best = { r, c };
                bestScore = score;
            }
        });
    });

    if (best) {
        selected = best;
        renderGrid();
        setStatus("Square selected. Enter a number from 1 to 5.");
    }
}

function updateMistakes() {
    dots.forEach((dot, i) => {
        dot.classList.toggle("used", i < mistakes);
    });
}

function setStatus(message, type = "") {
    statusText.textContent = message;
    statusText.className = "status " + type;
}

function chooseNumber(number) {
    if (ended) return;

    if (!selected || board[selected.r][selected.c] !== 0) {
        setStatus("Select an empty square first.", "bad");
        return;
    }

    const {r, c} = selected;

    if (solution[r][c] === number) {
        board[r][c] = number;
        renderGrid();

        if (board.every(row => row.every(v => v !== 0))) {
            finish("Congratulations! Puzzle completed!", true);
        } else {
            setStatus("Correct number! Keep going.", "good");
        }

    } else {
        mistakes++;
        updateMistakes();

        const cell = grid.children[r * SIZE + c];

        if (cell) {
            cell.classList.add("wrong");
        }

        if (mistakes >= 3) {
            finish("Game Over! Three mistakes used.");
        } else {
            setStatus(
                `Wrong number! ${3 - mistakes} mistakes remaining.`,
                "bad"
            );
        }
    }
}

function updateTimer() {
    const seconds = Math.max(0, timeLeft);
    timeText.textContent = `${seconds.toFixed(1)}s`;

    const percent = (seconds / TOTAL_TIME) * 100;
    fill.style.width = `${percent}%`;
    fill.classList.toggle("low", seconds <= 5);
}

function finish(message, won = false) {
    ended = true;
    clearInterval(timer);

    setStatus(message, won ? "good" : "bad");
    updateKeys();
}

function startTimer() {
    clearInterval(timer);
    timeLeft = TOTAL_TIME;
    updateTimer();

    timer = setInterval(() => {
        if (ended) return;

        timeLeft = Math.max(0, timeLeft - 0.1);
        updateTimer();

        if (timeLeft <= 0) {
            finish("Time's up! Press PLAY AGAIN to try again.");
        }
    }, 100);
}

function newGame() {
    clearInterval(timer);

    mistakes = 0;
    timeLeft = TOTAL_TIME;
    selected = null;
    ended = false;

    generatePuzzle();
    updateMistakes();
    updateTimer();

    setStatus("Select an empty square to begin.");

    renderGrid();
    startTimer();
}

keys.forEach(key => {
    key.addEventListener("click", () => {
        chooseNumber(Number(key.dataset.n));
    });
});

restart.addEventListener("click", newGame);

document.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();

    if (key === "r") {
        newGame();
        return;
    }

    const directions = {
        w: [-1, 0], arrowup: [-1, 0],
        s: [1, 0], arrowdown: [1, 0],
        a: [0, -1], arrowleft: [0, -1],
        d: [0, 1], arrowright: [0, 1]
    };

    if (directions[key]) {
        e.preventDefault();
        moveSelection(...directions[key]);
        return;
    }

    if (/^[1-5]$/.test(e.key)) {
        e.preventDefault();
        chooseNumber(Number(e.key));
    }
});

newGame();

// Scale the game so the whole board fits the screen without scrolling.
function fitScreen() {
    const game = document.querySelector(".game");
    game.style.zoom = 1;
    const scale = Math.min(
        (window.innerHeight - 24) / game.offsetHeight,
        (window.innerWidth - 24) / game.offsetWidth,
        1.5
    );
    game.style.zoom = scale;
}

window.addEventListener("resize", fitScreen);
fitScreen();
