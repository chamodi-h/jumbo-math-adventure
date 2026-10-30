
import { auth } from "../firebase.js";

import { signOut } from
    "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

// =====================================
// Main menu and level selection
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
// Sound control
// =====================================

const soundButton =
    document.getElementById("sound-button");

const soundIcon =
    document.getElementById("sound-icon");

let soundEnabled = false;
let audioContext = null;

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

async function playAdventureSound() {
    if (!soundEnabled) return;

    try {
        const context = getAudioContext();

        if (!context) return;

        if (context.state === "suspended") {
            await context.resume();
        }

        const notes = [
            { frequency: 523.25, start: 0 },
            { frequency: 659.25, start: 0.12 },
            { frequency: 783.99, start: 0.24 }
        ];

        const startTime = context.currentTime;

        notes.forEach((note) => {
            const oscillator = context.createOscillator();
            const gain = context.createGain();

            oscillator.type = "sine";

            oscillator.frequency.setValueAtTime(
                note.frequency,
                startTime + note.start
            );

            gain.gain.setValueAtTime(
                0.0001,
                startTime + note.start
            );

            gain.gain.exponentialRampToValueAtTime(
                0.12,
                startTime + note.start + 0.025
            );

            gain.gain.exponentialRampToValueAtTime(
                0.0001,
                startTime + note.start + 0.2
            );

            oscillator.connect(gain);
            gain.connect(context.destination);

            oscillator.start(startTime + note.start);
            oscillator.stop(startTime + note.start + 0.22);
        });

    } catch (error) {
        console.error(
            "Unable to play adventure sound:",
            error
        );
    }
}

function playMenuSound() {
    if (soundEnabled) {
        playAdventureSound();
    }
}

// =====================================
// Switch between menu screens
// =====================================

function showMainMenu() {
    levelSelectionView.hidden = true;
    mainMenuView.hidden = false;
}

function showLevelSelection() {
    mainMenuView.hidden = true;
    levelSelectionView.hidden = false;

    difficultyMessage.textContent = "";

    playMenuSound();
}

// Start Game displays level selection.
startGameButton.addEventListener("click", () => {
    showLevelSelection();
});

// Back returns to the main menu.
backButton.addEventListener("click", () => {
    playMenuSound();
    showMainMenu();
});

// =====================================
// About dialog
// =====================================

const aboutDialog =
    document.getElementById("about-dialog");

aboutButton.addEventListener("click", () => {
    playMenuSound();
    aboutDialog.showModal();
});

// =====================================
// Leaderboard dialog
// =====================================

const leaderboardDialog =
    document.getElementById("leaderboard-dialog");

leaderboardButton.addEventListener("click", () => {
    playMenuSound();
    leaderboardDialog.showModal();
});

// =====================================
// Profile dialog
// =====================================

const profileDialog =
    document.getElementById("profile-dialog");

const profileName =
    document.getElementById("profile-name");

const profileEmail =
    document.getElementById("profile-email");

const profileMessage =
    document.getElementById("profile-message");

profileButton.addEventListener("click", () => {
    playMenuSound();

    const user = auth.currentUser;

    profileMessage.textContent = "";

    if (user) {
        profileName.textContent =
            user.displayName || "Jumbo Adventurer";

        profileEmail.textContent =
            user.email || "Email not available";
    } else {
        profileName.textContent = "Not signed in";
        profileEmail.textContent = "Not available";

        profileMessage.textContent =
            "Please log in to view your account details.";
    }

    profileDialog.showModal();
});

// =====================================
// Firebase Sign Out
// =====================================

signOutButton.addEventListener("click", async () => {
    const originalText = signOutButton.innerHTML;

    signOutButton.disabled = true;
    signOutButton.textContent = "Signing out...";

    try {
        await signOut(auth);

        window.location.href = "../LoginPage/login.html";

    } catch (error) {
        console.error("Sign out failed:", error);

        alert("Unable to sign out. Please try again.");

        signOutButton.disabled = false;
        signOutButton.innerHTML = originalText;
    }
});

// =====================================
// Close dialogs
// =====================================

document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => {
        const dialogId = button.dataset.close;
        const dialog = document.getElementById(dialogId);

        if (dialog) {
            dialog.close();
        }
    });
});

// Close a dialog when the user clicks its backdrop.
document.querySelectorAll(".game-dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
});

// =====================================
// Choose a difficulty level
// =====================================

document.querySelectorAll("[data-difficulty]").forEach((button) => {

    button.addEventListener("click", () => {

        playMenuSound();

        const difficulty = button.dataset.difficulty;

        // Save the selected difficulty.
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

            difficultyMessage.textContent =
                "Medium Level is coming soon!";

            return;
        }

        // HARD LEVEL
        if (difficulty === "high") {

            difficultyMessage.textContent =
                "Hard Level is coming soon!";

            return;
        }

    });

});

// =====================================
// Turn sound on or off
// =====================================

soundButton.addEventListener("click", async () => {

    soundEnabled = !soundEnabled;

    soundIcon.textContent =
        soundEnabled ? "🔊" : "🔇";

    const message = soundEnabled
        ? "Turn sound off"
        : "Turn sound on";

    soundButton.setAttribute(
        "aria-pressed",
        String(soundEnabled)
    );

    soundButton.setAttribute("aria-label", message);
    soundButton.setAttribute("title", message);

    if (soundEnabled) {
        await playAdventureSound();
    }

});
