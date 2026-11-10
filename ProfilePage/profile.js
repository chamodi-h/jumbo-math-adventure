
import { auth, db } from "../firebase.js";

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


// =====================================
// HTML ELEMENTS
// =====================================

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


// =====================================
// FIREBASE AUTHENTICATION
// =====================================

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "../LoginPage/login.html";
        return;
    }

    currentUser = user;

    await loadPlayerProfile(user);
    await loadGameHistory(user);

});


// =====================================
// LOAD PLAYER PROFILE
// =====================================

async function loadPlayerProfile(user) {

    try {

        const userReference = doc(db, "users", user.uid);
        const userSnapshot = await getDoc(userReference);

        let savedName =
            user.displayName ||
            user.email?.split("@")[0] ||
            "Player";

        let savedPhoto = user.photoURL || DEFAULT_PROFILE_IMAGE;

        if (userSnapshot.exists()) {

            const userData = userSnapshot.data();

            savedName =
                userData.displayName ||
                userData.name ||
                savedName;

            // Prefer the Firestore profile picture
            savedPhoto =
                userData.profilePicture ||
                userData.photoURL ||
                savedPhoto;

        }

        playerName.textContent = savedName;
        profilePicture.src = savedPhoto;

        profilePicture.onerror = () => {
            profilePicture.src = DEFAULT_PROFILE_IMAGE;
        };

        // Create the player document if it does not exist
        await setDoc(
            userReference,
            {
                displayName: savedName,
                email: user.email || "",
                updatedAt: new Date().toISOString()
            },
            { merge: true }
        );

    } catch (error) {

        console.error("Profile loading error:", error);

        playerName.textContent =
            user.displayName ||
            user.email?.split("@")[0] ||
            "Player";

        profilePicture.src =
            user.photoURL ||
            DEFAULT_PROFILE_IMAGE;

        showMessage("Unable to load some profile details.");

    }

}


// =====================================
// OPEN IMAGE FILE PICKER
// =====================================

editPictureButton.addEventListener("click", () => {

    profilePictureInput.click();

});


// =====================================
// COMPRESS PROFILE IMAGE
// =====================================

function compressImage(file) {

    return new Promise((resolve, reject) => {

        const image = new Image();
        const temporaryURL = URL.createObjectURL(file);

        image.onload = () => {

            const canvas = document.createElement("canvas");

            const maxDimension = 256;

            let width = image.width;
            let height = image.height;

            if (width > height && width > maxDimension) {

                height = Math.round(height * maxDimension / width);
                width = maxDimension;

            } else if (height > maxDimension) {

                width = Math.round(width * maxDimension / height);
                height = maxDimension;

            }

            canvas.width = width;
            canvas.height = height;

            const context = canvas.getContext("2d");

            context.drawImage(image, 0, 0, width, height);

            URL.revokeObjectURL(temporaryURL);

            // Convert to compressed JPEG
            resolve(canvas.toDataURL("image/jpeg", 0.65));

        };

        image.onerror = () => {

            URL.revokeObjectURL(temporaryURL);

            reject(new Error("Unable to process the selected image."));

        };

        image.src = temporaryURL;

    });

}


// =====================================
// CHANGE AND SAVE PROFILE PICTURE
// =====================================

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

        showMessage("Please select an image smaller than 5 MB.");

        profilePictureInput.value = "";

        return;

    }

    showMessage("Processing profile picture...");

    try {

        // Compress image before saving in Firestore
        const compressedImage = await compressImage(file);

        // Keep the encoded image comfortably below Firestore's limit
        const imageSize = Math.ceil(compressedImage.length * 3 / 4);

        if (imageSize > 400 * 1024) {

            showMessage("Image is too large after compression. Please choose another image.");

            return;

        }

        profilePicture.src = compressedImage;

        showMessage("Saving profile picture...");

        const userReference = doc(
            db,
            "users",
            currentUser.uid
        );

        // Save Base64 image in Firestore
        await setDoc(
            userReference,
            {
                profilePicture: compressedImage,
                updatedAt: new Date().toISOString()
            },
            { merge: true }
        );

        // Update Firebase Authentication photo URL is not needed
        // because the picture is stored directly in Firestore.

        showMessage("Profile picture updated successfully!");

    } catch (error) {

        console.error("Profile picture update error:", error);

        showMessage("Unable to save profile picture. Please try again.");

        await loadPlayerProfile(currentUser);

    } finally {

        profilePictureInput.value = "";

    }

});


// =====================================
// LOAD GAME HISTORY
// =====================================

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

        // Display newest games first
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


// =====================================
// CONVERT DATE TO TIMESTAMP
// =====================================

function getDateValue(value) {

    if (!value) return 0;

    if (typeof value.toDate === "function") {
        return value.toDate().getTime();
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();

}


// =====================================
// FORMAT DATE
// =====================================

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


// =====================================
// DISPLAY STATUS MESSAGE
// =====================================

function showMessage(message) {

    profileMessage.textContent = message;

}


// =====================================
// BACK BUTTON - HOME PAGE
// =====================================

backButton.addEventListener("click", () => {

    window.location.href = "../HomePage/home.html";

});


// =====================================
// LOG OUT BUTTON - LOGIN PAGE
// =====================================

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
