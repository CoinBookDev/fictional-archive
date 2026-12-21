/* =========================================
   FICTIONAL ARCHIVE
   GLOBAL EQUIPPED BACKGROUND
========================================= */

async function faLoadEquippedBackgroundGlobal() {
    const client = window.supabaseClient;

    if (!client) return;

    const { data: authData, error: authError } =
        await client.auth.getUser();

    if (authError || !authData?.user) return;

    const userId = authData.user.id;

    const { data: equipped, error: equippedError } = await client
        .from("user_background_equipped")
        .select("background_id")
        .eq("user_id", userId)
        .maybeSingle();

    if (equippedError) {
        console.error("Equipped background:", equippedError);
        return;
    }

    if (!equipped?.background_id) return;

    const { data: background, error: backgroundError } = await client
        .from("backgrounds")
        .select("image_url, thumbnail_url")
        .eq("id", equipped.background_id)
        .eq("is_published", true)
        .maybeSingle();

    if (backgroundError) {
        console.error("Background image:", backgroundError);
        return;
    }

    const imageUrl =
        background?.image_url ||
        background?.thumbnail_url;

    if (!imageUrl) return;

    document.body.style.backgroundImage =
        `linear-gradient(rgba(7, 10, 16, 0.72), rgba(7, 10, 16, 0.88)), url(${JSON.stringify(imageUrl)})`;

    document.body.style.backgroundAttachment = "fixed";
    document.body.style.backgroundPosition = "center";
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundRepeat = "no-repeat";
}

document.addEventListener("DOMContentLoaded", () => {
    faLoadEquippedBackgroundGlobal();
});
