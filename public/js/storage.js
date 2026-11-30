const TASK_STORAGE_KEY = "eskwelaSyncTasks";

function getTasks() {
    return JSON.parse(localStorage.getItem(TASK_STORAGE_KEY)) || [];
}

function saveTasks(tasks) {
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks));
}
