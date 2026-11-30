const dateElement = document.getElementById("currentDate");

if (dateElement) {

    const today = new Date();

    dateElement.innerHTML =
        '<i class="fas fa-calendar"></i> ' +
        today.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        });

}

// NOTIFICATION PANEL
const notificationBell = document.getElementById("notificationBell");
const notificationPanel = document.getElementById("notificationPanel");
const closeNotifications = document.getElementById("closeNotifications");
const notificationList = document.getElementById("notificationList");
const notificationCount = document.getElementById("notificationCount");

function displayNotifications() {

    notificationList.innerHTML = "";

    const tasks = JSON.parse(localStorage.getItem("eskwelaSyncTasks")) || [];
    const studyPlan = JSON.parse(localStorage.getItem("eskwelaSyncStudyPlan")) || {};
    const sessions = studyPlan.sessions || [];

    let notifications = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    tasks.forEach(function (task) {

        if (task.status !== "Completed") {

            const deadline = new Date(task.date + "T00:00:00");
            const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));

            if (daysLeft >= 0 && daysLeft <= 7) {
                notifications.push({
                    message: task.name + " is due " +
                        (daysLeft === 0 ? "today!" : "in " + daysLeft + " day(s).")
                });
            }
        }
    });

    sessions.forEach(function (session) {

        
        if (session.status === "Missed") {
            notifications.push({
                message: "You missed a study session: " + session.taskName
            });
        }

        if (session.status === "Pending") {

            const sessionDate = new Date(session.date + "T00:00:00");

            if (sessionDate >= today) {
                notifications.push({
                    message: "Upcoming study session: " + session.taskName +
                        " on " + session.date
                });
            }
        }
    });

    notificationCount.textContent = notifications.length;

    notificationCount.style.display =
        notifications.length > 0 ? "flex" : "none";

    if (notifications.length === 0) {
        notificationList.innerHTML = "<p>No new notifications.</p>";
        return;
    }

    notifications.forEach(function (notification) {
        const item = document.createElement("p");
        item.textContent = notification.message;
        notificationList.appendChild(item);
    });
}

notificationBell.addEventListener("click", function () {
    notificationPanel.hidden = !notificationPanel.hidden;

    if (!notificationPanel.hidden) {
        displayNotifications();
    }
});

closeNotifications.addEventListener("click", function () {
    notificationPanel.hidden = true;
});

// LOAD NOTIFICATION COUNT WHEN DASHBOARD OPENS
displayNotifications();


// CLOSE NOTIFICATION PANEL WHEN CLICKING OUTSIDE
document.addEventListener("click", function (event) {

    if (
        !notificationPanel.contains(event.target) &&
        !notificationBell.contains(event.target)
    ) {
        notificationPanel.hidden = true;
    }

});
