const dateElement = document.getElementById("currentDate");

const today = new Date();

dateElement.innerHTML =
    '<i class="fas fa-calendar"></i> ' +
    today.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });
