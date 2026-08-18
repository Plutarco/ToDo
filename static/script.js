// Filter functionality
function applyFilter() {
    const filterValue = document.getElementById('filterInput').value;
    const url = new URL(window.location.href);
    if (filterValue) {
        url.searchParams.set('filter', filterValue);
    } else {
        url.searchParams.delete('filter');
    }
    window.location.href = url.toString();
}

function clearFilter() {
    const url = new URL(window.location.href);
    url.searchParams.delete('filter');
    window.location.href = url.toString();
}

// Allow filter on Enter key
document.getElementById('filterInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        applyFilter();
    }
});

// Toggle done status
async function toggleDone(id) {
    try {
        const response = await fetch(`/toggle/${id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const result = await response.json();
            const item = document.querySelector(`.todo-item[data-id="${id}"]`);
            if (item) {
                if (result.completed) {
                    item.classList.add('completed');
                } else {
                    item.classList.remove('completed');
                }
            }
        } else {
            alert('Failed to update task status');
            // Revert checkbox
            const checkbox = document.querySelector(`.todo-item[data-id="${id}"] .done-checkbox`);
            if (checkbox) checkbox.checked = !checkbox.checked;
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to update task status');
        // Revert checkbox
        const checkbox = document.querySelector(`.todo-item[data-id="${id}"] .done-checkbox`);
        if (checkbox) checkbox.checked = !checkbox.checked;
    }
}

// Delete functionality
async function deleteTodo(id) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    try {
        const response = await fetch(`/delete/${id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            // Remove the item from DOM
            const item = document.querySelector(`.todo-item[data-id="${id}"]`);
            if (item) {
                item.style.animation = 'fadeOut 0.3s ease';
                setTimeout(() => {
                    item.remove();
                    // Check if no todos left
                    const todoList = document.querySelector('.todo-list');
                    const items = todoList.querySelectorAll('.todo-item');
                    if (items.length === 0) {
                        todoList.innerHTML = '<p class="no-todos">No to-dos yet. Add one above!</p>';
                    }
                }, 300);
            }
        } else {
            alert('Failed to delete task');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to delete task');
    }
}

// Edit functionality
async function editTodo(id) {
    try {
        const response = await fetch(`/get/${id}`);
        if (response.ok) {
            const todo = await response.json();
            document.getElementById('editId').value = todo.id;
            document.getElementById('editTask').value = todo.task;
            document.getElementById('editComment').value = todo.comment;
            document.getElementById('editPriority').value = todo.priority;
            openModal();
        } else {
            alert('Failed to load task');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to load task');
    }
}

async function saveEdit() {
    const id = document.getElementById('editId').value;
    const task = document.getElementById('editTask').value.trim();
    const comment = document.getElementById('editComment').value.trim();
    const priority = document.getElementById('editPriority').value;

    if (!task) {
        alert('Task cannot be empty');
        return;
    }

    try {
        const response = await fetch(`/update/${id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ task, comment, priority })
        });

        if (response.ok) {
            const result = await response.json();
            // Update the DOM
            const item = document.querySelector(`.todo-item[data-id="${id}"]`);
            if (item) {
                item.querySelector('[data-field="task"]').textContent = result.todo.task;
                item.querySelector('[data-field="comment"]').textContent = result.todo.comment;
                item.querySelector('[data-field="priority"]').textContent = result.todo.priority;
            }
            closeModal();
        } else {
            alert('Failed to update task');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to update task');
    }
}

// Modal controls
function openModal() {
    document.getElementById('editModal').classList.add('active');
    document.getElementById('editTask').focus();
}

function closeModal() {
    document.getElementById('editModal').classList.remove('active');
}

// Close modal on escape key or clicking outside
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeModal();
    }
});

document.getElementById('editModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateX(0); }
        to { opacity: 0; transform: translateX(-20px); }
    }
`;
document.head.appendChild(style);
