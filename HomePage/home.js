
const startGameButton = document.getElementById("start-game-button");
const aboutButton = document.getElementById("about-button");
const leaderboardButton = document.getElementById("leaderboard-button");

const soundButton = document.getElementById("sound-button");
const soundIcon = document.getElementById("sound-icon");

const difficultyDialog = document.getElementById("difficulty-dialog");
const aboutDialog = document.getElementById("about-dialog");
const leaderboardDialog = document.getElementById("leaderboard-dialog");

const difficultyMessage = document.getElementById("difficulty-message");

// Open the Start Game dialog
startGameButton.addEventListener("click", () => {
    difficultyMessage.textContent = "";
    difficultyDialog.showModal();
});

// Open the About dialog
aboutButton.addEventListener("click", () => {
    aboutDialog.showModal();
});

// Open the Leaderboard dialog
leaderboardButton.addEventListener("click", () => {
    leaderboardDialog.showModal();
});

// Close dialogs using their close buttons
document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => {
        const dialogId = button.dataset.close;
        const dialog = document.getElementById(dialogId);

        if (dialog) {
            dialog.close();
        }
    });
});

// Close a dialog if the user clicks outside its content
document.querySelectorAll(".game-dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
});

// Select a difficulty level
document.querySelectorAll("[data-difficulty]").forEach((button) => {
    button.addEventListener("click", () => {
        const difficulty = button.dataset.difficulty;

        difficultyMessage.textContent =
            `${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} difficulty selected! ` +
            "The math game will be connected here next.";
    });
});

// Toggle the sound control's visual state
// Actual game audio will be connected when sound effects are implemented.
let soundEnabled = false;

soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundIcon.textContent = soundEnabled ? "🔊" : "🔇";

    soundButton.setAttribute(
        "aria-pressed",
        String(soundEnabled)
    );

    const message = soundEnabled ? "Turn sound off" : "Turn sound on";

    soundButton.setAttribute("aria-label", message);
    soundButton.setAttribute("title", message);
});
