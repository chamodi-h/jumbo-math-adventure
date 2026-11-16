
import { auth } from "../firebase.js";

import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

//HTML elements

const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const togglePassword = document.getElementById("toggle-password");
const forgotPassword = document.getElementById("forgot-password");

const googleLogin = document.getElementById("google-login");
const loginButton = document.getElementById("login-button");

const statusMessage = document.getElementById("status-message");

//forgot password popup elements

const forgotPopup = document.getElementById("forgot-popup");
const closePopup = document.getElementById("close-popup");
const cancelPopup = document.getElementById("cancel-popup");

const forgotForm = document.getElementById("forgot-form");
const forgotEmail = document.getElementById("forgot-email");
const resetButton = document.getElementById("reset-button");

const forgotStatusMessage = document.getElementById("forgot-status-message");

//google authentication

const googleProvider = new GoogleAuthProvider();

googleProvider.addScope("email");
googleProvider.addScope("profile");

googleProvider.setCustomParameters({
    prompt: "select_account"
});

//status message

function showMessage(message, type = "") {

    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;

}

//forgot password status message

function showForgotMessage(message, type = "") {

    forgotStatusMessage.textContent = message;
    forgotStatusMessage.className = `forgot-status-message ${type}`;

}

//show /hide password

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

//email and pw login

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

        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        showMessage(
            "Login successful! Redirecting to your adventure...",
            "success"
        );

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

//forgot password popup

forgotPassword.addEventListener("click", () => {

    const email = emailInput.value.trim();

    forgotPopup.classList.add("active");
    forgotPopup.setAttribute("aria-hidden", "false");

    forgotEmail.value = email;

    showForgotMessage("");

    forgotEmail.focus();

});

//close forgot password popup

function closeForgotPopup() {

    forgotPopup.classList.remove("active");
    forgotPopup.setAttribute("aria-hidden", "true");

    forgotForm.reset();

    showForgotMessage("");

    forgotPassword.focus();

}

closePopup.addEventListener("click", closeForgotPopup);

cancelPopup.addEventListener("click", closeForgotPopup);

//close popup when clicking outside

forgotPopup.addEventListener("click", (event) => {

    if (event.target === forgotPopup) {

        closeForgotPopup();

    }

});

//close popup using escape key

document.addEventListener("keydown", (event) => {

    if (
        event.key === "Escape" &&
        forgotPopup.classList.contains("active")
    ) {

        closeForgotPopup();

    }

});

//forgot password form submission

forgotForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = forgotEmail.value.trim();

    if (!email) {

        showForgotMessage(
            "Please enter your email address.",
            "error"
        );

        return;
    }

    resetButton.disabled = true;

    resetButton.textContent = "Sending...";

    showForgotMessage("");

    try {

        await sendPasswordResetEmail(auth, email);

        showForgotMessage(
            "If an account can be reset, Firebase will send the password reset instructions to that email.",
            "success"
        );

        forgotForm.reset();

    } catch (error) {

        console.error(
            "Password reset failed:",
            error.code
        );

        if (error.code === "auth/invalid-email") {

            showForgotMessage(
                "Please enter a valid email address.",
                "error"
            );

        } else if (error.code === "auth/too-many-requests") {

            showForgotMessage(
                "Too many attempts. Please try again later.",
                "error"
            );

        } else if (error.code === "auth/network-request-failed") {

            showForgotMessage(
                "Network error. Check your internet connection.",
                "error"
            );

        } else {

            showForgotMessage(
                "Unable to send the reset email. Please try again.",
                "error"
            );

        }

    } finally {

        resetButton.disabled = false;

        resetButton.textContent = "Send Reset Link";

    }

});

//google login

googleLogin.addEventListener("click", async () => {

    googleLogin.disabled = true;

    showMessage("");

    try {

        // Open Google account selection popup
        const result = await signInWithPopup(
            auth,
            googleProvider
        );

        const user = result.user;

        console.log("Google sign-in successful:", user.email);

        showMessage(
            "Google sign-in successful! Redirecting...",
            "success"
        );

        // Redirect to Home Page
        window.location.href = "../HomePage/home.html";

    } catch (error) {

        console.error(
            "Google sign-in failed:",
            error.code,
            error.message
        );

        if (error.code === "auth/popup-closed-by-user") {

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
            error.code === "auth/operation-not-allowed"
        ) {

            showMessage(
                "Google sign-in is not enabled in Firebase yet.",
                "error"
            );

        } else if (
            error.code === "auth/unauthorized-domain"
        ) {

            showMessage(
                "This website domain is not authorized in Firebase.",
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

    }

});
