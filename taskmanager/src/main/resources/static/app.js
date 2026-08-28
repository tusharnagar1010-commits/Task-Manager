const API_URL = "/tasks";

let tasks = [];
let editingTaskId = null;
let alarmedTasks = new Set();


// ============================
// LOAD TASKS
// ============================

async function loadTasks() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load tasks");
        }

        tasks = await response.json();

        renderTasks();

    } catch (error) {

        console.error(error);

        document.getElementById("taskList").innerHTML = `
            <div class="loading">
                Unable to load tasks.
            </div>
        `;
    }
}


// ============================
// DISPLAY TASKS
// ============================

function renderTasks() {

    const taskList =
        document.getElementById("taskList");

    const emptyState =
        document.getElementById("emptyState");

    const taskCount =
        document.getElementById("taskCount");

    const completedCount =
        document.getElementById("completedCount");


    const searchInput =
        document.getElementById("searchInput");

    const statusFilter =
        document.getElementById("statusFilter");

    const dueFilter =
        document.getElementById("dueFilter");


    const searchText =
        searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";


    let filteredTasks = tasks.filter(task => {

        // SEARCH

        const matchesSearch =
            !searchText ||
            (task.title || "")
                .toLowerCase()
                .includes(searchText) ||
            (task.description || "")
                .toLowerCase()
                .includes(searchText);


        // STATUS

        let matchesStatus = true;

        if (statusFilter) {

            if (statusFilter.value === "pending") {

                matchesStatus =
                    !task.completed;
            }

            if (statusFilter.value === "completed") {

                matchesStatus =
                    task.completed;
            }
        }


        // DUE FILTER

        let matchesDue = true;

        if (
            dueFilter &&
            dueFilter.value !== "all"
        ) {

            const due =
                getTaskDateTime(task);

            if (!due) {

                matchesDue = false;

            } else {

                const now = new Date();

                const today =
                    new Date();

                today.setHours(
                    0, 0, 0, 0
                );

                const tomorrow =
                    new Date(today);

                tomorrow.setDate(
                    tomorrow.getDate() + 1
                );


                if (
                    dueFilter.value === "today"
                ) {

                    matchesDue =
                        due >= today &&
                        due < tomorrow;
                }


                if (
                    dueFilter.value === "upcoming"
                ) {

                    matchesDue =
                        due > now;
                }


                if (
                    dueFilter.value === "overdue"
                ) {

                    matchesDue =
                        due < now &&
                        !task.completed;
                }
            }
        }


        return (
            matchesSearch &&
            matchesStatus &&
            matchesDue
        );
    });


    // ============================
    // COUNTERS
    // ============================

    taskCount.textContent =
        `${filteredTasks.length} ${
            filteredTasks.length === 1
                ? "task"
                : "tasks"
        }`;


    const completed =
        tasks.filter(
            task => task.completed
        ).length;


    completedCount.textContent =
        completed;


    // ============================
    // EMPTY
    // ============================

    if (tasks.length === 0) {

        taskList.innerHTML = "";

        emptyState.classList.remove(
            "hidden"
        );

        return;
    }


    emptyState.classList.add(
        "hidden"
    );


    if (filteredTasks.length === 0) {

        taskList.innerHTML = `
            <div class="loading">
                No matching tasks found.
            </div>
        `;

        return;
    }


    // ============================
    // TASK CARDS
    // ============================

    taskList.innerHTML =
        filteredTasks.map(
            (task, index) => {

                const completedClass =
                    task.completed
                        ? "completed"
                        : "";


                const statusClass =
                    task.completed
                        ? "done"
                        : "pending";


                const statusText =
                    task.completed
                        ? "COMPLETED"
                        : "PENDING";


                let dueHTML = "";


                if (task.dueDate) {

                    const date =
                        formatDate(
                            task.dueDate
                        );


                    const time =
                        task.dueTime
                            ? formatTime(
                                task.dueTime
                            )
                            : "";


                    const countdown =
                        getCountdownText(
                            task
                        );


                    dueHTML = `
                        <div class="task-due">

                            📅 ${date}

                            ${
                                time
                                    ? ` • ⏰ ${time}`
                                    : ""
                            }

                            ${
                                countdown
                                    ? `
                                        <span class="countdown">
                                            ${countdown}
                                        </span>
                                      `
                                    : ""
                            }

                        </div>
                    `;
                }


                return `

                    <article
                        class="task-card ${completedClass}">

                        <div class="task-top">

                            <div>

                                <div class="task-title">
                                    ${escapeHtml(
                                        task.title
                                    )}
                                </div>

                                <div class="task-description">

                                    ${escapeHtml(
                                        task.description ||
                                        "No description"
                                    )}

                                </div>

                                ${dueHTML}

                            </div>


                            <span
                                class="status ${statusClass}">

                                ${statusText}

                            </span>

                        </div>


                        <div class="task-footer">

                            <span class="task-id">

                                TASK #${index + 1}

                            </span>


                            <div class="task-actions">

                                ${
                                    task.completed
                                        ? ""
                                        : `
                                            <button
                                                class="action-button"
                                                onclick="completeTask(${task.id})">

                                                ✓ Complete

                                            </button>
                                          `
                                }


                                <button
                                    class="action-button"
                                    onclick="editTask(${task.id})">

                                    ✎ Edit

                                </button>


                                <button
                                    class="action-button delete-button"
                                    onclick="deleteTask(${task.id})">

                                    Delete

                                </button>

                            </div>

                        </div>

                    </article>

                `;
            }
        ).join("");
}


// ============================
// CREATE / EDIT
// ============================

document
    .getElementById("taskForm")
    .addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();


            const title =
                document
                    .getElementById("title")
                    .value
                    .trim();


            const description =
                document
                    .getElementById("description")
                    .value
                    .trim();


            const dueDate =
                document
                    .getElementById("dueDate")
                    .value;


            const dueTime =
                document
                    .getElementById("dueTime")
                    .value;


            if (!title) {
                return;
            }


            try {

                let response;


                // EDIT

                if (
                    editingTaskId !== null
                ) {

                    const oldTask =
                        tasks.find(
                            task =>
                                task.id ===
                                editingTaskId
                        );


                    response =
                        await fetch(
                            `${API_URL}/${editingTaskId}`,
                            {

                                method: "PUT",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body:
                                    JSON.stringify({

                                        title: title,

                                        description:
                                            description,

                                        dueDate:
                                            dueDate ||
                                            null,

                                        dueTime:
                                            dueTime ||
                                            null,

                                        completed:
                                            oldTask
                                                ? oldTask.completed
                                                : false
                                    })
                            }
                        );

                }


                // CREATE

                else {

                    response =
                        await fetch(
                            API_URL,
                            {

                                method: "POST",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body:
                                    JSON.stringify({

                                        title: title,

                                        description:
                                            description,

                                        dueDate:
                                            dueDate ||
                                            null,

                                        dueTime:
                                            dueTime ||
                                            null
                                    })
                            }
                        );
                }


                if (!response.ok) {

                    throw new Error(
                        "Task save failed"
                    );
                }


                document
                    .getElementById("taskForm")
                    .reset();


                editingTaskId = null;


                resetModal();


                closeModal();


                await loadTasks();


            } catch (error) {

                console.error(error);

                alert(
                    "Could not save task."
                );
            }

        }
    );


// ============================
// EDIT TASK
// ============================

function editTask(id) {

    const task =
        tasks.find(
            task => task.id === id
        );


    if (!task) {
        return;
    }


    editingTaskId = id;


    document
        .getElementById("title")
        .value =
            task.title || "";


    document
        .getElementById("description")
        .value =
            task.description || "";


    document
        .getElementById("dueDate")
        .value =
            task.dueDate || "";


    document
        .getElementById("dueTime")
        .value =
            task.dueTime || "";


    document
        .getElementById("modalEyebrow")
        .textContent =
            "EDIT TASK";


    document
        .getElementById("modalTitle")
        .textContent =
            "Edit task";


    document
        .getElementById("submitTaskButton")
        .textContent =
            "Save Changes";


    openModal();
}


// ============================
// COMPLETE
// ============================

async function completeTask(id) {

    try {

        const response =
            await fetch(
                `${API_URL}/${id}/complete`,
                {
                    method: "PUT"
                }
            );


        if (!response.ok) {

            throw new Error(
                "Complete failed"
            );
        }


        await loadTasks();


    } catch (error) {

        console.error(error);

        alert(
            "Could not mark task as completed."
        );
    }
}


// ============================
// DELETE
// ============================

async function deleteTask(id) {

    if (
        !confirm(
            "Delete this task?"
        )
    ) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/${id}`,
                {
                    method: "DELETE"
                }
            );


        if (!response.ok) {

            throw new Error(
                "Delete failed"
            );
        }


        await loadTasks();


    } catch (error) {

        console.error(error);

        alert(
            "Could not delete task."
        );
    }
}


// ============================
// MODAL
// ============================

function openModal() {

    document
        .getElementById("modal")
        .classList
        .remove("hidden");


    document
        .getElementById("title")
        .focus();
}


function closeModal() {

    document
        .getElementById("modal")
        .classList
        .add("hidden");


    editingTaskId = null;

    resetModal();
}


function resetModal() {

    document
        .getElementById("modalEyebrow")
        .textContent =
            "NEW TASK";


    document
        .getElementById("modalTitle")
        .textContent =
            "Create a task";


    document
        .getElementById("submitTaskButton")
        .textContent =
            "Create Task";
}


document
    .getElementById("modal")
    .addEventListener(
        "click",
        function(event) {

            if (
                event.target === this
            ) {

                closeModal();
            }

        }
    );


// ============================
// SEARCH
// ============================

const searchInput =
    document.getElementById(
        "searchInput"
    );


if (searchInput) {

    searchInput.addEventListener(
        "input",
        renderTasks
    );
}


// ============================
// STATUS FILTER
// ============================

const statusFilter =
    document.getElementById(
        "statusFilter"
    );


if (statusFilter) {

    statusFilter.addEventListener(
        "change",
        renderTasks
    );
}


// ============================
// DUE FILTER
// ============================

const dueFilter =
    document.getElementById(
        "dueFilter"
    );


if (dueFilter) {

    dueFilter.addEventListener(
        "change",
        renderTasks
    );
}


// ============================
// DATE + TIME
// ============================

function getTaskDateTime(task) {

    if (!task.dueDate) {
        return null;
    }


    const time =
        task.dueTime || "23:59:59";


    return new Date(
        `${task.dueDate}T${time}`
    );
}


// ============================
// FORMAT DATE
// ============================

function formatDate(dateString) {

    if (!dateString) {
        return "";
    }


    const date =
        new Date(
            dateString +
            "T00:00:00"
        );


    return date.toLocaleDateString(
        undefined,
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}


// ============================
// FORMAT TIME
// ============================

function formatTime(timeString) {

    if (!timeString) {
        return "";
    }


    const parts =
        timeString.split(":");


    const hours =
        Number(parts[0]);


    const minutes =
        Number(parts[1]);


    const date =
        new Date();


    date.setHours(
        hours,
        minutes,
        0,
        0
    );


    return date.toLocaleTimeString(
        undefined,
        {
            hour: "numeric",
            minute: "2-digit"
        }
    );
}


// ============================
// COUNTDOWN
// ============================

function getCountdownText(task) {

    if (
        !task.dueDate ||
        task.completed
    ) {

        return "";
    }


    const due =
        getTaskDateTime(task);


    if (!due) {
        return "";
    }


    const now =
        new Date();


    const difference =
        due.getTime() -
        now.getTime();


    // TIME IS UP

    if (difference <= 0) {

        triggerAlarm(task);

        return "🔔 TIME'S UP!";
    }


    const totalSeconds =
        Math.floor(
            difference / 1000
        );


    const days =
        Math.floor(
            totalSeconds / 86400
        );


    const hours =
        Math.floor(
            (totalSeconds % 86400) /
            3600
        );


    const minutes =
        Math.floor(
            (totalSeconds % 3600) /
            60
        );


    const seconds =
        totalSeconds % 60;


    const paddedSeconds =
        String(seconds)
            .padStart(2, "0");


    if (days > 0) {

        return `⏳ ${days}d ${hours}h`;
    }


    if (hours > 0) {

        return `⏳ ${hours}h ${minutes}m`;
    }


    return `⏳ ${minutes}m ${paddedSeconds}s`;
}


// ============================
// ALARM
// ============================

function triggerAlarm(task) {

    if (
        alarmedTasks.has(task.id)
    ) {

        return;
    }


    alarmedTasks.add(task.id);


    try {

        const AudioContext =
            window.AudioContext ||
            window.webkitAudioContext;


        if (!AudioContext) {

            alert(
                `🔔 TIME'S UP!\n\n${task.title}`
            );

            return;
        }


        const audioContext =
            new AudioContext();


        const oscillator =
            audioContext.createOscillator();


        const gain =
            audioContext.createGain();


        oscillator.connect(gain);

        gain.connect(
            audioContext.destination
        );


        oscillator.type =
            "sine";


        oscillator.frequency.value =
            880;


        gain.gain.value =
            0.3;


        oscillator.start();


        setTimeout(
            () => {

                oscillator.stop();

                audioContext.close();

            },
            1500
        );


        alert(
            `🔔 TIME'S UP!\n\n${task.title}`
        );


    } catch (error) {

        console.error(
            "Alarm error:",
            error
        );

        alert(
            `🔔 TIME'S UP!\n\n${task.title}`
        );
    }
}


// ============================
// UPDATE EVERY SECOND
// ============================

setInterval(
    function() {

        if (tasks.length > 0) {

            renderTasks();
        }

    },
    1000
);


// ============================
// SECURITY
// ============================

function escapeHtml(value) {

    const div =
        document.createElement(
            "div"
        );


    div.textContent =
        value ?? "";


    return div.innerHTML;
}


// ============================
// START
// ============================

loadTasks();