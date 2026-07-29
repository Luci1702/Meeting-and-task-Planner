package com.meetingtaskpanner_backend.controller;

import com.meetingtaskpanner_backend.dto.ApiResponse;
import com.meetingtaskpanner_backend.dto.PagedResponseDTO;
import com.meetingtaskpanner_backend.dto.TaskDTO;
import com.meetingtaskpanner_backend.service.TaskService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
@Tag(name = "Task Management", description = "Endpoints for creating, updating, and managing tasks/directives")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping("/meeting/{meetingId}")
    @PreAuthorize("hasRole('ORGANIZER')")
    @Operation(summary = "Create a new task", description = "Create a new task associated with a specific meeting")
    public ResponseEntity<TaskDTO> createTask(@PathVariable Long meetingId, @RequestBody TaskDTO request) {
        return ResponseEntity.ok(taskService.createTask(meetingId, request));
    }

    @GetMapping("/meeting/{meetingId}")
    @Operation(summary = "Get tasks by meeting", description = "Fetch a paginated list of tasks associated with a specific meeting")
    public ResponseEntity<ApiResponse<PagedResponseDTO<TaskDTO>>> getTasksByMeeting(
            @PathVariable Long meetingId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                "Meeting tasks fetched successfully",
                taskService.getTasksByMeeting(meetingId, page, size)
        ));
    }

    @GetMapping
    @Operation(summary = "Get all tasks", description = "Fetch a paginated list of all tasks with optional filters")
    public ResponseEntity<ApiResponse<PagedResponseDTO<TaskDTO>>> getAllTasks(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) List<String> status,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Boolean overdue,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                "Tasks fetched successfully",
                taskService.getAllTasks(search, status, department, overdue, page, size)
        ));
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Get tasks by user", description = "Fetch a paginated list of tasks assigned to a specific user")
    public ResponseEntity<ApiResponse<PagedResponseDTO<TaskDTO>>> getTasksByUser(
            @PathVariable Long userId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) List<String> status,
            @RequestParam(required = false) Boolean overdue,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                "User tasks fetched successfully",
                taskService.getTasksByUser(userId, search, status, overdue, page, size)
        ));
    }

    @GetMapping("/{taskId}")
    @Operation(summary = "Get task by ID", description = "Retrieve full details of a specific task")
    public ResponseEntity<TaskDTO> getTaskById(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskService.getTaskById(taskId));
    }

    @PatchMapping("/{taskId}/status")
    @Operation(summary = "Update task status", description = "Update the status (e.g., PENDING, COMPLETED) of a task")
    public ResponseEntity<TaskDTO> updateTaskStatus(@PathVariable Long taskId, @RequestParam String status) {
        return ResponseEntity.ok(taskService.updateTaskStatus(taskId, status));
    }

    @PatchMapping("/{taskId}/progress")
    @Operation(summary = "Update task progress", description = "Update progress details or notes for a task")
    public ResponseEntity<TaskDTO> updateTaskProgress(@PathVariable Long taskId, @RequestBody TaskDTO request) {
        return ResponseEntity.ok(taskService.updateTaskProgress(taskId, request));
    }

    @GetMapping("/incomplete/{department}")
    @Operation(summary = "Get incomplete tasks by department", description = "Fetch all pending/in-progress tasks for a specific department")
    public ResponseEntity<ApiResponse<PagedResponseDTO<TaskDTO>>> getIncompleteTasksByDepartment(
            @PathVariable String department,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                "Incomplete tasks fetched successfully",
                taskService.getIncompleteTasksByDepartment(department, page, size)
        ));
    }

    @PostMapping("/{taskId}/handover")
    @PreAuthorize("hasRole('ORGANIZER')")
    @Operation(summary = "Handover task", description = "Transfer a task from one user to another")
    public ResponseEntity<TaskDTO> handoverTask(@PathVariable Long taskId, @RequestParam Long newUserId) {
        return ResponseEntity.ok(taskService.handoverTask(taskId, newUserId));
    }

    @PostMapping("/meeting/{meetingId}/carry-forward")
    @PreAuthorize("hasRole('ORGANIZER')")
    @Operation(summary = "Carry forward tasks", description = "Carry forward incomplete tasks from a previous meeting to a new one")
    public ResponseEntity<List<TaskDTO>> carryForwardTasks(@PathVariable Long meetingId, @RequestBody Map<String, List<Long>> request) {
        return ResponseEntity.ok(taskService.carryForwardTasks(meetingId, request.get("taskIds")));
    }

    @DeleteMapping("/{taskId}")
    @PreAuthorize("hasRole('ORGANIZER')")
    @Operation(summary = "Delete task", description = "Remove a task from the system")
    public ResponseEntity<Void> deleteTask(@PathVariable Long taskId) {
        taskService.deleteTask(taskId);
        return ResponseEntity.noContent().build();
    }
}
