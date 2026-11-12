
import { auth, db } from "../firebase.js";

import {
    collection,
    addDoc,
    doc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const API_URL = "https://marcconrad.com/uob/banana/api.php?out=json";

// =========================================
// HTML ELEMENTS
// =========================================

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

// =========================================
// HARD LEVEL SETTINGS
// =========================================

const ROUND_TIME = 25;
const INITIAL_LIVES = 2;
const POINTS_PER_CORRECT_ANSWER = 10;

let score = 0;
let lives = INITIAL_LIVES;
let timeLeft = ROUND_TIME;

let correctAnswer = null;

let gameStarted = false;
let gameEnded = false;
let loadingPuzzle = false;
let historySaved = false;

let soundEnabled = false;

let countdownInterval = null;
let clockInterval = null;
let musicInterval = null;

let audioContext = null;
let currentNote = 0;

// =========================================
// HARD LEVEL BACKGROUND MUSIC
// =========================================

const hardMelody = [
    659.25, 783.99, 987.77, 783.99,
    880.00, 1046.50, 987.77, 880.00,

    783.99, 987.77, 1174.66, 1046.50,
    880.00, 783.99, 659.25, 783.99,

    987.77, 1174.66, 1318.51, 1174.66,
    1046.50, 987.77, 880.00, 987.77,

    1174.66, 1318.51, 1567.98, 1318.51,
    1174.66, 1046.50, 987.77, 880.00,

    783.99, 987.77, 1046.50, 1174.66,
    1318.51, 1174.66, 1046.50, 987.77,

    880.00, 987.77, 1174.66, 1318.51,
    1174.66, 1046.50, 880.00, 783.99
];

// =========================================
// AUDIO CONTEXT
// =========================================

function getAudioContext() {
    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
        return null;
    }

    if (!audioContext) {
        audioContext = new AudioContextClass();
    }

    return audioContext;
}

// =========================================
// PLAY MUSIC NOTE
// =========================================

function playMusicNote(frequency) {
    if (!audioContext || !soundEnabled) {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = audioContext.currentTime;
    const noteDuration = 0.30;

    oscillator.type = "triangle";

    oscillator.frequency.setValueAtTime(
        frequency,
        startTime
    );

    gain.gain.setValueAtTime(0.0001, startTime);

    gain.gain.exponentialRampToValueAtTime(
        0.035,
        startTime + 0.04
    );

    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + noteDuration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + noteDuration);
}

// =========================================
// PLAY NEXT MUSIC NOTE
// =========================================

function playNextMusicNote() {
    if (!soundEnabled || gameEnded) {
        return;
    }

    const frequency = hardMelody[currentNote];

    playMusicNote(frequency);

    currentNote++;

    if (currentNote >= hardMelody.length) {
        currentNote = 0;
    }
}

// =========================================
// START BACKGROUND MUSIC
// =========================================

async function startBackgroundMusic() {
    try {
        const context = getAudioContext();

        if (!context) {
            console.warn("Web Audio API is not supported.");
            return;
        }

        if (context.state === "suspended") {
            await context.resume();
        }

        soundEnabled = true;
        currentNote = 0;

        soundButton.textContent = "🔊";
        soundButton.setAttribute("aria-pressed", "true");
        soundButton.setAttribute("aria-label", "Turn music off");
        soundButton.setAttribute("title", "Turn music off");

        playNextMusicNote();

        if (musicInterval) {
            clearInterval(musicInterval);
        }

        musicInterval = setInterval(() => {
            playNextMusicNote();
        }, 340);

    } catch (error) {
        console.error("Unable to start background music:", error);
        stopBackgroundMusic();
    }
}

// =========================================
// STOP BACKGROUND MUSIC
// =========================================

function stopBackgroundMusic() {
    soundEnabled = false;

    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }

    soundButton.textContent = "🔇";
    soundButton.setAttribute("aria-pressed", "false");
    soundButton.setAttribute("aria-label", "Turn music on");
    soundButton.setAttribute("title", "Turn music on");
}

// =========================================
// MUSIC ON / OFF CONTROL
// =========================================

soundButton.addEventListener("click", async () => {
    if (soundEnabled) {
        stopBackgroundMusic();
    } else {
        await startBackgroundMusic();
    }
});

// =========================================
// GAME SOUND EFFECTS
// =========================================

function playSound(frequency = 600) {
    try {
        const context = getAudioContext();

        if (!context) {
            return;
        }

        if (context.state === "suspended") {
            context.resume();
        }

        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.07, context.currentTime);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime + 0.15
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start();
        oscillator.stop(context.currentTime + 0.15);

    } catch (error) {
        console.warn("Sound effect could not be played.", error);
    }
}

// =========================================
// DATE AND WORLD CLOCK
// =========================================

function updateDate() {
    const now = new Date();

    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();

    dateDisplay.textContent = `${day}-${month}-${year}`;
}

function updateClock() {
    const now = new Date();

    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");

    clockDisplay.textContent = `${hours}:${minutes}:${seconds}`;
}

// =========================================
// GET PLAYER USERNAME FROM FIRESTORE
// =========================================

async function getPlayerUsername(user) {
    try {
        const userReference = doc(db, "users", user.uid);
        const userSnapshot = await getDoc(userReference);

        if (userSnapshot.exists()) {
            const userData = userSnapshot.data();

            return (
                userData.displayName ||
                userData.name ||
                userData.username ||
                userData.playerName ||
                userData.fullName ||
                user.displayName ||
                user.email?.split("@")[0] ||
                "Player"
            );
        }

        return (
            user.displayName ||
            user.email?.split("@")[0] ||
            "Player"
        );

    } catch (error) {
        console.error("Unable to retrieve player name:", error);

        return (
            user.displayName ||
            user.email?.split("@")[0] ||
            "Player"
        );
    }
}

// =========================================
// SAVE HARD GAME HISTORY TO FIRESTORE
// =========================================

async function saveGameHistory() {
    if (historySaved) {
        return false;
    }

    historySaved = true;

    const user = auth.currentUser;

    if (!user) {
        console.error("No logged-in player found.");
        return false;
    }

    try {
        const username = await getPlayerUsername(user);

        const historyReference = collection(
            db,
            "users",
            user.uid,
            "gameHistory"
        );

        await addDoc(historyReference, {
            userId: user.uid,
            username: username,
            level: "Hard",
            score: score,
            date: new Date().toISOString(),
            createdAt: serverTimestamp()
        });

        console.log("Hard Level game history saved successfully.");

        return true;

    } catch (error) {
        console.error("Error saving Hard Level game history:", error);
        return false;
    }
}

// =========================================
// RESET TIMER AND LIVES FOR A NEW PUZZLE
// =========================================

function resetPuzzleRound() {
    // Stop the previous puzzle timer
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }

    // Reset timer and lives for the new puzzle
    gameStarted = false;
    timeLeft = ROUND_TIME;
    lives = INITIAL_LIVES;

    // Update the screen
    timerDisplay.textContent = timeLeft;
    livesDisplay.textContent = lives;

    // Clear previous answer
    answerInput.value = "";
}

// =========================================
// START GAME AND COUNTDOWN
// =========================================

function startGame() {
    if (gameStarted || gameEnded || loadingPuzzle) {
        return;
    }

    gameStarted = true;

    updateClock();

    // Start the world clock only once
    if (!clockInterval) {
        clockInterval = setInterval(updateClock, 1000);
    }

    // Start the 25-second countdown for this puzzle
    countdownInterval = setInterval(() => {
        if (gameEnded) {
            return;
        }

        timeLeft = Math.max(0, timeLeft - 1);

        timerDisplay.textContent = timeLeft;

        if (timeLeft === 0) {
            endGame(
                `Time is up! Your final score is ${score}.`
            );
        }

    }, 1000);

    gameMessage.textContent =
        "The challenge is on! Solve the puzzle before time runs out.";
}

// =========================================
// LOAD BANANA GAME API PUZZLE
// =========================================

async function loadPuzzle() {
    if (gameEnded) {
        return;
    }

    // Reset timer and lives for every new puzzle
    resetPuzzleRound();

    loadingPuzzle = true;

    submitButton.disabled = true;
    answerInput.disabled = true;

    puzzleStatus.textContent = "Loading a new puzzle...";

    puzzleImage.onload = null;
    puzzleImage.onerror = null;
    puzzleImage.removeAttribute("src");

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`API request failed: ${response.status}`);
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

                // Do not automatically focus the input.
                // The timer starts when the player interacts.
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

// =========================================
// END GAME
// =========================================

async function endGame(message) {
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

    stopBackgroundMusic();

    gameMessage.textContent =
        message + " Saving your game history...";

    const saved = await saveGameHistory();

    if (saved) {
        gameMessage.textContent =
            message + " Your game result has been saved!";
    } else {
        gameMessage.textContent =
            message + " Unable to save your game history.";
    }
}

// =========================================
// UPDATE SCORE AND LIVES
// =========================================

function updateScore() {
    scoreDisplay.textContent = score;
}

function updateLives() {
    livesDisplay.textContent = lives;
}

// =========================================
// START TIMER WHEN PLAYER USES INPUT
// =========================================

answerInput.addEventListener("focus", startGame);
answerInput.addEventListener("input", startGame);

// =========================================
// CHECK PLAYER ANSWER
// =========================================

answerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (gameEnded || loadingPuzzle) {
        return;
    }

    startGame();

    if (answerInput.value.trim() === "") {
        gameMessage.textContent =
            "Please enter your answer first.";
        return;
    }

    const playerAnswer = Number(answerInput.value);

    if (playerAnswer === correctAnswer) {
        // Add points without resetting the total score
        score += POINTS_PER_CORRECT_ANSWER;

        updateScore();

        playSound(900);

        gameMessage.textContent =
            "Excellent! Correct answer! Loading your next puzzle...";

        answerInput.value = "";

        // The next puzzle will reset timer to 25s and lives to 2
        await loadPuzzle();

    } else {
        // Deduct one life for an incorrect answer
        lives--;

        updateLives();

        playSound(220);

        answerInput.value = "";

        if (lives <= 0) {
            endGame(
                `Game over! Your final score is ${score}.`
            );

        } else {
            gameMessage.textContent =
                `Incorrect answer! You have only ${lives} lives remaining.`;

            answerInput.focus();
        }
    }
});

// =========================================
// BACK TO HOME PAGE
// =========================================

backButton.addEventListener("click", () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    stopBackgroundMusic();

    window.location.href = "../HomePage/home.html";
});

// =========================================
// INITIAL GAME SETUP
// =========================================

updateDate();
updateClock();

updateScore();
updateLives();

timerDisplay.textContent = ROUND_TIME;

loadPuzzle();

// =========================================
// CLEAN UP WHEN LEAVING THE PAGE
// =========================================

window.addEventListener("pagehide", () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);
    clearInterval(musicInterval);

    if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
    }
});
