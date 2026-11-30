
const express = require("express");
const path = require("path");
require("dotenv").config();

const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.static(path.join(__dirname, "../public")));

// CONNECT TO GEMINI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// SERVER STATUS
app.get("/api/status", (req, res) => {
    res.json({
        message: "EskwelaSync server is running!",
        status: "success"
    });
});

// TEST GEMINI CONNECTION
app.get("/api/test-gemini", async (req, res) => {
    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-3.5-flash-lite"
        });

        const result = await model.generateContent(
            "Say: EskwelaSync Gemini connection successful!"
        );

        res.json({
            status: "success",
            message: result.response.text()
        });

    } catch (error) {
        console.log("Gemini Error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gemini connection failed."
        });
    }
});


// CONVERT TIME INTO MINUTES
function convertTimeToMinutes(time) {
    const parts = time.split(":");

    return Number(parts[0]) * 60 + Number(parts[1]);
}


// VALIDATE THE GENERATED STUDY PLAN
function validateStudyPlan(studyPlan, tasks, preferences) {

    let validSessions = [];
    let unscheduledTasks = studyPlan.unscheduledTasks || [];

    const availableDays = preferences.availableDays;

    for (let i = 0; i < studyPlan.sessions.length; i++) {

        const session = studyPlan.sessions[i];

        let reason = "";

        // FIND THE ORIGINAL TASK
        let task = null;

        for (let j = 0; j < tasks.length; j++) {
            if (tasks[j].id === session.taskId) {
                task = tasks[j];
                break;
            }
        }

        if (!task) {
            continue;
        }

        
// CHECK DATE AND TIME FORMAT
if (
    !/^\d{4}-\d{2}-\d{2}$/.test(session.date) ||
    !/^\d{2}:\d{2}$/.test(session.startTime) ||
    !/^\d{2}:\d{2}$/.test(session.endTime)
) {
    reason = "Invalid date or time format.";
}

        // CHECK IF TIME VALUES ARE VALID
        if (reason === "") {
            const startParts = session.startTime.split(":");
            const endParts = session.endTime.split(":");

            const startHour = Number(startParts[0]);
            const startMinute = Number(startParts[1]);
            const endHour = Number(endParts[0]);
            const endMinute = Number(endParts[1]);

            if (
                startHour > 23 ||
                startMinute > 59 ||
                endHour > 23 ||
                endMinute > 59
            ) {
                reason = "Invalid session time.";
            }
        }


        // CHECK IF THE DATE IS REAL
        if (reason === "") {
            const dateParts = session.date.split("-");

            const year = Number(dateParts[0]);
            const month = Number(dateParts[1]);
            const day = Number(dateParts[2]);

            const checkDate = new Date(Date.UTC(year, month - 1, day));

            if (
                checkDate.getUTCFullYear() !== year ||
                checkDate.getUTCMonth() !== month - 1 ||
                checkDate.getUTCDate() !== day
            ) {
                reason = "Invalid session date.";
            }
        }

        // CHECK AVAILABLE STUDY DAY
        if (reason === "") {
            const date = new Date(session.date + "T12:00:00Z");

            const dayNames = [
                "Sunday", "Monday", "Tuesday", "Wednesday",
                "Thursday", "Friday", "Saturday"
            ];

            const sessionDay = dayNames[date.getUTCDay()];

            if (!availableDays.includes(sessionDay)) {
                reason = "This day is not included in your study preferences.";
            }
        }

        // CHECK STUDY HOURS
        if (reason === "") {
            const start = convertTimeToMinutes(session.startTime);
            const end = convertTimeToMinutes(session.endTime);

            const studyStart = convertTimeToMinutes(preferences.studyStartTime);
            const studyEnd = convertTimeToMinutes(preferences.studyEndTime);

            if (
                start < studyStart ||
                end > studyEnd ||
                end <= start
            ) {
                reason = "This session is outside your available study hours.";
            }
        }

        // CHECK SESSION DURATION
        if (reason === "") {
            const start = convertTimeToMinutes(session.startTime);
            const end = convertTimeToMinutes(session.endTime);
            const actualDuration = end - start;

            if (
                actualDuration !== Number(session.durationMinutes) ||
                actualDuration > Number(preferences.sessionDuration)
            ) {
                reason = "The session does not follow your selected duration.";
            }
        }

        // CHECK TASK DEADLINE
        if (reason === "" && task.date && task.time) {

            const sessionEnd = session.date + " " + session.endTime;
            const deadline = task.date + " " + task.time;

            if (sessionEnd > deadline) {
                reason = "This session is after the task deadline.";
            }
        }

        // CHECK OVERLAPPING SESSIONS
        if (reason === "") {

            for (let j = 0; j < validSessions.length; j++) {

                const previous = validSessions[j];

                if (previous.date === session.date) {

                    const start = convertTimeToMinutes(session.startTime);
                    const end = convertTimeToMinutes(session.endTime);

                    const previousStart = convertTimeToMinutes(previous.startTime);
                    const previousEnd = convertTimeToMinutes(previous.endTime);

                    if (
                        start < previousEnd &&
                        end > previousStart
                    ) {
                        reason = "This session overlaps with another study session.";
                        break;
                    }
                }
            }
        }

        // KEEP VALID SESSIONS
        if (reason === "") {
            validSessions.push(session);
        } else {

            // ADD INVALID SESSION TO UNSCHEDULED TASKS
            let alreadyAdded = false;

            for (let j = 0; j < unscheduledTasks.length; j++) {
                if (unscheduledTasks[j].taskId === task.id) {
                    alreadyAdded = true;
                    break;
                }
            }

            if (!alreadyAdded) {
                unscheduledTasks.push({
                    taskId: task.id,
                    taskName: task.name,
                    reason: reason
                });
            }
        }
    }

    return {
        sessions: validSessions,
        unscheduledTasks: unscheduledTasks
    };
}


// VALIDATE AI CATCH-UP SUGGESTION
function validateCatchUpSuggestion(suggestion, missedSession, task, preferences, otherSessions) {

    // CHECK DATE AND TIME FORMAT
    if (
        !suggestion ||
        !/^\d{4}-\d{2}-\d{2}$/.test(suggestion.date) ||
        !/^\d{2}:\d{2}$/.test(suggestion.startTime) ||
        !/^\d{2}:\d{2}$/.test(suggestion.endTime)
    ) {
        return "Invalid date or time format.";
    }

    // CHECK IF THE DATE IS REAL
    const dateParts = suggestion.date.split("-");

    const year = Number(dateParts[0]);
    const month = Number(dateParts[1]);
    const day = Number(dateParts[2]);

    const checkDate = new Date(Date.UTC(year, month - 1, day));

    if (
        checkDate.getUTCFullYear() !== year ||
        checkDate.getUTCMonth() !== month - 1 ||
        checkDate.getUTCDate() !== day
    ) {
        return "The suggested date is invalid.";
    }

    // CHECK TIME VALUES
    const startParts = suggestion.startTime.split(":");
    const endParts = suggestion.endTime.split(":");

    const startHour = Number(startParts[0]);
    const startMinute = Number(startParts[1]);
    const endHour = Number(endParts[0]);
    const endMinute = Number(endParts[1]);

    if (
        startHour > 23 ||
        startMinute > 59 ||
        endHour > 23 ||
        endMinute > 59
    ) {
        return "The suggested time is invalid.";
    }

    // CHECK AVAILABLE STUDY DAY
    const dayNames = [
        "Sunday", "Monday", "Tuesday", "Wednesday",
        "Thursday", "Friday", "Saturday"
    ];

    const suggestedDate = new Date(suggestion.date + "T12:00:00Z");
    const suggestedDay = dayNames[suggestedDate.getUTCDay()];

    if (!preferences.availableDays.includes(suggestedDay)) {
        return "The suggested day is not available.";
    }

    // CHECK STUDY HOURS
    const start = convertTimeToMinutes(suggestion.startTime);
    const end = convertTimeToMinutes(suggestion.endTime);

    const studyStart = convertTimeToMinutes(preferences.studyStartTime);
    const studyEnd = convertTimeToMinutes(preferences.studyEndTime);

    // CHECK IF REPLACEMENT IS AFTER THE MISSED SESSION
    const missedEnd = convertTimeToMinutes(missedSession.endTime);

    if (
        suggestion.date < missedSession.date ||
        (
            suggestion.date === missedSession.date &&
            start < missedEnd
        )
    ) {
        return "The replacement session must be scheduled after the missed session.";
    }

    if (
        start < studyStart ||
        end > studyEnd ||
        end <= start
    ) {
        return "The suggested time is outside your study hours.";
    }

    // CHECK SESSION DURATION
    const duration = end - start;

    if (
        duration !== Number(missedSession.durationMinutes) ||
        duration > Number(preferences.sessionDuration)
    ) {
        return "The suggested session has an invalid duration.";
    }

    // CHECK TASK DEADLINE
    if (task.date && task.time) {
        const sessionEnd = suggestion.date + " " + suggestion.endTime;
        const deadline = task.date + " " + task.time;

        if (sessionEnd > deadline) {
            return "The suggested session is after the task deadline.";
        }
    }

    // CHECK OVERLAPPING SESSIONS
    for (let i = 0; i < otherSessions.length; i++) {

        const other = otherSessions[i];

        if (other.date === suggestion.date) {

            const otherStart = convertTimeToMinutes(other.startTime);
            const otherEnd = convertTimeToMinutes(other.endTime);

            if (start < otherEnd && end > otherStart) {
                return "The suggested time overlaps with another study session.";
            }
        }
    }

    return "";
}

// GENERATE AI STUDY PLAN
app.post("/api/generate-study-plan", async (req, res) => {
    try {
        const tasks = req.body.tasks;
        const preferences = req.body.preferences;

        // CHECK IF TASKS EXIST
        if (!Array.isArray(tasks) || tasks.length === 0) {
            return res.status(400).json({
                status: "error",
                message: "Please provide at least one task."
            });
        }

        // CHECK IF PREFERENCES EXIST
        if (!preferences) {
            return res.status(400).json({
                status: "error",
                message: "Study preferences are required."
            });
        }

        // GET ONLY PENDING TASKS
        let pendingTasks = [];

        for (let i = 0; i < tasks.length; i++) {
            if (tasks[i].status === "Pending") {
                pendingTasks.push(tasks[i]);
            }
        }

        if (pendingTasks.length === 0) {
            return res.status(400).json({
                status: "error",
                message: "There are no pending tasks to schedule."
            });
        }

        // CONNECT TO GEMINI MODEL
        const model = genAI.getGenerativeModel({
            model: "gemini-3.5-flash-lite"
        });

        // CREATE THE AI INSTRUCTIONS
        const prompt = `
You are EskwelaSync, an AI-powered student study planner.

Create a personalized weekly study schedule using the student's pending tasks and study preferences.

STUDENT TASKS:
${JSON.stringify(pendingTasks, null, 2)}

STUDY PREFERENCES:
${JSON.stringify(preferences, null, 2)}

IMPORTANT RULES:
1. Prioritize tasks with the nearest deadlines.
2. Consider the priority of every task.
3. Consider the difficulty level of every task.
4. Schedule Difficult tasks before Easy tasks when their deadlines and priorities are similar.
5. Give Difficult tasks more study sessions when they require more preparation.
6. Give Moderate tasks a balanced amount of study time.
7. Give Easy tasks fewer review sessions when appropriate.
8. Do not ignore Easy tasks or their deadlines.
9. Make sure the total study time reflects the difficulty of each task whenever the available schedule allows.
10. Use only the student's available study days and hours.
11. Do not schedule two sessions at the same time.
12. Schedule sessions before their task deadlines.
13. Include breaks between study sessions.
14. If a task cannot fit into the schedule, put it under unscheduledTasks.
15. Do not invent task IDs. Use the IDs provided.
16. Use dates in YYYY-MM-DD format.
17. Use times in 24-hour HH:MM format.

RETURN ONLY VALID JSON.
Do not include Markdown or code blocks.

Use this exact JSON structure:

{
    "sessions": [
        {
            "taskId": "task ID",
            "taskName": "task name",
            "subject": "subject",
            "date": "YYYY-MM-DD",
            "startTime": "HH:MM",
            "endTime": "HH:MM",
            "durationMinutes": 45,
            "activity": "What the student should study"
        }
    ],
    "unscheduledTasks": [
        {
            "taskId": "task ID",
            "taskName": "task name",
            "reason": "Why the task could not be scheduled"
        }
    ]
}
`;

        // SEND REQUEST TO GEMINI
        const result = await model.generateContent(prompt);

        let aiResponse = result.response.text();

        // REMOVE POSSIBLE MARKDOWN CODE BLOCKS
        aiResponse = aiResponse.replace(/```json/g, "");
        aiResponse = aiResponse.replace(/```/g, "");
        aiResponse = aiResponse.trim();

        
        // CONVERT AI RESPONSE INTO JSON
        const studyPlan = JSON.parse(aiResponse);

        // VALIDATE THE GENERATED STUDY PLAN
        const validatedStudyPlan = validateStudyPlan(
            studyPlan,
            pendingTasks,
            preferences
        );

        // SEND VALIDATED STUDY PLAN TO WEBSITE
        res.json({
            status: "success",
            message: "Study plan generated successfully!",
            studyPlan: validatedStudyPlan
        });


    } catch (error) {
        console.log("Study Plan Error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to generate the study plan. Please try again."
        });
    }
});


 // GENERATE AI CATCH-UP SCHEDULE
app.post("/api/generate-catch-up", async (req, res) => {

    try {

        const missedSession = req.body.missedSession;
        const task = req.body.task;
        const preferences = req.body.preferences;
        const otherSessions = req.body.otherSessions;

        // CHECK REQUIRED INFORMATION
        if (!missedSession || !task || !preferences || !Array.isArray(otherSessions)) {
            return res.status(400).json({
                status: "error",
                message: "Missing catch-up scheduling information."
            });
        }

        // CONNECT TO GEMINI
        const model = genAI.getGenerativeModel({
            model: "gemini-3.5-flash-lite"
        });

        // CREATE AI INSTRUCTIONS
        const prompt = `
You are EskwelaSync, an AI-powered student study planner.

A student missed a scheduled study session.

MISSED SESSION:
${JSON.stringify(missedSession, null, 2)}

ORIGINAL TASK:
${JSON.stringify(task, null, 2)}

STUDENT PREFERENCES:
${JSON.stringify(preferences, null, 2)}

OTHER SCHEDULED SESSIONS:
${JSON.stringify(otherSessions, null, 2)}

YOUR TASK:
Suggest ONE replacement study session for the missed session.

IMPORTANT RULES:
1. The replacement must happen after the missed session ends.
2. Never use the same date and time as the missed session.
3. If scheduling on the same date, the replacement start time must be at or after the missed session's end time.
4. Use only the student's available study days.
5. Stay within the student's available study hours.
6. Use the same duration as the missed session.
7. Do not overlap with any other scheduled study session.
8. Schedule the replacement before the original task deadline.
9. Do not change the original task ID or task name.
10. Choose the nearest suitable future date and time.
11. Do not suggest a replacement if no suitable schedule is available.
12. Use YYYY-MM-DD for dates.
13. Use 24-hour HH:MM format for times.

RETURN ONLY VALID JSON.
Do not include Markdown or code blocks.

Use this exact structure:

{
    "suggestion": {
        "date": "YYYY-MM-DD",
        "startTime": "HH:MM",
        "endTime": "HH:MM",
        "durationMinutes": 45,
        "activity": "What the student should study"
    }
}
`;

        // SEND REQUEST TO GEMINI
        const result = await model.generateContent(prompt);

        let aiResponse = result.response.text();

        // REMOVE MARKDOWN CODE BLOCKS
        aiResponse = aiResponse.replace(/```json/g, "");
        aiResponse = aiResponse.replace(/```/g, "");
        aiResponse = aiResponse.trim();

        // CONVERT RESPONSE INTO JSON
        const aiData = JSON.parse(aiResponse);

        const suggestion = aiData.suggestion;

        // VALIDATE THE SUGGESTION
        const validationError = validateCatchUpSuggestion(
            suggestion,
            missedSession,
            task,
            preferences,
            otherSessions
        );

        if (validationError !== "") {
            return res.status(400).json({
                status: "error",
                message: "Gemini suggested an invalid schedule: " + validationError
            });
        }

        // SEND VALID SUGGESTION TO FRONTEND
        res.json({
            status: "success",
            message: "Catch-up schedule generated successfully!",
            suggestion: suggestion
        });

    } catch (error) {

        console.log("Catch-Up Error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to generate a catch-up schedule. Please try again."
        });

    }

});

// START SERVER
app.listen(PORT, () => {
    console.log(`EskwelaSync running at http://localhost:${PORT}`);
});
