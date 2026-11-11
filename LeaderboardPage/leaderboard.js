
import { auth, db } from "../firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

import {
    collectionGroup,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

// =====================================
// HTML ELEMENTS
// =====================================

const leaderboardBody =
    document.getElementById("leaderboard-body");

const leaderboardMessage =
    document.getElementById("leaderboard-message");

const difficultyButtons =
    document.querySelectorAll(".difficulty-button");

const backButton =
    document.getElementById("back-button");

// =====================================
// LEADERBOARD SETTINGS
// =====================================

const TOP_PLAYERS_LIMIT = 6;

let selectedLevel = "Easy";

let allGameRecords = [];

// =====================================
// CHECK PLAYER AUTHENTICATION
// =====================================

onAuthStateChanged(auth, async (user) => {

    if (!user) {

        window.location.href = "../LoginPage/login.html";

        return;
    }

    await loadLeaderboard();
});

// =====================================
// LOAD ALL PLAYERS' GAME HISTORY
// =====================================

async function loadLeaderboard() {

    leaderboardBody.innerHTML = `
        <tr>
            <td colspan="3" class="loading-message">
                Loading leaderboard...
            </td>
        </tr>
    `;

    leaderboardMessage.textContent = "";

    try {

        const historyReference =
            collectionGroup(db, "gameHistory");

        const historySnapshot =
            await getDocs(historyReference);

        allGameRecords = [];

        historySnapshot.forEach((gameDocument) => {

            const gameData = gameDocument.data();

            const parentUserDocument =
                gameDocument.ref.parent.parent;

            // Each gameHistory collection belongs to a user.
            const userId = parentUserDocument
                ? parentUserDocument.id
                : null;

            if (!userId) {
                return;
            }

            const level = String(gameData.level || "").trim();

            const score = Number(gameData.score);

            if (
                !["Easy", "Medium", "Hard"].includes(level) ||
                !Number.isFinite(score)
            ) {
                return;
            }

            allGameRecords.push({

                userId: userId,

                username:
                    gameData.username ||
                    "Player",

                level: level,

                score: score

            });

        });

        displayLeaderboard(selectedLevel);

    } catch (error) {

        console.error(
            "Leaderboard loading error:",
            error
        );

        leaderboardBody.innerHTML = `
            <tr>
                <td colspan="3" class="error-message">
                    Unable to load leaderboard.
                </td>
            </tr>
        `;

        leaderboardMessage.textContent =
            "Please check your connection and Firestore permissions.";

    }
}

// =====================================
// GET EACH PLAYER'S HIGHEST SCORE
// =====================================

function getHighestScores(level) {

    const playerScores = new Map();

    const filteredRecords = allGameRecords.filter(
        record => record.level === level
    );

    filteredRecords.forEach((record) => {

        const existingRecord =
            playerScores.get(record.userId);

        if (
            !existingRecord ||
            record.score > existingRecord.score
        ) {

            playerScores.set(record.userId, {

                userId: record.userId,

                username: record.username,

                score: record.score

            });

        } else if (
            existingRecord.username === "Player" &&
            record.username !== "Player"
        ) {

            // Use a known username if an older record
            // did not contain one.
            existingRecord.username = record.username;

        }

    });

    return Array.from(playerScores.values())
        .sort((a, b) => {

            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return a.username.localeCompare(b.username);

        })
        .slice(0, TOP_PLAYERS_LIMIT);
}

// =====================================
// DISPLAY LEADERBOARD
// =====================================

function displayLeaderboard(level) {

    selectedLevel = level;

    // Highlight the selected difficulty button.
    difficultyButtons.forEach((button) => {

        button.classList.toggle(
            "active",
            button.dataset.level === level
        );

    });

    const topPlayers = getHighestScores(level);

    leaderboardBody.innerHTML = "";

    if (topPlayers.length === 0) {

        leaderboardBody.innerHTML = `
            <tr>
                <td colspan="3" class="empty-message">
                    No ${level} Level scores available yet.
                </td>
            </tr>
        `;

        leaderboardMessage.textContent =
            "Complete a game to appear on the leaderboard.";

        return;
    }

    leaderboardMessage.textContent =
        `Showing the top ${topPlayers.length} ${level} Level players.`;

    topPlayers.forEach((player, index) => {

        const row = document.createElement("tr");

        const rankCell = document.createElement("td");
        const usernameCell = document.createElement("td");
        const scoreCell = document.createElement("td");

        // Rank
        const rank = index + 1;

        if (rank === 1) {

            rankCell.textContent = "🥇";

        } else if (rank === 2) {

            rankCell.textContent = "🥈";

        } else if (rank === 3) {

            rankCell.textContent = "🥉";

        } else {

            rankCell.textContent = rank;

        }

        if (rank <= 3) {
            rankCell.classList.add("top-rank");
        }

        // Username
        usernameCell.textContent = player.username;

        usernameCell.classList.add("username-cell");

        // Highest score
        scoreCell.textContent = player.score;

        row.appendChild(rankCell);
        row.appendChild(usernameCell);
        row.appendChild(scoreCell);

        leaderboardBody.appendChild(row);

    });

}

// =====================================
// DIFFICULTY BUTTON EVENTS
// =====================================

difficultyButtons.forEach((button) => {

    button.addEventListener("click", () => {

        const selectedDifficulty =
            button.dataset.level;

        displayLeaderboard(selectedDifficulty);

    });

});

// =====================================
// BACK TO HOME PAGE
// =====================================

backButton.addEventListener("click", () => {

    window.location.href = "../HomePage/home.html";

});
