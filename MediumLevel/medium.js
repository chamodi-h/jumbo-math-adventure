import { auth, db } from "../firebase.js";

import {
    doc,
    getDoc,
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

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

// MEDIUM LEVEL settings

const ROUND_TIME = 40;
const INITIAL_LIVES = 3;
const POINTS_PER_CORRECT_ANSWER = 10;
const MAX_SCORE = 100;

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

// Background music

const mediumMelody = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 783.99, 880.00,

    783.99, 698.46, 659.25, 587.33,
    523.25, 587.33, 659.25, 783.99,

    880.00, 783.99, 698.46, 659.25,
    587.33, 659.25, 783.99, 880.00,

    1046.50, 880.00, 783.99, 698.46,
    659.25, 587.33, 523.25, 659.25
];

// Audio context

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

function playMusicNote(frequency) {
    if (!audioContext || !soundEnabled) {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = audioContext.currentTime;
    const noteDuration = 0.32;

    oscillator.type = "sine";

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

function playNextMusicNote() {
    if (!soundEnabled || gameEnded) {
        return;
    }

    const frequency = mediumMelody[currentNote];

    playMusicNote(frequency);

    currentNote++;

    if (currentNote >= mediumMelody.length) {
        currentNote = 0;
    }
}

// Start and stop background music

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
        }, 380);

    } catch (error) {
        console.error("Unable to start background music:", error);
        stopBackgroundMusic();
    }
}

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

// Music button

soundButton.addEventListener("click", async () => {
    if (soundEnabled) {
        stopBackgroundMusic();
    } else {
        await startBackgroundMusic();
    }
});

// Game sound effects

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

// Date and clock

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

// Get player username from Firestore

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

// Save game history to Firestore

async function saveGameHistory() {
    if (historySaved) {
        return true;
    }

    const user = auth.currentUser;

    if (!user) {
        console.error("No authenticated player found.");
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
            level: "Medium",
            score: score,
            date: new Date().toISOString(),
            createdAt: serverTimestamp()
        });

        historySaved = true;

        console.log("Medium game history saved successfully.");

        return true;

    } catch (error) {
        console.error("Error saving Medium game history:", error);
        return false;
    }
}

// Reset timer and lives

function resetPuzzleRound() {
    clearInterval(countdownInterval);
    countdownInterval = null;

    gameStarted = false;

    timeLeft = ROUND_TIME;
    lives = INITIAL_LIVES;

    timerDisplay.textContent = timeLeft;

    updateLives();

    answerInput.value = "";
}

// Start game and countdown

function startGame() {
    if (gameStarted || gameEnded || loadingPuzzle) {
        return;
    }

    gameStarted = true;

    updateClock();

    if (!clockInterval) {
        clockInterval = setInterval(updateClock, 1000);
    }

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
        "Good luck! Solve the puzzle before time runs out.";
}

// Loading Banana API

async function loadPuzzle() {
    if (gameEnded || loadingPuzzle) {
        return;
    }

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

// Show the result popup with mini red balloon images

function showResultPopup(message) {
    const overlay = document.createElement("div");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.background = "rgba(0, 0, 0, 0.65)";
    overlay.style.display = "flex";
    overlay.style.alignItems = "center";
    overlay.style.justifyContent = "center";
    overlay.style.padding = "20px";
    overlay.style.zIndex = "10000";
    overlay.style.overflow = "hidden";

    // Add mini red balloon images only for congratulations.

    if (message.toLowerCase().includes("congratulations")) {
        const balloonStyle = document.createElement("style");

        balloonStyle.textContent = `
            @keyframes mediumRedBalloonFall {
                0% {
                    transform: translateY(-100px) rotate(-12deg);
                    opacity: 0;
                }
                10% {
                    opacity: 1;
                }
                100% {
                    transform: translateY(110vh) rotate(18deg);
                    opacity: 1;
                }
            }

            .medium-balloon-image {
                position: absolute;
                top: -100px;
                width: 34px;
                height: 58px;
                object-fit: contain;
                animation-name: mediumRedBalloonFall;
                animation-timing-function: linear;
                animation-iteration-count: infinite;
                pointer-events: none;
            }
        `;

        document.head.appendChild(balloonStyle);

        // Small red balloon illustration (SVG image).

        const balloonSvg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="80" height="130" viewBox="0 0 80 130">
                <defs>
                    <radialGradient id="mediumRedShine" cx="30%" cy="25%" r="70%">
                        <stop offset="0%" stop-color="#ffb3b3"/>
                        <stop offset="35%" stop-color="#ff3333"/>
                        <stop offset="100%" stop-color="#b30000"/>
                    </radialGradient>
                </defs>
                <ellipse cx="40" cy="43" rx="29" ry="37" fill="url(#mediumRedShine)" stroke="#990000" stroke-width="1.5"/>
                <ellipse cx="29" cy="26" rx="7" ry="12" fill="#ffffff" opacity="0.35" transform="rotate(25 29 26)"/>
                <path d="M35 78 L45 78 L40 86 Z" fill="#b30000"/>
                <path d="M40 86 C32 98 48 108 39 128" fill="none" stroke="#eeeeee" stroke-width="1.5"/>
            </svg>
        `;

        const balloonImage = "data:image/svg+xml;charset=UTF-8," +
            encodeURIComponent(balloonSvg);

        // Create 30 small red balloon images.

        for (let i = 0; i < 30; i++) {
            const balloon = document.createElement("img");

            balloon.src = balloonImage;
            balloon.alt = "";
            balloon.className = "medium-balloon-image";
            balloon.style.left = `${Math.random() * 100}%`;
            balloon.style.width = `${24 + Math.random() * 16}px`;
            balloon.style.height = `${42 + Math.random() * 24}px`;
            balloon.style.animationDuration = `${4 + Math.random() * 4}s`;
            balloon.style.animationDelay = `${Math.random() * 5}s`;
            balloon.style.zIndex = "10001";

            overlay.appendChild(balloon);
        }
    }

    // Popup design

    const popup = document.createElement("div");
    popup.style.position = "relative";
    popup.style.zIndex = "10002";
    popup.style.width = "100%";
    popup.style.maxWidth = "360px";
    popup.style.padding = "25px";
    popup.style.background = "#ffffff";
    popup.style.borderRadius = "12px";
    popup.style.textAlign = "center";
    popup.style.fontFamily = "Arial, Helvetica, sans-serif";
    popup.style.boxShadow = "0 5px 20px rgba(0, 0, 0, 0.3)";

    const messageText = document.createElement("p");
    messageText.textContent = message;
    messageText.style.color = "#222222";
    messageText.style.fontSize = "16px";
    messageText.style.lineHeight = "1.5";
    messageText.style.margin = "0 0 20px";

    const okayButton = document.createElement("button");
    okayButton.type = "button";
    okayButton.textContent = "OK";
    okayButton.style.padding = "10px 28px";
    okayButton.style.border = "none";
    okayButton.style.borderRadius = "7px";
    okayButton.style.background = "#246b25";
    okayButton.style.color = "#ffffff";
    okayButton.style.fontSize = "15px";
    okayButton.style.fontWeight = "bold";
    okayButton.style.cursor = "pointer";

    okayButton.addEventListener("click", () => {
        window.location.href = "../HomePage/home.html?showLevels=1";
    });

    popup.appendChild(messageText);
    popup.appendChild(okayButton);
    overlay.appendChild(popup);
    document.body.appendChild(overlay);

    okayButton.focus();
}

// End game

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

    // Show a popup

    if (
        message.startsWith("Time is up!") ||
        score >= MAX_SCORE
    ) {
        const popupMessage = saved
            ? (score >= MAX_SCORE
                ? "Congratulations! You completed the Medium Level with a score of 100. Your game result has been saved!"
                : "Time is up! Your adventure has ended. Your game result has been saved!")
            : (score >= MAX_SCORE
                ? "Congratulations! You completed the Medium Level with a score of 100. Your game result could not be saved."
                : "Time is up! Your adventure has ended. Your game result could not be saved.");

        showResultPopup(popupMessage);
    }
}

// Update score and lives display

function updateScore() {
    scoreDisplay.textContent = score;
}

function updateLives() {
    livesDisplay.textContent = lives;
}

answerInput.addEventListener("focus", startGame);
answerInput.addEventListener("input", startGame);

// Check player answer

answerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (gameEnded || loadingPuzzle) {
        return;
    }

    if (answerInput.value.trim() === "") {
        gameMessage.textContent =
            "Please enter your answer first.";
        return;
    }

    startGame();

    if (gameEnded) {
        return;
    }

    const playerAnswer = Number(answerInput.value);

    if (playerAnswer === correctAnswer) {

        score = Math.min(
            score + POINTS_PER_CORRECT_ANSWER,
            MAX_SCORE
        );

        updateScore();

        playSound(800);

        if (score >= MAX_SCORE) {
            await endGame(
                "Congratulations! You completed the Medium Level with a score of 100!"
            );

            return;
        }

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

// Back button

backButton.addEventListener("click", async () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);

    stopBackgroundMusic();

    if (!gameEnded && score > 0) {
        gameEnded = true;

        gameMessage.textContent =
            "Saving your game history...";

        await saveGameHistory();
    }

    window.location.href = "../HomePage/home.html";
});

updateDate();
updateClock();

updateScore();
updateLives();

timerDisplay.textContent = ROUND_TIME;

loadPuzzle();

window.addEventListener("pagehide", () => {
    clearInterval(countdownInterval);
    clearInterval(clockInterval);
    clearInterval(musicInterval);

    if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
    }
});