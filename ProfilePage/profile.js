import { auth, db, storage } from "../firebase.js";

import {
    onAuthStateChanged,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc,
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

import {
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-storage.js";

const profilePicture = document.getElementById("profile-picture");
const profilePictureButton = document.getElementById("edit-picture-button");
const profilePictureInput = document.getElementById("profile-picture-input");

const playerName = document.getElementById("player-name");
const historyBody = document.getElementById("history-body");
const profileMessage = document.getElementById("profile-message");

const backButton = document.getElementById("back-button");
const logoutButton = document.getElementById("logout-button");

const DEFAULT_PROFILE_IMAGE = "../assets/elephant-profile.png";

let currentUser = null;

/* ----------------------------------
   Firebase authentication
---------------------------------- */

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "../LoginPage/login.html";
        return;
    }

    currentUser = user;

    await loadPlayerProfile(user);
    await loadGameHistory(user);
});

/* ----------------------------------
   Load player profile
---------------------------------- */

async function loadPlayerProfile(user) {
    try {
        const userReference = doc(db, "users", user.uid);
        const userSnapshot = await getDoc(userReference);

        let savedName = user.displayName;

        if (userSnapshot.exists()) {
            const userData = userSnapshot.data();

            savedName =
                userData.displayName ||
                userData.name ||
                savedName;
        }

        playerName.textContent =
            savedName ||
            user.email?.split("@")[0] ||
            "Player";

        profilePicture.src = user.photoURL || DEFAULT_PROFILE_IMAGE;

        profilePicture.onerror = () => {
            profilePicture.src = DEFAULT_PROFILE_IMAGE;
        };

    } catch (error) {
        console.error("Error loading player profile:", error);

        playerName.textContent =
            user.displayName ||
            user.email?.split("@")[0] ||
            "Player";

        profilePicture.src = user.photoURL || DEFAULT_PROFILE_IMAGE;
    }
}

/* ----------------------------------
   Open image selection
---------------------------------- */

profilePictureButton.addEventListener("click", () => {
    profilePictureInput.click();
});

/* ----------------------------------
   Change and save profile picture
---------------------------------- */

profilePictureInput.addEventListener("change", async (event) => {
    const file = event.target.files[0];

    if (!file || !currentUser) {
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        showMessage("Please select a JPG, PNG or WEBP image.");
        profilePictureInput.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showMessage("Image size must be less than 5 MB.");
        profilePictureInput.value = "";
        return;
    }

    // Display a temporary preview
    const previewURL = URL.createObjectURL(file);
    profilePicture.src = previewURL;

    showMessage("Uploading profile picture...");

    try {
        const imageReference = ref(
            storage,
            `profilePictures/${currentUser.uid}/profile-image`
        );

        // Upload image to Firebase Storage
        await uploadBytes(imageReference, file);

        // Get the permanent download URL
        const downloadURL = await getDownloadURL(imageReference);

        // Save picture URL to Firebase Authentication
        await updateProfile(currentUser, {
            photoURL: downloadURL
        });

        // Save picture URL to Firestore
        await setDoc(
            doc(db, "users", currentUser.uid),
            {
                photoURL: downloadURL
            },
            { merge: true }
        );

        profilePicture.src = downloadURL;

        showMessage("Profile picture updated successfully!");

    } catch (error) {
        console.error("Profile picture upload failed:", error);

        profilePicture.src =
            currentUser.photoURL || DEFAULT_PROFILE_IMAGE;

        showMessage("Unable to update picture. Please try again.");

    } finally {
        URL.revokeObjectURL(previewURL);
        profilePictureInput.value = "";
    }
});

/* ----------------------------------
   Load game history
---------------------------------- */

async function loadGameHistory(user) {
    historyBody.innerHTML = `
        <tr>
            <td colspan="3" class="loading-message">
                Loading game history...
            </td>
        </tr>
    `;

    try {
        // Expected collection:
        // users/{userId}/gameHistory/{gameRecordId}

        const historyReference = collection(
            db,
            "users",
            user.uid,
            "gameHistory"
        );

        const historySnapshot = await getDocs(historyReference);

        if (historySnapshot.empty) {
            historyBody.innerHTML = `
                <tr>
                    <td colspan="3" class="empty-message">
                        No game history available yet.
                    </td>
                </tr>
            `;
            return;
        }

        const historyRecords = [];

        historySnapshot.forEach((historyDocument) => {
            historyRecords.push(historyDocument.data());
        });

        // Sort newest records first
        historyRecords.sort((a, b) => {
            return getDateValue(b.date) - getDateValue(a.date);
        });

        historyBody.innerHTML = "";

        historyRecords.forEach((record) => {
            const row = document.createElement("tr");

            const levelCell = document.createElement("td");
            const scoreCell = document.createElement("td");
            const dateCell = document.createElement("td");

            levelCell.textContent = record.level || "Unknown";
            scoreCell.textContent = record.score ?? 0;
            dateCell.textContent = formatDate(record.date);

            row.appendChild(levelCell);
            row.appendChild(scoreCell);
            row.appendChild(dateCell);

            historyBody.appendChild(row);
        });

    } catch (error) {
        console.error("Error loading game history:", error);

        historyBody.innerHTML = `
            <tr>
                <td colspan="3" class="error-message">
                    Unable to load game history.
                </td>
            </tr>
        `;
    }
}

/* ----------------------------------
   Date formatting
---------------------------------- */

function getDateValue(value) {
    if (!value) {
        return 0;
    }

    if (typeof value.toDate === "function") {
        return value.toDate().getTime();
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? 0
        : date.getTime();
}

function formatDate(value) {
    if (!value) {
        return "Date unavailable";
    }

    let date;

    if (typeof value.toDate === "function") {
        date = value.toDate();
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    });
}

/* ----------------------------------
   Display messages
---------------------------------- */

function showMessage(message) {
    profileMessage.textContent = message;
}

/* ----------------------------------
   Back to home page
---------------------------------- */

backButton.addEventListener("click", () => {
    window.location.href = "../HomePage/home.html";
});

/* ----------------------------------
   Log out
---------------------------------- */

logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);

        window.location.href = "../LoginPage/login.html";

    } catch (error) {
        console.error("Logout failed:", error);
        showMessage("Unable to log out. Please try again.");
    }
});