// GET SETTINGS ELEMENTS
const defaultSessionDuration = document.getElementById("defaultSessionDuration");
const defaultBreakDuration = document.getElementById("defaultBreakDuration");
const saveStudyPreferences = document.getElementById("saveStudyPreferences");
const resetStudyPreferences = document.getElementById("resetStudyPreferences");
const settingsMessage = document.getElementById("settingsMessage");
const resetConfirmModal = document.getElementById("resetConfirmModal");
const cancelResetBtn = document.getElementById("cancelResetBtn");
const confirmResetBtn = document.getElementById("confirmResetBtn");

// SAVE STUDY PREFERENCES
function savePreferences() {

    let preferences = {
        sessionDuration: defaultSessionDuration.value,
        breakDuration: defaultBreakDuration.value
    };

    localStorage.setItem(
        "eskwelaSyncPreferences",
        JSON.stringify(preferences)
    );

    settingsMessage.textContent = "Study preferences saved successfully!";

}

// LOAD SAVED PREFERENCES
function loadPreferences() {

    let savedPreferences = localStorage.getItem("eskwelaSyncPreferences");

    if (savedPreferences !== null) {

        let preferences = JSON.parse(savedPreferences);

        defaultSessionDuration.value = preferences.sessionDuration;
        defaultBreakDuration.value = preferences.breakDuration;

    }

}

// BUTTON EVENTS
saveStudyPreferences.addEventListener("click", savePreferences);

resetStudyPreferences.addEventListener("click", resetPreferences);

cancelResetBtn.addEventListener("click", cancelResetPreferences);

confirmResetBtn.addEventListener("click", confirmResetPreferences);

// LOAD PREFERENCES WHEN PAGE OPENS
loadPreferences();

// SHOW RESET CONFIRMATION MODAL
function resetPreferences() {
    resetConfirmModal.style.display = "flex";
}

// CONFIRM RESET
function confirmResetPreferences() {

    defaultSessionDuration.value = "45";
    defaultBreakDuration.value = "15";

    let preferences = {
        sessionDuration: "45",
        breakDuration: "15"
    };

    localStorage.setItem(
        "eskwelaSyncPreferences",
        JSON.stringify(preferences)
    );

    settingsMessage.textContent =
        "Study preferences restored to default successfully!";

    resetConfirmModal.style.display = "none";
}

// CANCEL RESET
function cancelResetPreferences() {
    resetConfirmModal.style.display = "none";
}