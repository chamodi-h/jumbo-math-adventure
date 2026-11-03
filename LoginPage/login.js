
import { auth } from "../firebase.js";

import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

// =====================================
// GET HTML ELEMENTS
// =====================================

const loginForm = document.getElementById("login-form");

const emailInput = document.getElementById("email");

const passwordInput = document.getElementById("password");

const togglePassword =
    document.getElementById("toggle-password");

const forgotPassword =
    document.getElementById("forgot-password");

const googleLogin =
    document.getElementById("google-login");

const loginButton =
    document.getElementById("login-button");

const statusMessage =
    document.getElementById("status-message");

// =====================================
// GOOGLE AUTHENTICATION PROVIDER
// =====================================

const googleProvider = new GoogleAuthProvider();

// Ask the user to select a Google account.
googleProvider.setCustomParameters({
    prompt: "select_account"
});

// =====================================
// DISPLAY STATUS MESSAGES
// =====================================

function showMessage(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
}

// =====================================
// SHOW OR HIDE PASSWORD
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
// EMAIL AND PASSWORD LOGIN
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
    googleLogin.disabled = true;

    loginButton.innerHTML = "<span>Logging in...</span>";

    showMessage("");

    try {

        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        showMessage(
            "Login successful! Redirecting to your adventure...",
            "success"
        );

        window.location.href =
            "../HomePage/home.html";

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
        googleLogin.disabled = false;

        loginButton.innerHTML =
            '<span>Login</span><span aria-hidden="true">→</span>';

    }

});

// =====================================
// FORGOT PASSWORD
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
// GOOGLE SIGN-IN
// =====================================

googleLogin.addEventListener("click", async () => {

    googleLogin.disabled = true;
    loginButton.disabled = true;

    googleLogin.querySelector("span").textContent =
        "Connecting to Google...";

    showMessage("");

    try {

        // Open Google account selection popup.
        const result = await signInWithPopup(
            auth,
            googleProvider
        );

        // Get authenticated user information.
        const user = result.user;

        console.log("Google sign-in successful:", {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName
        });

        showMessage(
            "Google sign-in successful! Redirecting...",
            "success"
        );

        // Redirect to Home Page.
        window.location.href =
            "../HomePage/home.html";

    } catch (error) {

        console.error(
            "Google sign-in failed:",
            error.code,
            error.message
        );

        if (
            error.code === "auth/popup-closed-by-user"
        ) {

            showMessage(
                "Google sign-in was cancelled.",
                "error"
            );

        } else if (
            error.code === "auth/popup-blocked"
        ) {

            showMessage(
                "Your browser blocked the Google sign-in popup. Please allow popups and try again.",
                "error"
            );

        } else if (
            error.code === "auth/unauthorized-domain"
        ) {

            showMessage(
                "This website domain is not authorized in Firebase Authentication.",
                "error"
            );

        } else if (
            error.code === "auth/operation-not-allowed"
        ) {

            showMessage(
                "Google sign-in is not enabled in Firebase.",
                "error"
            );

        } else if (
            error.code === "auth/account-exists-with-different-credential"
        ) {

            showMessage(
                "An account already exists with a different sign-in method.",
                "error"
            );

        } else if (
            error.code === "auth/network-request-failed"
        ) {

            showMessage(
                "Network error. Check your internet connection.",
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
        loginButton.disabled = false;

        googleLogin.querySelector("span").textContent =
            "Continue with Google";

    }

});
