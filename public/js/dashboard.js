// GET THE STUDY SESSION CONTAINER
const upcomingStudySessions = document.getElementById("upcomingStudySessions");

// GET THE UPCOMING DEADLINES CONTAINER
const upcomingDeadlines = document.getElementById("upcomingDeadlines");

// DASHBOARD STATISTICS ELEMENTS
const tasksDueCount = document.getElementById("tasksDueCount");
const studyHoursCount = document.getElementById("studyHoursCount");
const completedTasksCount = document.getElementById("completedTasksCount");
const upcomingExamsCount = document.getElementById("upcomingExamsCount");

// DASHBOARD PROGRESS ELEMENTS
const progressPercentage = document.getElementById("progressPercentage");
const progressBarFill = document.getElementById("progressBarFill");
const progressMessage = document.getElementById("progressMessage");

// STUDY TIP ELEMENT
const studyTipText = document.getElementById("studyTipText");

// DASHBOARD SEARCH INPUT
const dashboardSearch = document.getElementById("dashboardSearch");

// RUN SEARCH WHEN USER TYPES
dashboardSearch.addEventListener("input", searchDashboardTasks);

// LOAD RANDOM STUDY TIP
function loadStudyTip() {

    let studyTips = [
        "Break large tasks into smaller sessions (25–45 minutes) for better focus and retention.",
        "Take short breaks between study sessions to avoid feeling tired.",
        "Start with your most difficult task while your mind is still fresh.",
        "Create a study schedule and follow it consistently.",
        "Remove distractions like social media while studying.",
        "Review your notes regularly instead of waiting until exam day.",
        "Set small goals for every study session to stay motivated.",
        "Get enough sleep to improve your memory and concentration."
    ];

    let randomIndex = Math.floor(Math.random() * studyTips.length);

    studyTipText.textContent = studyTips[randomIndex];

}

// SEARCH DASHBOARD TASKS
function searchDashboardTasks() {

    let searchInput = document.getElementById("dashboardSearch");
    let resultsContainer = document.getElementById("dashboardSearchResults");

    let searchText = searchInput.value.toLowerCase().trim();

    let tasks = getTasks();

    // CLEAR RESULTS IF SEARCH IS EMPTY
    if (searchText === "") {
        resultsContainer.innerHTML = "";
        return;
    }

    let matchingTasks = [];

    // FIND TASKS BY NAME OR SUBJECT
    for (let i = 0; i < tasks.length; i++) {

        let taskName = tasks[i].name.toLowerCase();
        let subject = tasks[i].subject.toLowerCase();

        if (
            taskName.includes(searchText) ||
            subject.includes(searchText)
        ) {
            matchingTasks.push(tasks[i]);
        }

    }

    // DISPLAY MESSAGE IF NO TASKS MATCH
    if (matchingTasks.length === 0) {

        resultsContainer.innerHTML = `
            <div class="empty-state">
                <p>No matching tasks found.</p>
            </div>
        `;

        return;
    }

    let html = "";

    // DISPLAY MATCHING TASKS
    for (let i = 0; i < matchingTasks.length; i++) {

        let task = matchingTasks[i];

        html += `
            <div class="search-result-item"
                onclick="window.location.href='tasks.html'">

                <div>
                    <h4>${task.name}</h4>
                    <p>${task.subject} • ${task.type}</p>
                </div>

                <span>${task.status}</span>

            </div>
        `;

    }

    resultsContainer.innerHTML = html;

}

// LOAD TASK PROGRESS
function loadTaskProgress() {

    // GET SAVED TASKS
    let tasks = getTasks();

    let totalTasks = tasks.length;
    let completedTasks = 0;

    // COUNT COMPLETED TASKS
    for (let i = 0; i < tasks.length; i++) {

        if (tasks[i].status === "Completed") {
            completedTasks++;
        }

    }

    // CALCULATE PROGRESS PERCENTAGE
    let progress = 0;

    if (totalTasks > 0) {
        progress = Math.round((completedTasks / totalTasks) * 100);
    }

    // UPDATE PROGRESS DISPLAY
    progressPercentage.textContent = progress + "%";
    progressBarFill.style.width = progress + "%";

    // UPDATE PROGRESS MESSAGE
    if (totalTasks === 0) {

        progressMessage.textContent = "Add tasks to start tracking your progress!";

    } else if (progress === 100) {

        progressMessage.textContent = "Excellent! All tasks completed!";

    } else if (progress >= 75) {

        progressMessage.textContent = "Great job! Keep going!";

    } else if (progress >= 40) {

        progressMessage.textContent = "Good progress! Keep it up!";

    } else {

        progressMessage.textContent = "Keep working on your tasks!";

    }

}

// LOAD DASHBOARD STATISTICS
function loadDashboardStatistics() {

    // GET SAVED TASKS
    let tasks = getTasks();

    // GET TODAY'S DATE
    let currentDate = new Date();

    let todayDate =
        currentDate.getFullYear() + "-" +
        String(currentDate.getMonth() + 1).padStart(2, "0") + "-" +
        String(currentDate.getDate()).padStart(2, "0");

    // STATISTICS COUNTERS
    let tasksDue = 0;
    let completed = 0;
    let upcomingExams = 0;

    // COUNT TASKS
    for (let i = 0; i < tasks.length; i++) {

        let task = tasks[i];

        if (task.status === "Pending") {

            // TASKS DUE TODAY OR OVERDUE
            if (task.date <= todayDate) {
                tasksDue++;
            }

            // UPCOMING EXAMINATIONS
            if (
                task.type === "Exam" &&
                task.date >= todayDate
            ) {
                upcomingExams++;
            }
        }

        // COMPLETED TASKS
        if (task.status === "Completed") {
            completed++;
        }
    }

    // GET SAVED STUDY PLAN
    let savedStudyPlan = localStorage.getItem("eskwelaSyncStudyPlan");

    let totalMinutes = 0;

    if (savedStudyPlan) {

        let studyPlan = JSON.parse(savedStudyPlan);

        if (studyPlan.sessions) {

            for (let i = 0; i < studyPlan.sessions.length; i++) {
                totalMinutes += Number(
                    studyPlan.sessions[i].durationMinutes
                );
            }

        }
    }

    // CONVERT MINUTES TO HOURS
    let studyHours = (totalMinutes / 60).toFixed(1);

    // DISPLAY STATISTICS
    tasksDueCount.textContent = tasksDue;
    studyHoursCount.textContent = studyHours + "h";
    completedTasksCount.textContent = completed;
    upcomingExamsCount.textContent = upcomingExams;
}


// LOAD UPCOMING DEADLINES

function loadUpcomingDeadlines() {

    // GET SAVED TASKS
    let tasks = getTasks();

    // GET TODAY'S DATE
    let currentDate = new Date();

    let todayDate =
        currentDate.getFullYear() + "-" +
        String(currentDate.getMonth() + 1).padStart(2, "0") + "-" +
        String(currentDate.getDate()).padStart(2, "0");

    // GET PENDING TASKS WITH UPCOMING DEADLINES
    let upcomingTasks = [];

    for (let i = 0; i < tasks.length; i++) {

        if (
            tasks[i].status === "Pending" &&
            tasks[i].date >= todayDate
        ) {
            upcomingTasks.push(tasks[i]);
        }
    }

    // SORT TASKS BY DEADLINE
    upcomingTasks.sort(function (a, b) {
        return (a.date + a.time).localeCompare(b.date + b.time);
    });

    // SHOW EMPTY MESSAGE
    if (upcomingTasks.length === 0) {

        upcomingDeadlines.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-check"></i>
                <h3>No Upcoming Deadlines</h3>
                <p>Your pending tasks will appear here.</p>
            </div>
        `;

        return;
    }

    let html = "";

    // DISPLAY UPCOMING TASKS
    for (let i = 0; i < upcomingTasks.length; i++) {

        let task = upcomingTasks[i];

        html += `
            <div class="deadline-item ${task.priority.toLowerCase()}">

                <div>
                    <h4>${task.name}</h4>

                    <p>
                        ${formatDashboardDate(task.date)}
                        •
                        ${formatDashboardTime(task.time)}
                    </p>
                </div>

                <span>${task.priority}</span>

            </div>
        `;
    }

    upcomingDeadlines.innerHTML = html;
}


// LOAD SAVED STUDY PLAN
function loadUpcomingStudySessions() {

    const savedStudyPlan = localStorage.getItem("eskwelaSyncStudyPlan");

    // CHECK IF A STUDY PLAN EXISTS
    if (!savedStudyPlan) {
        upcomingStudySessions.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-check"></i>
                <h3>No Study Sessions Yet</h3>
                <p>Generate a study plan to see your upcoming sessions here.</p>
            </div>
        `;
        return;
    }

    const studyPlan = JSON.parse(savedStudyPlan);

    // GET TODAY'S DATE
    const currentDate = new Date();

    const todayDate =
        currentDate.getFullYear() + "-" +
        String(currentDate.getMonth() + 1).padStart(2, "0") + "-" +
        String(currentDate.getDate()).padStart(2, "0");

    // SHOW ONLY TODAY'S AND FUTURE SESSIONS
    let sessions = studyPlan.sessions.filter(function (session) {
        return session.date >= todayDate;
    });

    // CHECK IF THERE ARE GENERATED SESSIONS
    if (sessions.length === 0) {
        upcomingStudySessions.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-check"></i>
                <h3>No Upcoming Sessions</h3>
                <p>Your study plan does not contain any scheduled sessions.</p>
            </div>
        `;
        return;
    }

    // SORT SESSIONS BY DATE AND TIME
    sessions.sort(function (a, b) {
        return (a.date + a.startTime).localeCompare(b.date + b.startTime);
    });

    let html = "";

    // DISPLAY STUDY SESSIONS
    for (let i = 0; i < sessions.length; i++) {

        const session = sessions[i];

        const sessionStatus = session.date === todayDate
            ? "Today"
            : "Upcoming";

        html += `
            <div class="study-session-card">

                <div class="study-session-top">
                    <span class="study-session-subject">
                        ${session.subject || "Study Session"}
                    </span>

                    <span class="study-session-status ${sessionStatus.toLowerCase()}">
                        ${sessionStatus}
                    </span>

                    <span class="study-session-duration">
                        ${session.durationMinutes} minutes
                    </span>
                </div>

                <h4>${session.taskName}</h4>

                <div class="study-session-details">

                    <p>
                        <i class="fas fa-calendar"></i>
                        ${formatDashboardDate(session.date)}
                    </p>

                    <p>
                        <i class="fas fa-clock"></i>
                        ${formatDashboardTime(session.startTime)}
                        -
                        ${formatDashboardTime(session.endTime)}
                    </p>

                </div>

            </div>
        `;
    }

    upcomingStudySessions.innerHTML = html;
}

// FORMAT DATE
function formatDashboardDate(date) {

    const dateParts = date.split("-");

    const newDate = new Date(
        Number(dateParts[0]),
        Number(dateParts[1]) - 1,
        Number(dateParts[2])
    );

    return newDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

// FORMAT TIME
function formatDashboardTime(time) {

    const timeParts = time.split(":");

    let hours = Number(timeParts[0]);
    const minutes = timeParts[1];

    const period = hours >= 12 ? "PM" : "AM";

    hours = hours % 12;

    if (hours === 0) {
        hours = 12;
    }

    return hours + ":" + minutes + " " + period;
}

// LOAD DASHBOARD DATA WHEN PAGE OPENS
loadUpcomingStudySessions();
loadDashboardStatistics();
loadUpcomingDeadlines();
loadTaskProgress();
loadStudyTip();

// AUTOMATICALLY UPDATE WHEN LOCAL STORAGE CHANGES
window.addEventListener("storage", function (event) {

    // UPDATE STUDY SESSIONS
    if (event.key === "eskwelaSyncStudyPlan") {
        loadUpcomingStudySessions();
        loadDashboardStatistics();
    }

    // UPDATE TASK STATISTICS AND DEADLINES
    if (event.key === "eskwelaSyncTasks") {
        loadDashboardStatistics();
        loadUpcomingDeadlines();
        loadTaskProgress();
    }

});

