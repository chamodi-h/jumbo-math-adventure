
const API_URL = "https://marcconrad.com/uob/banana/api.php?out=json";

const answerForm = document.getElementById("answer-form");
const answerInput = document.getElementById("answer-input");
const submitButton = document.getElementById("submit-button");

const puzzleImage = document.getElementById("puzzle-image");
const puzzleStatus = document.getElementById("puzzle-status");

const scoreDisplay = document.getElementById("score");
const livesDisplay = document.getElementById("lives");
const timerDisplay = document.getElementById("timer");

const clockDisplay = document.getElementById("clock-display");
const dateDisplay = document.getElementById("date-display");

const gameMessage = document.getElementById("game-message");
const backButton = document.getElementById("back-button");
const soundButton = document.getElementById("sound-button");

let score = 0;
let lives = 5;
let timeLeft = 60;

let correctAnswer = null;

let gameStarted = false;
let gameEnded = false;
let loadingPuzzle = false;
let soundEnabled = true;

let countdownInterval = null;
let clockInterval = null;
let startTime = null;

let audioContext = null;

// Display the current date.
function updateDate() {
    const now = new Date();

    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();

    dateDisplay.textContent = `${day}-${month}-${year}`;
}

// Update the elapsed game clock.
function updateClock() {
    if (!startTime) {
        clockDisplay.textContent = "00:00:00";
        return;
    }

    const elapsedSeconds = Math.floor(
        (Date.now() - startTime) / 1000
    );

    const hours = String(
        Math.floor(elapsedSeconds / 3600)
    ).padStart(2, "0");

    const minutes = String(
        Math.floor((elapsedSeconds % 3600) / 60)
    ).padStart(2, "0");

    const seconds = String(
        elapsedSeconds % 60
    ).padStart(2, "0");

    clockDisplay.textContent =
        `${hours}:${minutes}:${seconds}`;
}

// Start the 60-second countdown.
function startGame() {
    if (gameStarted || gameEnded) {
        return;
    }

    gameStarted = true;
    startTime = Date.now();

    updateClock();

    clockInterval = setInterval(updateClock, 1000);

    countdownInterval = setInterval(() => {
        if (gameEnded) {
            return;
        }

        timeLeft = Math.max(0, timeLeft - 1);
        timerDisplay.textContent = timeLeft;

        if (timeLeft === 0) {
            endGame("Time is up! Your adventure has ended.");
        }
    }, 1000);

    gameMessage.textContent =
        "Good luck! Solve the puzzle before time runs out.";
}

// Play a short sound.
function playSound(frequency = 600) {
    if (!soundEnabled) {
        return;
    }

    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            return;
        }

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(
            0.08,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.15
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.15);
    } catch (error) {
        console.warn("Sound could not be played.", error);
    }
}

// Load a new puzzle from the Banana Game API.
async function loadPuzzle() {
    if (gameEnded) {
        return;
    }

    loadingPuzzle = true;
    submitButton.disabled = true;
    answerInput.disabled = true;

    puzzleStatus.textContent = "Loading a new puzzle...";
    puzzleImage.removeAttribute("src");

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                `API request failed: ${response.status}`
            );
        }

        const data = await response.json();

        if (
            !data.question ||
            data.solution === undefined ||
            data.solution === null
        ) {
            throw new Error("Invalid puzzle data received.");
        }

        const parsedAnswer = Number(data.solution);

        if (!Number.isFinite(parsedAnswer)) {
            throw new Error("Invalid puzzle solution received.");
        }

        correctAnswer = parsedAnswer;

        puzzleImage.onload = () => {
            puzzleStatus.textContent =
                "Study the puzzle and enter your answer.";

            loadingPuzzle = false;

            if (!gameEnded) {
                answerInput.disabled = false;
                submitButton.disabled = false;
                answerInput.focus();
            }
        };

        puzzleImage.onerror = () => {
            loadingPuzzle = false;
            puzzleStatus.textContent =
                "Unable to display the puzzle image.";

            gameMessage.textContent =
                "Please try loading the puzzle again.";

            submitButton.disabled = true;
            answerInput.disabled = true;
        };

        puzzleImage.src = data.question;

    } catch (error) {
        console.error("Puzzle loading error:", error);

        loadingPuzzle = false;

        puzzleStatus.textContent =
            "Unable to load the puzzle. Please try again.";

        gameMessage.textContent =
            "Check your internet connection and reload the page.";

        submitButton.disabled = true;
        answerInput.disabled = true;
    }
}

// End the game.
function endGame(message) {
    if (gameEnded) {
        return;
    }

    gameEnded = true;

    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    countdownInterval = null;
    clockInterval = null;

    answerInput.disabled = true;
    submitButton.disabled = true;

    gameMessage.textContent = message;
}

// Update the score.
function updateScore() {
    scoreDisplay.textContent = score;
}

// Update the lives.
function updateLives() {
    livesDisplay.textContent = lives;
}

// Start the timer when the player begins entering an answer.
answerInput.addEventListener("focus", startGame);
answerInput.addEventListener("input", startGame);

// Check the player's answer.
answerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (gameEnded || loadingPuzzle) {
        return;
    }

    startGame();

    const playerAnswer = Number(answerInput.value);

    if (answerInput.value.trim() === "") {
        gameMessage.textContent =
            "Please enter your answer first.";
        return;
    }

    if (playerAnswer === correctAnswer) {
        score += 10;
        updateScore();

        playSound(800);

        gameMessage.textContent =
            "Correct answer! Well done! Loading your next puzzle...";

        answerInput.value = "";

        await loadPuzzle();

    } else {
        lives--;
        updateLives();

        playSound(250);

        answerInput.value = "";

        if (lives <= 0) {
            endGame(
                `Game over! Your final score is ${score}.`
            );
        } else {
            gameMessage.textContent =
                `Incorrect answer! Try again. You have ${lives} lives remaining.`;

            answerInput.focus();
        }
    }
});

// Back to the home page.
backButton.addEventListener("click", () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    window.location.href = "../HomePage/home.html";
});

// Turn sound on and off.
soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundButton.textContent =
        soundEnabled ? "🔊" : "🔇";

    soundButton.setAttribute(
        "aria-pressed",
        String(soundEnabled)
    );

    soundButton.setAttribute(
        "aria-label",
        soundEnabled ? "Turn sound off" : "Turn sound on"
    );

    if (soundEnabled) {
        playSound();
    }
});

// Initial game setup.
updateDate();
updateClock();
updateScore();
updateLives();

loadPuzzle();

// Clean up when leaving the page.
window.addEventListener("pagehide", () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
    }
});
