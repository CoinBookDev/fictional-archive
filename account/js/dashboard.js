document.addEventListener("DOMContentLoaded", async () => {

    const client = window.supabaseClient;

    const message = document.getElementById("dashboardMessage");

    if (!client) {
        message.textContent = "Authentication service unavailable.";
        return;
    }


    // =====================================
    // CHECK AUTHENTICATION
    // =====================================

    const { data: { user }, error: authError } =
        await client.auth.getUser();

    if (authError || !user) {
        window.location.href = "../login/";
        return;
    }


    // =====================================
    // LOAD PROFILE
    // =====================================

    const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError) {
        message.textContent = "Unable to load account information.";
        console.error(profileError);
        return;
    }


    const username =
        profile?.username ||
        user.user_metadata?.username ||
        user.email.split("@")[0];
    
    const displayName =
        profile?.display_name ||
        user.user_metadata?.display_name ||
        username;


    document.getElementById("displayName").textContent = displayName;
    document.getElementById("profileName").textContent = displayName;
    document.getElementById("profileUsername").textContent =
        "@" + username;

    document.getElementById("profileEmail").textContent =
        user.email;

const profileAvatar = document.getElementById("profileAvatar");

if (profile?.avatar_url) {

    profileAvatar.innerHTML = "";

    const image = document.createElement("img");

    image.src = profile.avatar_url;
    image.alt = "Profile picture";

    profileAvatar.appendChild(image);

} else {

    profileAvatar.textContent =
        displayName.charAt(0).toUpperCase();

}


    // =====================================
    // LOAD VIEWING PROGRESS
    // =====================================

    const { data: progress, error: progressError } = await client
        .from("user_timeline_progress")
        .select("status")
        .eq("user_id", user.id);

    if (progressError) {
        message.textContent = "Unable to load viewing statistics.";
        console.error(progressError);
        return;
    }


    const watched = progress.filter(
        entry => entry.status === "watched"
    ).length;

    const watching = progress.filter(
        entry => entry.status === "watching"
    ).length;

    document.getElementById("watchedCount").textContent = watched;

    document.getElementById("watchingCount").textContent = watching;

    document.getElementById("trackedCount").textContent =
        progress.length;


    // =====================================
    // LOGOUT
    // =====================================

    document.getElementById("logoutButton")
        .addEventListener("click", async () => {

            const { error } = await client.auth.signOut();

            if (error) {
                message.textContent = "Unable to sign out.";
                console.error(error);
                return;
            }

            window.location.href = "../login/";
        });

});
