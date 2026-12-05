/* =========================================
   FICTIONAL ARCHIVE
   ACCOUNT AUTHENTICATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const registerForm = document.getElementById("registerForm");
    const loginForm = document.getElementById("loginForm");

    const message = document.getElementById("accountMessage");

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "account-message " + type;
    }

    function getClient() {
        if (!window.supabaseClient) {
            showMessage("Authentication service unavailable.", "error");
            return null;
        }

        return window.supabaseClient;
    }

    // =====================================
    // REGISTRATION
    // =====================================

    if (registerForm) {

        registerForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            const client = getClient();
            if (!client) return;

            const username = document.getElementById("username").value.trim();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const confirmPassword = document.getElementById("confirmPassword").value;

            const button = registerForm.querySelector("button");

            if (password !== confirmPassword) {
                showMessage("Passwords do not match.", "error");
                return;
            }

            button.disabled = true;
            button.textContent = "CREATING ACCOUNT...";

            try {

                const { data, error } = await client.auth.signUp({

                    email,
                    password,

                    options: {
                        data: {
                            username: username,
                            display_name: username
                        }
                    }

                });

                if (error) throw error;

                if (data.session) {
                    showMessage(
                        "Account created successfully. Redirecting...",
                        "success"
                    );

                    setTimeout(() => {
                        window.location.href = "/fictional-archive/account/dashboard/";
                    }, 1500);

                } else {

                    showMessage(
                        "Account created! Check your email to confirm your registration before signing in.",
                        "success"
                    );

                    button.disabled = false;
                    button.textContent = "CREATE ACCOUNT";
                }

            } catch (error) {

                showMessage(error.message, "error");

                button.disabled = false;
                button.textContent = "CREATE ACCOUNT";

            }

        });

    }


    // =====================================
    // LOGIN
    // =====================================

    if (loginForm) {

        loginForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            const client = getClient();
            if (!client) return;

            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            const button = loginForm.querySelector("button");

            button.disabled = true;
            button.textContent = "SIGNING IN...";

            try {

                const { error } = await client.auth.signInWithPassword({
                    email,
                    password
                });

                if (error) throw error;

                showMessage(
                    "Login successful. Redirecting...",
                    "success"
                );

                setTimeout(() => {
                    window.location.href = "/fictional-archive/account/dashboard/";
                }, 1000);

            } catch (error) {

                showMessage(error.message, "error");

                button.disabled = false;
                button.textContent = "SIGN IN";

            }

        });

    }

});
