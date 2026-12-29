
/* =====================================================
   FICTIONAL ARCHIVE
   CATEGORY NAVIGATION
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    const triggers = document.querySelectorAll(".category-trigger");
    const menus = document.querySelectorAll(".category-menu");

    function closeAllMenus() {

        triggers.forEach(trigger => {
            trigger.setAttribute("aria-expanded", "false");
        });

        menus.forEach(menu => {
            menu.hidden = true;
        });

    }


    triggers.forEach(trigger => {

        trigger.addEventListener("click", event => {

            event.stopPropagation();

            const menuId = trigger.dataset.menu;
            const menu = document.getElementById(menuId);

            if (!menu) return;

            const isAlreadyOpen =
                trigger.getAttribute("aria-expanded") === "true";

            closeAllMenus();

            if (!isAlreadyOpen) {

                trigger.setAttribute("aria-expanded", "true");
                menu.hidden = false;

            }

        });

    });


    // Close when clicking outside

    document.addEventListener("click", event => {

        if (!event.target.closest(".category-navigation")) {
            closeAllMenus();
        }

    });


    // Close when pressing Escape

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeAllMenus();

        }

    });


    // Close after selecting a destination

    menus.forEach(menu => {

        menu.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", closeAllMenus);

        });

    });

});
