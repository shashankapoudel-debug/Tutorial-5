

console.log("tasks.js loaded");

const modal = document.getElementById("task-modal");
const modalBody = modal.querySelector(".modal-body");


// 1. SEARCH TASKS
const searchInput = document.getElementById("search");
const taskTableBody = document.querySelector("tbody");

if (searchInput) {

    searchInput.addEventListener("input", async function () {

        const searchValue = this.value;

        try {

            const response = await fetch(
                `/tasks?search=${encodeURIComponent(searchValue)}`,
                {
                    method: "GET",
                    headers: {
                        "Accept": "application/json",
                        "X-Requested-With": "XMLHttpRequest"
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const tasks = await response.json();

            // Clear existing table rows
            taskTableBody.innerHTML = "";

            // Show message if no tasks found
            if (tasks.length === 0) {

                taskTableBody.innerHTML = `
                    <tr>
                        <td colspan="4">
                            <div class="empty-state">
                                <h3>No tasks found</h3>
                                <p>Try another search keyword.</p>
                            </div>
                        </td>
                    </tr>
                `;

                return;
            }

            // Display matching tasks
            tasks.forEach(task => {

                const row = document.createElement("tr");

                row.dataset.taskId = task.id;

                const formattedStatus = task.status
                    .replace("_", " ")
                    .replace(/\b\w/g, char => char.toUpperCase());

                const dueDate = task.due_date
                    ? new Date(task.due_date + "T00:00:00")
                        .toLocaleDateString("en-US", {
                            month: "short",
                            day: "2-digit",
                            year: "numeric"
                        })
                    : "Not set";

                const titleCell = document.createElement("td");
                const strong = document.createElement("strong");
                strong.textContent = task.title;
                titleCell.appendChild(strong);

                const statusCell = document.createElement("td");
                const badge = document.createElement("span");

                badge.className = `badge badge-${task.status}`;
                badge.textContent = formattedStatus;

                statusCell.appendChild(badge);

                const dateCell = document.createElement("td");
                dateCell.textContent = dueDate;

                const actionCell = document.createElement("td");
                const actions = document.createElement("div");

                actions.className = "actions";

                const deleteButton = document.createElement("button");

                deleteButton.type = "button";
                deleteButton.className = "btn-danger";
                deleteButton.dataset.id = task.id;
                deleteButton.textContent = "Delete";

                deleteButton.addEventListener("click", function () {
                    openDeleteModal(this);
                });

                actions.appendChild(deleteButton);
                actionCell.appendChild(actions);

                row.append(
                    titleCell,
                    statusCell,
                    dateCell,
                    actionCell
                );

                taskTableBody.appendChild(row);

            });

        } catch (error) {

            console.error("Search error:", error);

        }

    });

}


// 2. OPEN DELETE CONFIRMATION MODAL

async function openDeleteModal(button) {

    const id = button.dataset.id;

    try {

        const response = await fetch(`/tasks/${id}/delete`, {
            headers: {
                "X-Requested-With": "XMLHttpRequest"
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        const html = await response.text();

        modalBody.innerHTML = html;
        modal.style.display = "block";

    } catch (error) {

        console.error("Error loading delete modal:", error);
        alert("Could not load delete confirmation.");

    }

}

// 3. CLOSE MODAL

function closeModal() {

    modal.style.display = "none";
    modalBody.innerHTML = "";

}

// 4. HANDLE MODAL CLICK EVENTS

modal.addEventListener("click", function (event) {

    if (
        event.target.classList.contains("modal-close") ||
        event.target.classList.contains("cancel-delete")
    ) {
        closeModal();
    }

    // Close when clicking outside modal content
    if (event.target === modal) {
        closeModal();
    }

});



// 5. HANDLE DELETE FORM SUBMISSION

modal.addEventListener("submit", async function (event) {

    if (event.target.id !== "delete-task-form") return;

    event.preventDefault();

    const form = event.target;
    const id = form.dataset.id;

    const button = form.querySelector('button[type="submit"]');

    button.disabled = true;
    button.textContent = "Deleting...";

    try {

        const csrfToken = form.querySelector(
            'input[name="_token"]'
        ).value;

        const response = await fetch(`/tasks/${id}`, {

            method: "DELETE",

            headers: {
                "X-CSRF-TOKEN": csrfToken,
                "Accept": "application/json",
                "X-Requested-With": "XMLHttpRequest"
            }

        });

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        // Remove task row from table
        const row = document.querySelector(
            `tr[data-task-id="${id}"]`
        );

        if (row) {
            row.remove();
        }

        closeModal();

    } catch (error) {

        console.error("Delete error:", error);
        alert("Failed to delete task.");

        button.disabled = false;
        button.textContent = "Confirm Delete";

    }

});
