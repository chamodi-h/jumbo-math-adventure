
import { auth } from "../firebase.js";

import {
    signOut
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

// =====================================
// BANANA RAIN ANIMATION
// =====================================

const bananaRain =
    document.getElementById("banana-rain");

function createBananaRain() {

    if (!bananaRain) {
        return;
    }

    // Number of bananas falling on the screen.
    const bananaCount = 18;

    for (let i = 0; i < bananaCount; i++) {

        const banana = document.createElement("span");

        banana.classList.add("falling-banana");

        banana.textContent = "🍌";

        // Random horizontal position.
        const leftPosition = Math.random() * 100;

        // Random banana size.
        const bananaSize = 20 + Math.random() * 17;

        // Random falling speed.
        const fallingDuration = 7 + Math.random() * 7;

        // Negative delay makes bananas appear at different
        // positions immediately when the page loads.
        const animationDelay = -(Math.random() * fallingDuration);

        banana.style.left = `${leftPosition}%`;
        banana.style.fontSize = `${bananaSize}px`;

        banana.style.animationDuration =
            `${fallingDuration}s`;

        banana.style.animationDelay =
            `${animationDelay}s`;

        bananaRain.appendChild(banana);
    }

}

// Start banana rain.
createBananaRain();

// =====================================
// MAIN MENU AND LEVEL SELECTION
// =====================================

const mainMenuView =
    document.getElementById("main-menu-view");

const levelSelectionView =
    document.getElementById("level-selection-view");

const startGameButton =
    document.getElementById("start-game-button");

const backButton =
    document.getElementById("back-button");

const aboutButton =
    document.getElementById("about-button");

const leaderboardButton =
    document.getElementById("leaderboard-button");

const profileButton =
    document.getElementById("profile-button");

const signOutButton =
    document.getElementById("sign-out-button");

const difficultyMessage =
    document.getElementById("difficulty-message");

// =====================================
// BACKGROUND MUSIC
// =====================================

const soundButton =
    document.getElementById("sound-button");

const soundIcon =
    document.getElementById("sound-icon");

let soundEnabled = false;
let audioContext = null;
let musicInterval = null;
let currentNote = 0;

// A gentle, cheerful adventure melody.
const adventureMelody = [
    523.25, // C5
    659.25, // E5
    783.99, // G5
    659.25, // E5
    587.33, // D5
    698.46, // F5
    783.99, // G5
    659.25, // E5

    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
    880.00, // A5
    783.99, // G5
    659.25, // E5
    523.25  // C5
];

// Get or create the audio context.
function getAudioContext() {

    const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;

    if (!AudioContextClass) {
        return null;
    }

    if (!audioContext) {
        audioContext = new AudioContextClass();
    }

    return audioContext;
}

// Play one musical note.
function playMusicNote(frequency) {

    if (!audioContext || !soundEnabled) {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = audioContext.currentTime;
    const noteDuration = 0.36;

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
        0.045,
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

// Play the next note in the melody.
function playNextMusicNote() {

    if (!soundEnabled) {
        return;
    }

    const frequency =
        adventureMelody[currentNote];

    playMusicNote(frequency);

    currentNote++;

    if (currentNote >= adventureMelody.length) {
        currentNote = 0;
    }
}

// Start background music.
async function startBackgroundMusic() {

    try {

        const context = getAudioContext();

        if (!context) {
            console.warn(
                "Web Audio API is not supported in this browser."
            );

            return;
        }

        if (context.state === "suspended") {
            await context.resume();
        }

        soundEnabled = true;
        currentNote = 0;

        soundIcon.textContent = "🔊";

        soundButton.setAttribute(
            "aria-pressed",
            "true"
        );

        soundButton.setAttribute(
            "aria-label",
            "Turn music off"
        );

        soundButton.setAttribute(
            "title",
            "Turn music off"
        );

        // Play the first note immediately.
        playNextMusicNote();

        // Continue playing the melody.
        musicInterval = setInterval(() => {
            playNextMusicNote();
        }, 420);

    } catch (error) {

        console.error(
            "Unable to start background music:",
            error
        );

        soundEnabled = false;
        soundIcon.textContent = "🔇";

    }
}

// Stop background music.
function stopBackgroundMusic() {

    soundEnabled = false;

    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }

    soundIcon.textContent = "🔇";

    soundButton.setAttribute(
        "aria-pressed",
        "false"
    );

    soundButton.setAttribute(
        "aria-label",
        "Turn music on"
    );

    soundButton.setAttribute(
        "title",
        "Turn music on"
    );
}

// Toggle music on and off.
soundButton.addEventListener("click", async () => {

    if (soundEnabled) {
        stopBackgroundMusic();
    } else {
        await startBackgroundMusic();
    }

});

// =====================================
// SWITCH BETWEEN MENU SCREENS
// =====================================

function showMainMenu() {

    levelSelectionView.hidden = true;
    mainMenuView.hidden = false;

}

function showLevelSelection() {

    mainMenuView.hidden = true;
    levelSelectionView.hidden = false;

    difficultyMessage.textContent = "";

}

// Start Game displays level selection.
startGameButton.addEventListener("click", () => {

    showLevelSelection();

});

// Back returns to the main menu.
backButton.addEventListener("click", () => {

    showMainMenu();

});

// =====================================
// ABOUT DIALOG
// =====================================

const aboutDialog =
    document.getElementById("about-dialog");

aboutButton.addEventListener("click", () => {

    aboutDialog.showModal();

});

// =====================================
// LEADERBOARD PAGE NAVIGATION
// =====================================

leaderboardButton.addEventListener("click", () => {

    window.location.href =
        "../LeaderboardPage/leaderboard.html";

});

// =====================================
// PROFILE PAGE NAVIGATION
// =====================================

profileButton.addEventListener("click", () => {

    window.location.href =
        "../ProfilePage/profile.html";

});

// =====================================
// FIREBASE SIGN OUT
// =====================================

signOutButton.addEventListener("click", async () => {

    const originalContent =
        signOutButton.innerHTML;

    signOutButton.disabled = true;

    signOutButton.innerHTML = "…";

    try {

        await signOut(auth);

        window.location.href =
            "../LoginPage/login.html";

    } catch (error) {

        console.error(
            "Sign out failed:",
            error
        );

        alert(
            "Unable to sign out. Please try again."
        );

        signOutButton.disabled = false;
        signOutButton.innerHTML = originalContent;

    }

});

// =====================================
// CLOSE ABOUT DIALOG
// =====================================

document.querySelectorAll("[data-close]").forEach((button) => {

    button.addEventListener("click", () => {

        const dialogId = button.dataset.close;

        const dialog =
            document.getElementById(dialogId);

        if (dialog) {
            dialog.close();
        }

    });

});

// Close dialog when clicking outside it.
document.querySelectorAll(".game-dialog").forEach((dialog) => {

    dialog.addEventListener("click", (event) => {

        if (event.target === dialog) {
            dialog.close();
        }

    });

});

// =====================================
// CHOOSE A DIFFICULTY LEVEL
// =====================================

document.querySelectorAll("[data-difficulty]").forEach((button) => {

    button.addEventListener("click", () => {

        const difficulty = button.dataset.difficulty;

        // Save selected difficulty.
        try {

            sessionStorage.setItem(
                "jumboDifficulty",
                difficulty
            );

        } catch (error) {

            console.warn(
                "Unable to save selected difficulty.",
                error
            );

        }

        // EASY LEVEL
        if (difficulty === "low") {

            window.location.href =
                "../EasyLevel/easy.html";

            return;

        }

        // MEDIUM LEVEL
        if (difficulty === "medium") {

            window.location.href =
                "../MediumLevel/medium.html";

            return;

        }

        // HARD LEVEL
        if (difficulty === "high") {

            window.location.href =
                "../HardLevel/hard.html";

            return;

        }

    });

});

// =====================================
// CLEAN UP MUSIC WHEN LEAVING THE PAGE
// =====================================

window.addEventListener("pagehide", () => {

    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }

    if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
    }

});
