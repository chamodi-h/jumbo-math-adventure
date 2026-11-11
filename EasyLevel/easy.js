
import { auth, db } from "../firebase.js";

import {
    collection,
    addDoc,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const API_URL = "https://marcconrad.com/uob/banana/api.php?out=json";

// =====================================
// HTML ELEMENTS
// =====================================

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

// =====================================
// EASY LEVEL SETTINGS
// =====================================

let score = 0;
let lives = 5;
let timeLeft = 60;

let correctAnswer = null;

let gameStarted = false;
let gameEnded = false;
let loadingPuzzle = false;
let soundEnabled = false;

let countdownInterval = null;
let clockInterval = null;
let musicInterval = null;

let audioContext = null;
let currentNote = 0;

// =====================================
// EASY LEVEL BACKGROUND MUSIC
// =====================================

const easyMelody = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 783.99, 698.46,

    659.25, 783.99, 880.00, 783.99,
    659.25, 587.33, 523.25, 587.33,

    659.25, 783.99, 880.00, 1046.50,
    880.00, 783.99, 659.25, 587.33,

    523.25, 587.33, 659.25, 783.99,
    659.25, 587.33, 523.25, 523.25
];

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

// Play one music note.
function playMusicNote(frequency) {

    if (!audioContext || !soundEnabled) {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = audioContext.currentTime;
    const duration = 0.34;

    oscillator.type = "sine";

    oscillator.frequency.setValueAtTime(
        frequency,
        startTime
    );

    gain.gain.setValueAtTime(
        0.0001,
        startTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.035,
        startTime + 0.04
    );

    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
}

// Play the next note.
function playNextMusicNote() {

    if (!soundEnabled) {
        return;
    }

    const frequency = easyMelody[currentNote];

    playMusicNote(frequency);

    currentNote++;

    if (currentNote >= easyMelody.length) {
        currentNote = 0;
    }
}

// Start background music.
async function startBackgroundMusic() {

    try {

        const context = getAudioContext();

        if (!context) {
            return;
        }

        if (context.state === "suspended") {
            await context.resume();
        }

        soundEnabled = true;
        currentNote = 0;

        soundButton.textContent = "🔊";

        soundButton.setAttribute(
            "aria-label",
            "Turn music off"
        );

        soundButton.setAttribute(
            "aria-pressed",
            "true"
        );

        soundButton.setAttribute(
            "title",
            "Turn music off"
        );

        playNextMusicNote();

        musicInterval = setInterval(() => {
            playNextMusicNote();
        }, 400);

    } catch (error) {

        console.error(
            "Unable to start background music:",
            error
        );

        stopBackgroundMusic();
    }
}

// Stop background music.
function stopBackgroundMusic() {

    soundEnabled = false;

    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }

    soundButton.textContent = "🔇";

    soundButton.setAttribute(
        "aria-label",
        "Turn music on"
    );

    soundButton.setAttribute(
        "aria-pressed",
        "false"
    );

    soundButton.setAttribute(
        "title",
        "Turn music on"
    );
}

// Toggle music.
soundButton.addEventListener("click", async () => {

    if (soundEnabled) {
        stopBackgroundMusic();
    } else {
        await startBackgroundMusic();
    }

});

// =====================================
// DATE AND WORLD CLOCK
// =====================================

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

    clockDisplay.textContent =
        `${hours}:${minutes}:${seconds}`;
}

// =====================================
// START GAME AND TIMER
// =====================================

function startGame() {

    if (gameStarted || gameEnded) {
        return;
    }

    gameStarted = true;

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

// =====================================
// GAME SOUND EFFECTS
// =====================================

function playSound(frequency = 600) {

    if (!soundEnabled) {
        return;
    }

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

        gain.gain.setValueAtTime(
            0.06,
            context.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime + 0.15
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start();
        oscillator.stop(context.currentTime + 0.15);

    } catch (error) {

        console.warn("Sound could not be played.", error);
    }
}

// =====================================
// LOAD BANANA GAME API PUZZLE
// =====================================

async function loadPuzzle() {

    if (gameEnded) {
        return;
    }

    loadingPuzzle = true;

    submitButton.disabled = true;
    answerInput.disabled = true;

    puzzleStatus.textContent =
        "Loading a new puzzle...";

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

// =====================================
// SAVE GAME HISTORY TO FIRESTORE
// =====================================

async function saveGameHistory() {

    const user = auth.currentUser;

    if (!user) {

        console.error(
            "No logged-in player found. Game history was not saved."
        );

        return false;
    }

    try {

        // Retrieve the player's actual profile name.
        const userReference = doc(
            db,
            "users",
            user.uid
        );

        const userSnapshot = await getDoc(userReference);

        const userData = userSnapshot.exists()
            ? userSnapshot.data()
            : {};

        const username =
            userData.displayName ||
            userData.name ||
            user.displayName ||
            user.email?.split("@")[0] ||
            "Player";

        // Save the game result under the logged-in player's UID.
        const historyReference = collection(
            db,
            "users",
            user.uid,
            "gameHistory"
        );

        await addDoc(historyReference, {

            userId: user.uid,
            username: username,
            level: "Easy",
            score: score,
            date: new Date()

        });

        console.log(
            "Easy Level game history saved successfully."
        );

        return true;

    } catch (error) {

        console.error(
            "Error saving Easy Level game history:",
            error
        );

        return false;
    }
}

// =====================================
// END GAME
// =====================================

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

// =====================================
// UPDATE SCORE AND LIVES
// =====================================

function updateScore() {
    scoreDisplay.textContent = score;
}

function updateLives() {
    livesDisplay.textContent = lives;
}

// =====================================
// START TIMER WHEN PLAYER INTERACTS
// =====================================

answerInput.addEventListener("focus", startGame);
answerInput.addEventListener("input", startGame);

// =====================================
// CHECK PLAYER ANSWER
// =====================================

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

            await endGame(
                `Game over! Your final score is ${score}.`
            );

        } else {

            gameMessage.textContent =
                `Incorrect answer! Try again. You have ${lives} lives remaining.`;

            answerInput.focus();
        }
    }
});

// =====================================
// BACK TO HOME PAGE
// =====================================

backButton.addEventListener("click", () => {

    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    stopBackgroundMusic();

    window.location.href = "../HomePage/home.html";
});

// =====================================
// INITIAL GAME SETUP
// =====================================

updateDate();
updateClock();
updateScore();
updateLives();

timerDisplay.textContent = timeLeft;

loadPuzzle();

// =====================================
// CLEAN UP WHEN LEAVING THE PAGE
// =====================================

window.addEventListener("pagehide", () => {

    clearInterval(countdownInterval);
    clearInterval(clockInterval);
    clearInterval(musicInterval);

    if (
        audioContext &&
        audioContext.state !== "closed"
    ) {
        audioContext.close();
    }
});
