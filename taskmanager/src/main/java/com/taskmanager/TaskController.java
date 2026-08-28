package com.taskmanager;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/tasks")
@CrossOrigin
public class TaskController {

    private final TaskRepository taskRepository;


    public TaskController(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }


    // ============================
    // GET ALL TASKS
    // ============================

    @GetMapping
    public List<Task> getAllTasks() {

        return taskRepository.findAll();
    }


    // ============================
    // CREATE TASK
    // ============================

    @PostMapping
    public Task createTask(@RequestBody Task task) {

        return taskRepository.save(task);
    }


    // ============================
    // EDIT TASK
    // ============================

    @PutMapping("/{id}")
    public Task updateTask(
            @PathVariable Long id,
            @RequestBody Task updatedTask) {

        Task task = taskRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Task not found"));


        task.setTitle(
                updatedTask.getTitle()
        );


        task.setDescription(
                updatedTask.getDescription()
        );


        task.setDueDate(
                updatedTask.getDueDate()
        );


        task.setDueTime(
                updatedTask.getDueTime()
        );


        return taskRepository.save(task);
    }


    // ============================
    // COMPLETE TASK
    // ============================

    @PutMapping("/{id}/complete")
    public Task completeTask(
            @PathVariable Long id) {

        Task task = taskRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Task not found"));


        task.setCompleted(true);


        return taskRepository.save(task);
    }


    // ============================
    // DELETE TASK
    // ============================

    @DeleteMapping("/{id}")
    public void deleteTask(
            @PathVariable Long id) {

        taskRepository.deleteById(id);
    }
}