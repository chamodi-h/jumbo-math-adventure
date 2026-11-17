
import { auth, db } from "../firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

import {
    collectionGroup,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";



const leaderboardBody =
    document.getElementById("leaderboard-body");

const leaderboardMessage =
    document.getElementById("leaderboard-message");

const difficultyButtons =
    document.querySelectorAll(".difficulty-button");

const backButton =
    document.getElementById("back-button");

//settings

const TOP_PLAYERS_LIMIT = 6;

let selectedLevel = "Easy";

let allGameRecords = [];

let unsubscribeLeaderboard = null;

//check player authentication and load leaderboard

onAuthStateChanged(auth, (user) => {

    if (!user) {

        if (unsubscribeLeaderboard) {
            unsubscribeLeaderboard();
            unsubscribeLeaderboard = null;
        }

        window.location.href = "../LoginPage/login.html";

        return;
    }

    loadLeaderboard();
});

//load leaderboard using real-time firebase updates

function loadLeaderboard() {

    
    if (unsubscribeLeaderboard) {
        unsubscribeLeaderboard();
        unsubscribeLeaderboard = null;
    }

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

        
        unsubscribeLeaderboard = onSnapshot(
            historyReference,

            (historySnapshot) => {

                allGameRecords = [];

                historySnapshot.forEach((gameDocument) => {

                    const gameData = gameDocument.data();

                    const parentUserDocument =
                        gameDocument.ref.parent.parent;

                    
                    const userId = parentUserDocument
                        ? parentUserDocument.id
                        : null;

                    if (!userId) {
                        return;
                    }

                    const level = String(gameData.level || "").trim();

                    const score = Number(gameData.score);

                    const username = String(
                        gameData.username || ""
                    ).trim();

                    
                    
                    if (
                        !username ||
                        username.toLowerCase() === "player"
                    ) {
                        return;
                    }

                    if (
                        !["Easy", "Medium", "Hard"].includes(level) ||
                        !Number.isFinite(score)
                    ) {
                        return;
                    }

                    allGameRecords.push({

                        userId: userId,

                        username: username,

                        level: level,

                        score: score

                    });

                });

                
                displayLeaderboard(selectedLevel);

            },

            (error) => {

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
        );

    } catch (error) {

        console.error(
            "Leaderboard setup error:",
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

//get player's scores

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

//display leaderbord

function displayLeaderboard(level) {

    selectedLevel = level;

    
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

        
        usernameCell.textContent = player.username;

        usernameCell.classList.add("username-cell");

        
        scoreCell.textContent = player.score;

        row.appendChild(rankCell);
        row.appendChild(usernameCell);
        row.appendChild(scoreCell);

        leaderboardBody.appendChild(row);

    });

}

//different button

difficultyButtons.forEach((button) => {

    button.addEventListener("click", () => {

        const selectedDifficulty =
            button.dataset.level;

        displayLeaderboard(selectedDifficulty);

    });

});

//back button

backButton.addEventListener("click", () => {

    
    if (unsubscribeLeaderboard) {
        unsubscribeLeaderboard();
        unsubscribeLeaderboard = null;
    }

    window.location.href = "../HomePage/home.html";

});


window.addEventListener("pagehide", () => {

    if (unsubscribeLeaderboard) {
        unsubscribeLeaderboard();
        unsubscribeLeaderboard = null;
    }

});
