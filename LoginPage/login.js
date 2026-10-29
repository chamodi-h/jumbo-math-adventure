
import { auth } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("toggle-password");
const forgotPassword = document.getElementById("forgot-password");
const googleLogin = document.getElementById("google-login");
const loginButton = document.getElementById("login-button");
const statusMessage = document.getElementById("status-message");

function showMessage(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
}

// Show or hide the password
togglePassword.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";

    togglePassword.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
    );

    togglePassword.setAttribute(
        "title",
        isHidden ? "Hide password" : "Show password"
    );
});

// Email and password login
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    loginButton.disabled = true;
    loginButton.innerHTML = "<span>Logging in...</span>";
    showMessage("");

    try {
        await signInWithEmailAndPassword(auth, email, password);

        showMessage("Login successful! You're signed in.", "success");

        // Connect the successful login to the game home page later.
    } catch (error) {
        console.error("Login failed:", error.code);

        if (
            error.code === "auth/invalid-credential" ||
            error.code === "auth/wrong-password" ||
            error.code === "auth/user-not-found"
        ) {
            showMessage(
                "Incorrect email address or password.",
                "error"
            );
        } else if (error.code === "auth/invalid-email") {
            showMessage(
                "Please enter a valid email address.",
                "error"
            );
        } else if (error.code === "auth/too-many-requests") {
            showMessage(
                "Too many attempts. Please try again later.",
                "error"
            );
        } else {
            showMessage(
                "Login failed. Please try again.",
                "error"
            );
        }
    } finally {
        loginButton.disabled = false;
        loginButton.innerHTML =
            '<span>Login</span><span aria-hidden="true">→</span>';
    }
});

// Password reset
forgotPassword.addEventListener("click", async () => {
    const email = emailInput.value.trim();

    if (!email) {
        showMessage("Enter your email address first.", "error");
        emailInput.focus();
        return;
    }

    try {
        await sendPasswordResetEmail(auth, email);

        showMessage(
            "If an account can be reset, Firebase will send the next steps to that email.",
            "success"
        );
    } catch (error) {
        console.error("Password reset failed:", error.code);

        showMessage(
            "Unable to send the reset email. Please try again.",
            "error"
        );
    }
});

// Google sign-in
googleLogin.addEventListener("click", async () => {
    const provider = new GoogleAuthProvider();

    try {
        await signInWithPopup(auth, provider);

        showMessage("Google sign-in successful!", "success");

        // Connect the successful login to the game home page later.
    } catch (error) {
        console.error("Google sign-in failed:", error.code);

        if (error.code === "auth/popup-closed-by-user") {
            showMessage("Google sign-in was cancelled.", "error");
        } else if (error.code === "auth/operation-not-allowed") {
            showMessage(
                "Google sign-in is not enabled in Firebase yet.",
                "error"
            );
        } else {
            showMessage(
                "Google sign-in failed. Please try again.",
                "error"
            );
        }
    }
});
