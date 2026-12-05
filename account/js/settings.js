
/* =========================================
   FICTIONAL ARCHIVE
   ACCOUNT SETTINGS
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    const client = window.supabaseClient;

    const form = document.getElementById("settingsForm");
    const message = document.getElementById("settingsMessage");

    const usernameInput = document.getElementById("username");
    const displayNameInput = document.getElementById("displayName");
    const emailInput = document.getElementById("email");

    const avatarInput = document.getElementById("avatarInput");
    const avatarPreview = document.getElementById("avatarPreview");
    const avatarInitial = document.getElementById("avatarInitial");

    const saveButton = document.getElementById("saveSettings");

    let currentUser = null;
    let currentProfile = null;
    let selectedAvatar = null;


    // =====================================
    // MESSAGES
    // =====================================

    function showMessage(text, type) {

        message.textContent = text;
        message.className = "account-message " + type;

    }


    // =====================================
    // AVATAR PREVIEW
    // =====================================

    function showAvatar(url) {

        avatarPreview.innerHTML = "";

        if (url) {

            const image = document.createElement("img");

            image.src = url;
            image.alt = "Profile picture";

            avatarPreview.appendChild(image);

        } else {

            const initial = document.createElement("span");

            initial.textContent =
                (displayNameInput.value || usernameInput.value || "U")
                .charAt(0)
                .toUpperCase();

            avatarPreview.appendChild(initial);

        }

    }


    // =====================================
    // CHECK AUTHENTICATION
    // =====================================

    if (!client) {

        showMessage(
            "Authentication service unavailable.",
            "error"
        );

        return;

    }

    const { data: { user }, error: authError } =
        await client.auth.getUser();

    if (authError || !user) {

        window.location.href = "../login/";
        return;

    }

    currentUser = user;

    emailInput.value = user.email || "";


    // =====================================
    // LOAD PROFILE
    // =====================================

    async function loadProfile() {

        const { data, error } = await client
            .from("profiles")
            .select("*")
            .eq("id", currentUser.id)
            .maybeSingle();

        if (error) {

            console.error(error);

            showMessage(
                "Unable to load your profile.",
                "error"
            );

            return false;

        }

        if (!data) {

            showMessage(
                "Your profile could not be found.",
                "error"
            );

            return false;

        }

        currentProfile = data;

        usernameInput.value = data.username || "";

        displayNameInput.value =
            data.display_name || data.username || "";

        showAvatar(data.avatar_url);

        return true;

    }


    const profileLoaded = await loadProfile();

    if (!profileLoaded) return;


    // =====================================
    // AVATAR FILE SELECTION
    // =====================================

    avatarInput.addEventListener("change", () => {

        const file = avatarInput.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            showMessage(
                "Please select a JPG, PNG or WebP image.",
                "error"
            );

            avatarInput.value = "";
            selectedAvatar = null;

            return;

        }

        if (file.size > 5 * 1024 * 1024) {

            showMessage(
                "Your image must be smaller than 5 MB.",
                "error"
            );

            avatarInput.value = "";
            selectedAvatar = null;

            return;

        }

        selectedAvatar = file;

        const previewURL = URL.createObjectURL(file);

        avatarPreview.innerHTML = "";

        const image = document.createElement("img");

        image.src = previewURL;
        image.alt = "New profile picture preview";

        avatarPreview.appendChild(image);

        showMessage(
            "New profile picture selected. Save your changes to upload it.",
            "success"
        );

    });


    // =====================================
    // UPLOAD AVATAR
    // =====================================

    async function uploadAvatar(file) {

        const extension = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp"
        }[file.type];

        const filePath =
            currentUser.id +
            "/avatar-" +
            Date.now() +
            "." +
            extension;

        const { error: uploadError } = await client.storage
            .from("avatars")
            .upload(filePath, file, {
                contentType: file.type,
                cacheControl: "3600",
                upsert: false
            });

        if (uploadError) throw uploadError;

        const { data } = client.storage
            .from("avatars")
            .getPublicUrl(filePath);

        return data.publicUrl;

    }


    // =====================================
    // SAVE PROFILE
    // =====================================

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const username = usernameInput.value.trim();
        const displayName = displayNameInput.value.trim();

        // Validate username

        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {

            showMessage(
                "Username must contain 3–20 letters, numbers or underscores.",
                "error"
            );

            return;

        }

        if (!displayName || displayName.length > 40) {

            showMessage(
                "Display name must contain 1–40 characters.",
                "error"
            );

            return;

        }

        saveButton.disabled = true;
        saveButton.textContent = "SAVING CHANGES...";

        try {

            // Check whether username is already taken

            const { data: existingUser, error: usernameError } =
                await client
                    .from("profiles")
                    .select("id")
                    .eq("username", username)
                    .neq("id", currentUser.id)
                    .maybeSingle();

            if (usernameError) throw usernameError;

            if (existingUser) {

                throw new Error(
                    "That username is already taken."
                );

            }


            // Upload new avatar if selected

            let avatarURL = currentProfile.avatar_url;

            if (selectedAvatar) {

                avatarURL = await uploadAvatar(selectedAvatar);

            }


            // Update database

            const { data: updatedProfile, error: updateError } =
                await client
                    .from("profiles")
                    .update({
                        username: username,
                        display_name: displayName,
                        avatar_url: avatarURL,
                        updated_at: new Date().toISOString()
                    })
                    .eq("id", currentUser.id)
                    .select()
                    .single();

            if (updateError) throw updateError;


            // Update local profile

            currentProfile = updatedProfile;
            selectedAvatar = null;
            avatarInput.value = "";

            showAvatar(updatedProfile.avatar_url);

            showMessage(
                "Your account information has been updated successfully.",
                "success"
            );


        } catch (error) {

            console.error(error);

            if (error.code === "23505") {

                showMessage(
                    "That username is already taken.",
                    "error"
                );

            } else {

                showMessage(
                    error.message || "Unable to save your changes.",
                    "error"
                );

            }

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "SAVE CHANGES";

        }

    });

});
