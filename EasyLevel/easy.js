
const answerForm = document.getElementById("answer-form");
const answerInput = document.getElementById("answer-input");
const submitButton = document.getElementById("submit-button");

const scoreDisplay = document.getElementById("score");
const livesDisplay = document.getElementById("lives");
const timerDisplay = document.getElementById("timer");
const clockDisplay = document.getElementById("clock-display");
const dateDisplay = document.getElementById("date-display");

const gameMessage = document.getElementById("game-message");
const puzzleStatus = document.getElementById("puzzle-status");
const puzzleImage = document.getElementById("puzzle-image");

const backButton = document.getElementById("back-button");
const soundButton = document.getElementById("sound-button");

let score = 0;
let lives = 5;
let timeLeft = 60;

let gameStarted = false;
let gameEnded = false;
let soundEnabled = true;

let countdownInterval = null;
let clockInterval = null;
let startTime = null;
let audioContext = null;

const PUZZLE_IMAGE_URL =
    "https://www.sanfoh.com/uob/banana/data/t70c9af9b2750792cc9835e656cn64.png";

// Display the current date.
function updateDate() {
    const now = new Date();

    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();

    dateDisplay.textContent = `${day}-${month}-${year}`;
}

// Display elapsed playing time.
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

    clockDisplay.textContent = `${hours}:${minutes}:${seconds}`;
}

// Start the game timer only when the player begins interacting.
function startGame() {
    if (gameStarted || gameEnded) {
        return;
    }

    gameStarted = true;
    startTime = Date.now();

    gameMessage.textContent = "Good luck! Solve the puzzle before time runs out.";

    updateClock();

    clockInterval = setInterval(updateClock, 1000);

    countdownInterval = setInterval(() => {
        if (gameEnded) {
            return;
        }

        timeLeft = Math.max(0, timeLeft - 1);
        timerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            endGame("Time is up! Return home to try again.");
        }
    }, 1000);
}

// Stop the game and disable answer entry.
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

// Play a short sound using the browser's audio system.
function playSound() {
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
        oscillator.frequency.value = 600;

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

// Update the date and initial displays.
updateDate();
updateClock();

scoreDisplay.textContent = score;
livesDisplay.textContent = lives;
timerDisplay.textContent = timeLeft;

// Check that the puzzle image loads.
puzzleImage.addEventListener("load", () => {
    puzzleStatus.textContent =
        "Puzzle loaded. Study the equations and enter your answer.";
});

puzzleImage.addEventListener("error", () => {
    puzzleStatus.textContent =
        "The puzzle image could not be loaded. Please check your internet connection.";

    gameMessage.textContent =
        "The puzzle is unavailable. Please try again later.";
});

// Start the timer when the player begins entering an answer.
answerInput.addEventListener("focus", startGame);
answerInput.addEventListener("input", startGame);

// Handle answer submission.
answerForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (gameEnded) {
        return;
    }

    startGame();
    playSound();

    const answer = answerInput.value.trim();

    if (answer === "") {
        gameMessage.textContent = "Please enter your answer first.";
        answerInput.focus();
        return;
    }

    /*
      The supplied URL provides a puzzle image only.
      It does not provide an answer-checking API or answer key.
      Therefore, this code does not mark answers correct or
      incorrect, or change the score and lives inaccurately.
    */
    gameMessage.textContent =
        "Answer submitted. Automatic answer checking is not connected yet.";

    answerInput.value = "";
    answerInput.focus();
});

// Back to the home page.
backButton.addEventListener("click", () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    window.location.href = "../HomePage/home.html";
});

// Toggle sound on and off.
soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundButton.textContent = soundEnabled ? "🔊" : "🔇";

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

// Clean up timers when leaving the page.
window.addEventListener("pagehide", () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
    }
});
