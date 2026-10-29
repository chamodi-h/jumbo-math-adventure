
import { auth } from "../firebase.js";

import {
    createUserWithEmailAndPassword,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

// Get the registration form elements
const registerForm = document.getElementById("register-form");
const fullNameInput = document.getElementById("full-name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput =
    document.getElementById("confirm-password");

const registerButton =
    document.getElementById("register-button");

const statusMessage =
    document.getElementById("status-message");

// Display messages to the user
function showMessage(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
}

// Show or hide either password field
document.querySelectorAll(".password-toggle").forEach((button) => {
    button.addEventListener("click", () => {
        const inputId = button.dataset.toggle;
        const passwordInput = document.getElementById(inputId);

        const isHidden = passwordInput.type === "password";

        passwordInput.type = isHidden ? "text" : "password";

        button.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );
    });
});

// Register a new user
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    // Validate the full name
    if (!fullName) {
        showMessage("Please enter your full name.", "error");
        fullNameInput.focus();
        return;
    }

    // Validate password length
    if (password.length < 8) {
        showMessage(
            "Your password must contain at least 8 characters.",
            "error"
        );
        passwordInput.focus();
        return;
    }

    // Check whether passwords match
    if (password !== confirmPassword) {
        showMessage("Passwords do not match.", "error");
        confirmPasswordInput.focus();
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = "Creating account...";
    showMessage("");

    try {
        // Create the account using Firebase Authentication
        const userCredential =
            await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

        // Save the user's full name to their Firebase profile
        await updateProfile(userCredential.user, {
            displayName: fullName
        });

        showMessage(
            "Account created successfully! You can now log in.",
            "success"
        );

        registerForm.reset();

        // Redirect to the login page after successful registration
        window.location.href = "../LoginPage/login.html";

    } catch (error) {
        console.error("Registration failed:", error.code);

        switch (error.code) {
            case "auth/email-already-in-use":
                showMessage(
                    "This email address is already registered.",
                    "error"
                );
                break;

            case "auth/invalid-email":
                showMessage(
                    "Please enter a valid email address.",
                    "error"
                );
                break;

            case "auth/weak-password":
                showMessage(
                    "Please choose a stronger password.",
                    "error"
                );
                break;

            case "auth/operation-not-allowed":
                showMessage(
                    "Email and password registration is not enabled in Firebase.",
                    "error"
                );
                break;

            case "auth/network-request-failed":
                showMessage(
                    "Network error. Please check your connection.",
                    "error"
                );
                break;

            default:
                showMessage(
                    "Registration failed. Please try again.",
                    "error"
                );
        }
    } finally {
        registerButton.disabled = false;
        registerButton.innerHTML =
            'Create Account <span aria-hidden="true">→</span>';
    }
});
