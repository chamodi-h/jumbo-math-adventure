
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


/* HTML Elements */

const profilePicture = document.getElementById("profile-picture");
const editPictureButton = document.getElementById("edit-picture-button");
const profilePictureInput = document.getElementById("profile-picture-input");

const playerName = document.getElementById("player-name");
const historyBody = document.getElementById("history-body");
const profileMessage = document.getElementById("profile-message");

const backButton = document.getElementById("back-button");
const logoutButton = document.getElementById("logout-button");

const DEFAULT_PROFILE_IMAGE = "../assets/elephant-profile.png";

let currentUser = null;


/* Check Authentication */

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "../LoginPage/login.html";
        return;
    }

    currentUser = user;

    await loadPlayerProfile(user);
    await loadGameHistory(user);

});


/* Load Player Profile */

async function loadPlayerProfile(user) {

    try {

        const userReference = doc(db, "users", user.uid);
        const userSnapshot = await getDoc(userReference);

        let savedName = user.displayName;
        let savedPhoto = user.photoURL;

        if (userSnapshot.exists()) {

            const userData = userSnapshot.data();

            savedName =
                userData.displayName ||
                userData.name ||
                savedName;

            savedPhoto =
                userData.photoURL ||
                savedPhoto;

        }

        playerName.textContent =
            savedName ||
            user.email?.split("@")[0] ||
            "Player";

        profilePicture.src =
            savedPhoto ||
            DEFAULT_PROFILE_IMAGE;

        profilePicture.onerror = () => {
            profilePicture.src = DEFAULT_PROFILE_IMAGE;
        };

    } catch (error) {

        console.error("Profile loading error:", error);

        playerName.textContent =
            user.displayName ||
            user.email?.split("@")[0] ||
            "Player";

        profilePicture.src =
            user.photoURL ||
            DEFAULT_PROFILE_IMAGE;

    }

}


/* Open Image Picker */

editPictureButton.addEventListener("click", () => {
    profilePictureInput.click();
});


/* Change Profile Picture */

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
        showMessage("Image must be smaller than 5 MB.");
        profilePictureInput.value = "";
        return;
    }

    const previewURL = URL.createObjectURL(file);
    profilePicture.src = previewURL;

    showMessage("Uploading profile picture...");

    try {

        const imageReference = ref(
            storage,
            `profilePictures/${currentUser.uid}/profile-image`
        );

        await uploadBytes(imageReference, file);

        const downloadURL = await getDownloadURL(imageReference);

        await updateProfile(currentUser, {
            photoURL: downloadURL
        });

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

        console.error("Profile picture upload error:", error);

        profilePicture.src =
            currentUser.photoURL ||
            DEFAULT_PROFILE_IMAGE;

        showMessage("Unable to update picture. Please try again.");

    } finally {

        URL.revokeObjectURL(previewURL);
        profilePictureInput.value = "";

    }

});


/* Load Game History */

async function loadGameHistory(user) {

    historyBody.innerHTML = `
        <tr>
            <td colspan="3">Loading game history...</td>
        </tr>
    `;

    try {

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
                    <td colspan="3">No game history available yet.</td>
                </tr>
            `;

            return;
        }

        const historyRecords = [];

        historySnapshot.forEach((gameDocument) => {
            historyRecords.push(gameDocument.data());
        });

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

        console.error("Game history loading error:", error);

        historyBody.innerHTML = `
            <tr>
                <td colspan="3">Unable to load game history.</td>
            </tr>
        `;

    }

}


/* Convert Date to Timestamp */

function getDateValue(value) {

    if (!value) return 0;

    if (typeof value.toDate === "function") {
        return value.toDate().getTime();
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();

}


/* Format Date */

function formatDate(value) {

    if (!value) return "Date unavailable";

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


/* Display Messages */

function showMessage(message) {
    profileMessage.textContent = message;
}


/* BACK BUTTON - HOME PAGE */

backButton.addEventListener("click", () => {

    window.location.href = "../HomePage/home.html";

});


/* LOG OUT BUTTON - LOGIN PAGE */

logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";

    try {

        await signOut(auth);

        window.location.href = "../LoginPage/login.html";

    } catch (error) {

        console.error("Logout error:", error);

        showMessage("Unable to log out. Please try again.");

        logoutButton.disabled = false;
        logoutButton.textContent = "Log Out→";

    }

});
