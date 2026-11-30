
// Get HTML elements
const taskForm = document.getElementById("taskForm");
const taskModal = document.getElementById("taskModal");
const taskList = document.getElementById("taskList");

const addTaskBtn = document.getElementById("addTaskBtn");
const closeModal = document.getElementById("closeModal");

const searchTask = document.getElementById("searchTask");
const filterType = document.getElementById("filterType");
const filterStatus = document.getElementById("filterStatus");

// Delete modal elements
const deleteModal = document.getElementById("deleteModal");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

let selectedTaskId = "";


// OPEN TASK MODAL

function openModal() {
    taskForm.reset();

    document.getElementById("taskId").value = "";
    document.getElementById("modalTitle").textContent = "Add New Task";

    taskModal.style.display = "flex";
}


// CLOSE TASK MODAL

function hideModal() {
    taskModal.style.display = "none";
}

addTaskBtn.addEventListener("click", openModal);
closeModal.addEventListener("click", hideModal);


// CLOSE TASK MODAL WHEN CLICKING OUTSIDE

taskModal.addEventListener("click", function(event) {
    if (event.target === taskModal) {
        hideModal();
    }
});


// SAVE TASK

taskForm.addEventListener("submit", function(event) {
    event.preventDefault();

    let tasks = getTasks();

    let id = document.getElementById("taskId").value;

    let task = {
        id: id,
        name: document.getElementById("taskName").value,
        subject: document.getElementById("taskSubject").value,
        type: document.getElementById("taskType").value,
        date: document.getElementById("taskDate").value,
        time: document.getElementById("taskTime").value,
        priority: document.getElementById("taskPriority").value,
        description: document.getElementById("taskDescription").value,
        difficulty: document.getElementById("taskDifficulty").value,
        status: "Pending"
    };

    // Add new task
    if (id === "") {
        task.id = Date.now().toString();
        tasks.push(task);
    } 
    
    // Update existing task
    else {
        for (let i = 0; i < tasks.length; i++) {
            if (tasks[i].id === id) {
                task.status = tasks[i].status;
                tasks[i] = task;
            }
        }
    }

    saveTasks(tasks);

    hideModal();
    displayTasks();
});


// DISPLAY TASKS

function displayTasks() {
    let tasks = getTasks();

    let search = searchTask.value.toLowerCase();
    let type = filterType.value;
    let status = filterStatus.value;

    taskList.innerHTML = "";

    let total = 0;
    let pending = 0;
    let completed = 0;
    let upcoming = 0;

    let today = new Date();
    today.setHours(0, 0, 0, 0);

    // Update statistics
    for (let i = 0; i < tasks.length; i++) {
        total++;

        if (tasks[i].status === "Pending") {
            pending++;

            let dueDate = new Date(tasks[i].date + "T00:00:00");

            if (dueDate >= today) {
                upcoming++;
            }
        }

        if (tasks[i].status === "Completed") {
            completed++;
        }
    }

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("upcomingTasks").textContent = upcoming;

    let found = 0;

    // Display matching tasks
    for (let i = 0; i < tasks.length; i++) {
        let task = tasks[i];

        let matchesSearch =
            task.name.toLowerCase().includes(search) ||
            task.subject.toLowerCase().includes(search);

        let matchesType = type === "all" || task.type === type;
        let matchesStatus = status === "all" || task.status === status;

        if (matchesSearch && matchesType && matchesStatus) {
            found++;

            let item = document.createElement("div");
            item.className = "task-item";

            let info = document.createElement("div");
            info.className = "task-info";

            let name = document.createElement("h3");
            name.textContent = task.name;

            let subject = document.createElement("p");
            subject.textContent = "Subject: " + task.subject;

            let deadline = document.createElement("p");
            deadline.textContent = "Due: " +
                new Date(task.date + "T00:00:00").toLocaleDateString() +
                " at " + task.time;

            let badges = document.createElement("div");
            badges.className = "task-badges";

            let typeBadge = document.createElement("span");
            typeBadge.textContent = task.type;

            let priorityBadge = document.createElement("span");
            priorityBadge.textContent = task.priority;
            priorityBadge.className = "priority-" + task.priority.toLowerCase();

            let statusBadge = document.createElement("span");
            statusBadge.textContent = task.status;

            let difficultyBadge = document.createElement("span");
            difficultyBadge.textContent = task.difficulty || "Moderate";
            difficultyBadge.className = "difficulty-" +
                (task.difficulty || "Moderate").toLowerCase();

            badges.appendChild(typeBadge);
            badges.appendChild(priorityBadge);
            badges.appendChild(difficultyBadge);
            badges.appendChild(statusBadge);

            info.appendChild(name);
            info.appendChild(subject);
            info.appendChild(deadline);
            info.appendChild(badges);

            let actions = document.createElement("div");
            actions.className = "task-actions";

            // Complete button
            let completeButton = document.createElement("button");
            completeButton.className = "complete-btn";

            if (task.status === "Completed") {
                completeButton.innerHTML = '<i class="fas fa-rotate-left"></i>';
                completeButton.title = "Mark as pending";
            } else {
                completeButton.innerHTML = '<i class="fas fa-check"></i>';
                completeButton.title = "Mark as completed";
            }

            completeButton.addEventListener("click", function() {
                toggleTask(task.id);
            });

            // Edit button
            let editButton = document.createElement("button");
            editButton.className = "edit-btn";
            editButton.innerHTML = '<i class="fas fa-pen"></i>';

            editButton.addEventListener("click", function() {
                editTask(task.id);
            });

            // Delete button
            let deleteButton = document.createElement("button");
            deleteButton.className = "delete-btn";
            deleteButton.innerHTML = '<i class="fas fa-trash"></i>';

            deleteButton.addEventListener("click", function() {
                showDeleteModal(task.id);
            });

            actions.appendChild(completeButton);
            actions.appendChild(editButton);
            actions.appendChild(deleteButton);

            item.appendChild(info);
            item.appendChild(actions);

            taskList.appendChild(item);
        }
    }

    // Show message when no tasks are found
    if (found === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-folder-open"></i>
                <h3>No tasks found</h3>
                <p>Try adding a task or changing your filters.</p>
            </div>
        `;
    }
}


// COMPLETE OR UNDO TASK

function toggleTask(id) {
    let tasks = getTasks();

    for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id === id) {
            if (tasks[i].status === "Pending") {
                tasks[i].status = "Completed";
            } else {
                tasks[i].status = "Pending";
            }
        }
    }

    saveTasks(tasks);
    displayTasks();
}


// EDIT TASK

function editTask(id) {
    let tasks = getTasks();

    for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id === id) {
            document.getElementById("taskId").value = tasks[i].id;
            document.getElementById("taskName").value = tasks[i].name;
            document.getElementById("taskSubject").value = tasks[i].subject;
            document.getElementById("taskType").value = tasks[i].type;
            document.getElementById("taskDate").value = tasks[i].date;
            document.getElementById("taskTime").value = tasks[i].time;
            document.getElementById("taskPriority").value = tasks[i].priority;
            document.getElementById("taskDescription").value = tasks[i].description;
            document.getElementById("taskDifficulty").value = tasks[i].difficulty || "Moderate";

            document.getElementById("modalTitle").textContent = "Edit Task";

            taskModal.style.display = "flex";
        }
    }
}


// SHOW DELETE MODAL

function showDeleteModal(id) {
    selectedTaskId = id;
    deleteModal.classList.add("show");
}


// CLOSE DELETE MODAL

function closeDeleteModal() {
    selectedTaskId = "";
    deleteModal.classList.remove("show");
}

cancelDeleteBtn.addEventListener("click", closeDeleteModal);

deleteModal.addEventListener("click", function(event) {
    if (event.target === deleteModal) {
        closeDeleteModal();
    }
});

// DELETE TASK

confirmDeleteBtn.addEventListener("click", function() {
    if (selectedTaskId === "") {
        return;
    }

    let tasks = getTasks();
    let updatedTasks = [];

    for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id !== selectedTaskId) {
            updatedTasks.push(tasks[i]);
        }
    }

    saveTasks(updatedTasks);

    closeDeleteModal();
    displayTasks();

    // Show success message
    let successMessage = document.getElementById("successMessage");

    successMessage.classList.add("show");

    setTimeout(function() {
        successMessage.classList.remove("show");
    }, 3000);
});



// SEARCH AND FILTER

searchTask.addEventListener("input", displayTasks);
filterType.addEventListener("change", displayTasks);
filterStatus.addEventListener("change", displayTasks);


// DISPLAY TASKS WHEN PAGE LOADS

displayTasks();
