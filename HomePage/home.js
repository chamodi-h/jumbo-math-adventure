
import { auth } from "../firebase.js";
import { signOut } from
    "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

// =====================================
// Main menu buttons
// =====================================

const startGameButton =
    document.getElementById("start-game-button");

const aboutButton =
    document.getElementById("about-button");

const leaderboardButton =
    document.getElementById("leaderboard-button");

const profileButton =
    document.getElementById("profile-button");

const signOutButton =
    document.getElementById("sign-out-button");

// =====================================
// Sound control
// =====================================

const soundButton =
    document.getElementById("sound-button");

const soundIcon =
    document.getElementById("sound-icon");

// =====================================
// Dialogs
// =====================================

const difficultyDialog =
    document.getElementById("difficulty-dialog");

const aboutDialog =
    document.getElementById("about-dialog");

const leaderboardDialog =
    document.getElementById("leaderboard-dialog");

const profileDialog =
    document.getElementById("profile-dialog");

const difficultyMessage =
    document.getElementById("difficulty-message");

// =====================================
// Profile information
// =====================================

const profileName =
    document.getElementById("profile-name");

const profileEmail =
    document.getElementById("profile-email");

const profileMessage =
    document.getElementById("profile-message");

// =====================================
// Adventure sound effect
// =====================================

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

        // Short, cheerful three-note adventure sound.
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
// Start Game
// =====================================

startGameButton.addEventListener("click", () => {
    playMenuSound();

    difficultyMessage.textContent = "";
    difficultyDialog.showModal();
});

// =====================================
// About
// =====================================

aboutButton.addEventListener("click", () => {
    playMenuSound();
    aboutDialog.showModal();
});

// =====================================
// Leaderboard
// =====================================

leaderboardButton.addEventListener("click", () => {
    playMenuSound();
    leaderboardDialog.showModal();
});

// =====================================
// Profile
// =====================================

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
// Sign Out using Firebase
// =====================================

signOutButton.addEventListener("click", async () => {
    const originalText = signOutButton.innerHTML;

    signOutButton.disabled = true;
    signOutButton.textContent = "Signing out...";

    try {
        // Sign the user out of Firebase Authentication.
        await signOut(auth);

        // Redirect to the Login page after successful sign-out.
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

// Close dialogs when clicking outside their content.
document.querySelectorAll(".game-dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
});

// =====================================
// Choose difficulty
// =====================================

document.querySelectorAll("[data-difficulty]").forEach((button) => {
    button.addEventListener("click", () => {
        playMenuSound();

        const difficulty = button.dataset.difficulty;

        difficultyMessage.textContent =
            `${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} difficulty selected! ` +
            "The math game will be connected here next.";
    });
});

// =====================================
// Turn sound on or off
// =====================================

soundButton.addEventListener("click", async () => {
    soundEnabled = !soundEnabled;

    soundIcon.textContent = soundEnabled ? "🔊" : "🔇";

    const message = soundEnabled
        ? "Turn sound off"
        : "Turn sound on";

    soundButton.setAttribute(
        "aria-pressed",
        String(soundEnabled)
    );

    soundButton.setAttribute("aria-label", message);
    soundButton.setAttribute("title", message);

    // Play a short sound when sound is switched on.
    if (soundEnabled) {
        await playAdventureSound();
    }
});
