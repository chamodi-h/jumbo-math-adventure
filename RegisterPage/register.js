
import { auth } from "../firebase.js";

import {
    createUserWithEmailAndPassword,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";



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



//password
const passwordRequirements =
    document.getElementById("password-requirements");

const closeRequirements =
    document.getElementById("close-requirements");

const confirmMessage =
    document.getElementById("confirm-message");

const requirementElements = {
    length: document.getElementById("require-length"),
    lowercase: document.getElementById("require-lowercase"),
    uppercase: document.getElementById("require-uppercase"),
    number: document.getElementById("require-number"),
    special: document.getElementById("require-special")
};



function showMessage(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
}



// Check password requirements
function checkPasswordStrength(password) {

    return {
        length: password.length >= 8,
        lowercase: /[a-z]/.test(password),
        uppercase: /[A-Z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password)
    };

}

// Update password requirement indicators
function updatePasswordRequirements() {

    const password = passwordInput.value;

    const requirements = checkPasswordStrength(password);

    Object.keys(requirements).forEach((requirement) => {

        const element = requirementElements[requirement];

        const icon = element.querySelector(".require-icon");

        if (requirements[requirement]) {

            element.classList.add("valid");
            icon.textContent = "✓";

        } else {

            element.classList.remove("valid");
            icon.textContent = "○";

        }

    });

    return Object.values(requirements).every(Boolean);

}



passwordInput.addEventListener("click", () => {

    passwordRequirements.hidden = false;

    updatePasswordRequirements();

});

// Close password requirements popup
closeRequirements.addEventListener("click", () => {

    passwordRequirements.hidden = true;

});



// Update password requirements while typing
passwordInput.addEventListener("input", () => {

    updatePasswordRequirements();

    checkConfirmPassword();

});



function checkConfirmPassword() {

    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (!confirmPassword) {

        confirmMessage.textContent = "";
        confirmMessage.className = "confirm-message";

        return false;

    }

    if (password !== confirmPassword) {

        confirmMessage.textContent = "Passwords do not match.";
        confirmMessage.className = "confirm-message error";

        return false;

    }

    confirmMessage.textContent = "Passwords match.";
    confirmMessage.className = "confirm-message success";

    return true;

}

confirmPasswordInput.addEventListener("input", checkConfirmPassword);



// Show or hide password fields
document.querySelectorAll(".password-toggle").forEach((button) => {
    button.addEventListener("click", () => {
        const inputId = button.dataset.toggle;
        const input = document.getElementById(inputId);

        if (!input) return;

        const isHidden = input.type === "password";

        input.type = isHidden ? "text" : "password";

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

    
    
    if (!fullName) {
        showMessage("Please enter your full name.", "error");
        fullNameInput.focus();
        return;
    }

    
    
    if (!updatePasswordRequirements()) {
        showMessage(
            "Please meet all password requirements before creating your account.",
            "error"
        );

        passwordRequirements.hidden = false;
        passwordInput.focus();
        return;
    }

    
    
    if (password !== confirmPassword) {
        showMessage("Passwords do not match.", "error");
        confirmPasswordInput.focus();
        checkConfirmPassword();
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = "Creating account...";
    showMessage("");

    try {
        // Create Firebase Authentication account
        const userCredential =
            await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

        // Save the full name in the Firebase user profile
        await updateProfile(userCredential.user, {
            displayName: fullName
        });

        showMessage(
            "Account created successfully! Redirecting to login...",
            "success"
        );

        registerForm.reset();

        updatePasswordRequirements();

        passwordRequirements.hidden = true;

        confirmMessage.textContent = "";
        confirmMessage.className = "confirm-message";

        
        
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
