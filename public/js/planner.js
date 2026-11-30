
// GET THE GENERATE BUTTON
const generatePlanBtn = document.getElementById("generatePlanBtn");

// GET THE MESSAGE AREA
const plannerMessage = document.getElementById("plannerMessage");

// GET THE STUDY PLAN RESULTS AREA
const studyPlanResults = document.getElementById("studyPlanResults");

// GET THE CATCH-UP RESULTS AREA
const catchUpResults = document.getElementById("catchUpResults");

// GENERATE STUDY PLAN BUTTON
generatePlanBtn.addEventListener("click", async function () {

    // GET SAVED TASKS
    const tasks = getTasks();

    // CHECK IF THERE ARE PENDING TASKS
    let pendingTasks = [];

    for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].status === "Pending") {
            pendingTasks.push(tasks[i]);
        }
    }

    if (pendingTasks.length === 0) {
        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = "Please add at least one pending task first.";
        return;
    }

    // GET AVAILABLE STUDY DAYS
    const dayCheckboxes = document.querySelectorAll(
        'input[name="availableDays"]:checked'
    );

    let availableDays = [];

    for (let i = 0; i < dayCheckboxes.length; i++) {
        availableDays.push(dayCheckboxes[i].value);
    }

    if (availableDays.length === 0) {
        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = "Please select at least one study day.";
        return;
    }

    // GET STUDY PREFERENCES
    const preferences = {
        availableDays: availableDays,
        studyStartTime: document.getElementById("studyStartTime").value,
        studyEndTime: document.getElementById("studyEndTime").value,
        sessionDuration: Number(document.getElementById("sessionDuration").value),
        breakDuration: Number(document.getElementById("breakDuration").value)
    };

    // CHECK STUDY TIMES
    if (
        preferences.studyStartTime === "" ||
        preferences.studyEndTime === "" ||
        preferences.studyStartTime >= preferences.studyEndTime
    ) {
        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = "Please enter valid study hours.";
        return;
    }

    // SHOW LOADING MESSAGE
    generatePlanBtn.disabled = true;
    generatePlanBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';

    plannerMessage.style.color = "#245b9c";
    plannerMessage.textContent = "Gemini is creating your personalized study plan. Please wait...";

    try {

        // SEND TASKS AND PREFERENCES TO BACKEND
        const response = await fetch("/api/generate-study-plan", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                tasks: pendingTasks,
                preferences: preferences
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to generate study plan.");
        }

        
        // SET DEFAULT STATUS FOR EACH STUDY SESSION
        for (let i = 0; i < data.studyPlan.sessions.length; i++) {
            data.studyPlan.sessions[i].status = "Pending";
        }

        // SAVE GENERATED STUDY PLAN
        localStorage.setItem(
            "eskwelaSyncStudyPlan",
            JSON.stringify(data.studyPlan)
        );

        // DISPLAY GENERATED STUDY PLAN
        displayStudyPlan(data.studyPlan);

        plannerMessage.style.color = "#087b58";
        plannerMessage.textContent = "Study plan generated successfully!";


    } catch (error) {

        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = error.message;

        studyPlanResults.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-circle-exclamation"></i>
                <h3>Generation Failed</h3>
                <p>${error.message}</p>
            </div>
        `;

    } finally {

        // RESTORE BUTTON
        generatePlanBtn.disabled = false;
        generatePlanBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles"></i> Generate Study Plan';

    }

});


// DISPLAY GENERATED STUDY PLAN
function displayStudyPlan(studyPlan) {

    let html = "";

    // CHECK IF THERE ARE SESSIONS
    if (studyPlan.sessions.length === 0) {
        html += `
            <div class="empty-state">
                <h3>No Study Sessions Generated</h3>
                <p>Try adjusting your study preferences.</p>
            </div>
        `;
    }

    // DISPLAY EACH SESSION
    for (let i = 0; i < studyPlan.sessions.length; i++) {

        const session = studyPlan.sessions[i];

        html += `
            <div class="study-session">

                <div>
                    <h3>${session.taskName}</h3>
                    <p>${session.subject}</p>
                    <p>${session.activity}</p>
                </div>

                <div class="session-time">
                    <strong>${formatDate(session.date)}</strong>
                    <span>${formatTime(session.startTime)} - ${formatTime(session.endTime)}</span>
                    <small>${session.durationMinutes} minutes</small>
                    <small class="session-status status-${(session.status || "Pending").toLowerCase()}">
                        Status: ${session.status || "Pending"}
                    </small>

                    ${(session.status || "Pending") === "Pending" ? `
                        <div class="session-actions">
                            <button class="complete-session-btn"
                                onclick="updateSessionStatus(${i}, 'Completed')">
                                Mark Completed
                            </button>

                            <button class="missed-session-btn"
                                onclick="updateSessionStatus(${i}, 'Missed')">
                                Mark Missed
                            </button>
                        </div>
                    ` : ""}
                </div>

            </div>
        `;
    }

    // DISPLAY UNSCHEDULED TASKS
    if (studyPlan.unscheduledTasks.length > 0) {

        html += `
            <div class="unscheduled-section">
                <h3><i class="fas fa-exclamation-circle"></i> Unscheduled Tasks</h3>
        `;

        for (let i = 0; i < studyPlan.unscheduledTasks.length; i++) {

            const task = studyPlan.unscheduledTasks[i];

            html += `
                <div class="unscheduled-item">
                    <strong>${task.taskName}</strong>
                    <p>${task.reason}</p>
                </div>
            `;
        }

        html += `</div>`;
    }

    studyPlanResults.innerHTML = html;
}

// UPDATE STUDY SESSION STATUS
function updateSessionStatus(index, status) {

    // GET SAVED STUDY PLAN
    let savedStudyPlan = localStorage.getItem("eskwelaSyncStudyPlan");

    if (savedStudyPlan) {

        let studyPlan = JSON.parse(savedStudyPlan);

        // UPDATE SESSION STATUS
        studyPlan.sessions[index].status = status;

        // SAVE UPDATED STUDY PLAN
        localStorage.setItem(
            "eskwelaSyncStudyPlan",
            JSON.stringify(studyPlan)
        );

        // REFRESH STUDY PLAN DISPLAY
        displayStudyPlan(studyPlan);

        // SHOW SUCCESS MESSAGE
        plannerMessage.style.color = "#087b58";
        plannerMessage.textContent = "Study session marked as " + status + "!";

        // GENERATE CATCH-UP SUGGESTION IF SESSION WAS MISSED
        if (status === "Missed") {
            generateCatchUpSuggestion(index, studyPlan);
        }
    }
}

 // GENERATE AI CATCH-UP SUGGESTION
async function generateCatchUpSuggestion(index, studyPlan) {

    // GET THE MISSED SESSION
    const missedSession = studyPlan.sessions[index];

    // GET THE ORIGINAL TASK
    const tasks = getTasks();

    let originalTask = null;

    for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id === missedSession.taskId) {
            originalTask = tasks[i];
            break;
        }
    }

    if (!originalTask) {
        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = "Unable to find the original task.";
        return;
    }

    // GET AVAILABLE STUDY DAYS
    const dayCheckboxes = document.querySelectorAll(
        'input[name="availableDays"]:checked'
    );

    let availableDays = [];

    for (let i = 0; i < dayCheckboxes.length; i++) {
        availableDays.push(dayCheckboxes[i].value);
    }

    // GET STUDY PREFERENCES
    const preferences = {
        availableDays: availableDays,
        studyStartTime: document.getElementById("studyStartTime").value,
        studyEndTime: document.getElementById("studyEndTime").value,
        sessionDuration: Number(document.getElementById("sessionDuration").value),
        breakDuration: Number(document.getElementById("breakDuration").value)
    };

    // GET OTHER SCHEDULED SESSIONS
    let otherSessions = [];

    for (let i = 0; i < studyPlan.sessions.length; i++) {

        // ONLY INCLUDE PENDING SESSIONS
        if (
            i !== index &&
            studyPlan.sessions[i].status === "Pending"
        ) {
            otherSessions.push(studyPlan.sessions[i]);
        }
    }

    // SHOW LOADING MESSAGE
    catchUpResults.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-spinner fa-spin"></i>
            <h3>Finding a New Study Time</h3>
            <p>Gemini is looking for an available replacement schedule.</p>
        </div>
    `;

    try {

        // SEND MISSED SESSION DETAILS TO BACKEND
        const response = await fetch("/api/generate-catch-up", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                missedSession: missedSession,
                task: originalTask,
                preferences: preferences,
                otherSessions: otherSessions
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to generate a catch-up schedule.");
        }

        // SAVE THE CATCH-UP SUGGESTION
        localStorage.setItem(
            "eskwelaSyncCatchUpSuggestion",
            JSON.stringify({
                suggestion: data.suggestion,
                missedSessionIndex: index,
                task: originalTask
            })
        );

        // DISPLAY THE SUGGESTION
        catchUpResults.innerHTML = `
            <div class="content-card">
                <h3>AI Catch-Up Suggestion</h3>

                <p>${formatDate(data.suggestion.date)}</p>

                <p>
                    ${formatTime(data.suggestion.startTime)} -
                    ${formatTime(data.suggestion.endTime)}
                </p>

                <p>${data.suggestion.activity}</p>

                <button class="accept-catchup-btn"
                    onclick="acceptCatchUpSuggestion()">
                    Accept Suggested Schedule
                </button>
            </div>
        `;

    } catch (error) {

        catchUpResults.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-circle-exclamation"></i>
                <h3>Catch-Up Scheduling Failed</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// FORMAT DATE
function formatDate(date) {
    const dateParts = date.split("-");

    const year = dateParts[0];
    const month = dateParts[1];
    const day = dateParts[2];

    const newDate = new Date(year, month - 1, day);

    return newDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}


// FORMAT TIME
function formatTime(time) {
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


// LOAD SAVED STUDY PLAN
const savedStudyPlan = localStorage.getItem("eskwelaSyncStudyPlan");

if (savedStudyPlan) {
    displayStudyPlan(JSON.parse(savedStudyPlan));

    plannerMessage.style.color = "#087b58";
    plannerMessage.textContent = "Your saved study plan has been loaded.";
}


// CLEAR STUDY PLAN BUTTON
const clearPlanBtn = document.getElementById("clearPlanBtn");

clearPlanBtn.addEventListener("click", function () {

    // CHECK IF THERE IS A SAVED STUDY PLAN
    const savedStudyPlan = localStorage.getItem("eskwelaSyncStudyPlan");

    if (!savedStudyPlan) {
        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = "There is no saved study plan to clear.";
        return;
    }

    // REMOVE SAVED STUDY PLAN
    localStorage.removeItem("eskwelaSyncStudyPlan");

    // CLEAR DISPLAYED RESULTS
    studyPlanResults.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-calendar-check"></i>
            <h3>No Study Plan Yet</h3>
            <p>Set your study preferences and click Generate Study Plan to get started.</p>
        </div>
    `;

    // SHOW SUCCESS MESSAGE
    plannerMessage.style.color = "#087b58";
    plannerMessage.textContent = "Study plan cleared successfully!";

});

// LOAD SAVED STUDY PREFERENCES
function loadSavedPreferences() {

    let savedPreferences = localStorage.getItem("eskwelaSyncPreferences");

    if (savedPreferences !== null) {

        let preferences = JSON.parse(savedPreferences);

        document.getElementById("sessionDuration").value =
            preferences.sessionDuration;

        document.getElementById("breakDuration").value =
            preferences.breakDuration;

    }

}


// SAVE STUDY PREFERENCES
function saveStudyPreferences() {

    const dayCheckboxes = document.querySelectorAll(
        'input[name="availableDays"]:checked'
    );

    let availableDays = [];

    for (let i = 0; i < dayCheckboxes.length; i++) {
        availableDays.push(dayCheckboxes[i].value);
    }

    const preferences = {
        availableDays: availableDays,
        studyStartTime: document.getElementById("studyStartTime").value,
        studyEndTime: document.getElementById("studyEndTime").value,
        sessionDuration: Number(document.getElementById("sessionDuration").value),
        breakDuration: Number(document.getElementById("breakDuration").value)
    };

    localStorage.setItem(
        "eskwelaSyncPreferences",
        JSON.stringify(preferences)
    );
}


// LOAD SAVED STUDY PREFERENCES
function loadSavedPreferences() {

    const savedPreferences = localStorage.getItem(
        "eskwelaSyncPreferences"
    );

    if (savedPreferences !== null) {

        const preferences = JSON.parse(savedPreferences);

        // RESTORE AVAILABLE STUDY DAYS
        const dayCheckboxes = document.querySelectorAll(
            'input[name="availableDays"]'
        );

        for (let i = 0; i < dayCheckboxes.length; i++) {

            dayCheckboxes[i].checked =
                Array.isArray(preferences.availableDays) &&
                preferences.availableDays.includes(dayCheckboxes[i].value);

        }

        // RESTORE STUDY HOURS
        if (preferences.studyStartTime) {
            document.getElementById("studyStartTime").value =
                preferences.studyStartTime;
        }

        if (preferences.studyEndTime) {
            document.getElementById("studyEndTime").value =
                preferences.studyEndTime;
        }

        // RESTORE SESSION AND BREAK DURATION
        if (preferences.sessionDuration) {
            document.getElementById("sessionDuration").value =
                preferences.sessionDuration;
        }

        if (preferences.breakDuration) {
            document.getElementById("breakDuration").value =
                preferences.breakDuration;
        }

    }
}

// LOAD AND SAVE PREFERENCES ON THE STUDY PLANNER PAGE
if (
    document.getElementById("sessionDuration") &&
    document.getElementById("breakDuration")
) {

    loadSavedPreferences();

    const preferenceInputs = document.querySelectorAll(
        'input[name="availableDays"], #studyStartTime, #studyEndTime, #sessionDuration, #breakDuration'
    );

    for (let i = 0; i < preferenceInputs.length; i++) {

        preferenceInputs[i].addEventListener("change", saveStudyPreferences);

    }

}

// ACCEPT AI CATCH-UP SUGGESTION
function acceptCatchUpSuggestion() {

    // GET SAVED SUGGESTION
    const savedSuggestion = localStorage.getItem(
        "eskwelaSyncCatchUpSuggestion"
    );

    if (!savedSuggestion) {
        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = "No catch-up suggestion found.";
        return;
    }

    const catchUpData = JSON.parse(savedSuggestion);
    const suggestion = catchUpData.suggestion;
    const originalTask = catchUpData.task;

    // GET SAVED STUDY PLAN
    const savedStudyPlan = localStorage.getItem("eskwelaSyncStudyPlan");

    if (!savedStudyPlan) {
        plannerMessage.style.color = "#dc2626";
        plannerMessage.textContent = "No study plan found.";
        return;
    }

    const studyPlan = JSON.parse(savedStudyPlan);

    // CREATE REPLACEMENT SESSION
    const newSession = {
        taskId: originalTask.id,
        taskName: originalTask.name,
        subject: originalTask.subject,
        date: suggestion.date,
        startTime: suggestion.startTime,
        endTime: suggestion.endTime,
        durationMinutes: suggestion.durationMinutes,
        activity: suggestion.activity,
        status: "Pending"
    };

    // ADD REPLACEMENT SESSION
    studyPlan.sessions.push(newSession);

    // SAVE UPDATED STUDY PLAN
    localStorage.setItem(
        "eskwelaSyncStudyPlan",
        JSON.stringify(studyPlan)
    );

    // REMOVE SAVED SUGGESTION
    localStorage.removeItem("eskwelaSyncCatchUpSuggestion");

    // DISPLAY UPDATED STUDY PLAN
    displayStudyPlan(studyPlan);

    // CLEAR CATCH-UP RESULTS
    catchUpResults.innerHTML = "";

    plannerMessage.style.color = "#087b58";
    plannerMessage.textContent =
        "Catch-up schedule accepted successfully!";
}