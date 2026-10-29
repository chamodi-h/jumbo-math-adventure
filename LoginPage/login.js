
import { auth } from "../firebase.js";

import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

// =====================================
// Get HTML elements
// =====================================

const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("toggle-password");
const forgotPassword = document.getElementById("forgot-password");
const googleLogin = document.getElementById("google-login");
const loginButton = document.getElementById("login-button");
const statusMessage = document.getElementById("status-message");

// =====================================
// Display status messages
// =====================================

function showMessage(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
}

// =====================================
// Show or hide password
// =====================================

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

// =====================================
// Email and password login
// =====================================

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
        showMessage(
            "Please enter your email address and password.",
            "error"
        );
        return;
    }

    loginButton.disabled = true;
    loginButton.innerHTML = "<span>Logging in...</span>";
    showMessage("");

    try {
        // Authenticate with Firebase
        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        showMessage(
            "Login successful! Redirecting to your adventure...",
            "success"
        );

        // Redirect to Home page after successful login
        window.location.href = "../HomePage/home.html";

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
        } else if (error.code === "auth/network-request-failed") {
            showMessage(
                "Network error. Check your internet connection.",
                "error"
            );
        } else {
            showMessage(
                "Login failed. Please try again.",
                "error"
            );
        }

        loginButton.disabled = false;
        loginButton.innerHTML =
            '<span>Login</span><span aria-hidden="true">→</span>';
    }
});

// =====================================
// Forgot password
// =====================================

forgotPassword.addEventListener("click", async () => {
    const email = emailInput.value.trim();

    if (!email) {
        showMessage(
            "Enter your email address first.",
            "error"
        );
        emailInput.focus();
        return;
    }

    forgotPassword.disabled = true;

    try {
        await sendPasswordResetEmail(auth, email);

        showMessage(
            "If an account can be reset, Firebase will send the next steps to that email.",
            "success"
        );

    } catch (error) {
        console.error(
            "Password reset failed:",
            error.code
        );

        showMessage(
            "Unable to send the reset email. Please try again.",
            "error"
        );

    } finally {
        forgotPassword.disabled = false;
    }
});

// =====================================
// Google sign-in
// =====================================

googleLogin.addEventListener("click", async () => {
    const provider = new GoogleAuthProvider();

    googleLogin.disabled = true;
    showMessage("");

    try {
        await signInWithPopup(auth, provider);

        showMessage(
            "Google sign-in successful! Redirecting...",
            "success"
        );

        // Redirect to Home page after successful Google sign-in
        window.location.href = "../HomePage/home.html";

    } catch (error) {
        console.error(
            "Google sign-in failed:",
            error.code
        );

        if (error.code === "auth/popup-closed-by-user") {
            showMessage(
                "Google sign-in was cancelled.",
                "error"
            );
        } else if (
            error.code === "auth/operation-not-allowed"
        ) {
            showMessage(
                "Google sign-in is not enabled in Firebase yet.",
                "error"
            );
        } else if (
            error.code === "auth/account-exists-with-different-credential"
        ) {
            showMessage(
                "An account already exists with a different sign-in method.",
                "error"
            );
        } else {
            showMessage(
                "Google sign-in failed. Please try again.",
                "error"
            );
        }

    } finally {
        googleLogin.disabled = false;
    }
});
