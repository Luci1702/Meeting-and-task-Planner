package com.meetingtaskpanner_backend.service;

import com.meetingtaskpanner_backend.dto.PagedResponseDTO;
import com.meetingtaskpanner_backend.dto.TaskDTO;
import com.meetingtaskpanner_backend.dto.UserSummaryDTO;
import com.meetingtaskpanner_backend.entity.*;
import com.meetingtaskpanner_backend.repository.*;
import com.meetingtaskpanner_backend.util.PageMapper;
import com.meetingtaskpanner_backend.util.PaginationUtils;
import com.meetingtaskpanner_backend.util.SecurityUtils;
import com.meetingtaskpanner_backend.exception.MeetingValidationException;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final TaskAssignedUserRepository taskAssignedUserRepository;
    private final MeetingNoteRepository meetingNoteRepository;
    private final UserLogService userLogService;
    private final SecurityUtils securityUtils;

    public TaskService(TaskRepository taskRepository, 
                       MeetingRepository meetingRepository,
                       UserRepository userRepository, 
                       EmployeeRepository employeeRepository,
                       TaskAssignedUserRepository taskAssignedUserRepository,
                       MeetingNoteRepository meetingNoteRepository,
                       UserLogService userLogService,
                       SecurityUtils securityUtils) {
        this.taskRepository = taskRepository;
        this.meetingRepository = meetingRepository;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.taskAssignedUserRepository = taskAssignedUserRepository;
        this.meetingNoteRepository = meetingNoteRepository;
        this.userLogService = userLogService;
        this.securityUtils = securityUtils;
    }

    @Transactional
    public TaskDTO createTask(Long meetingId, TaskDTO request) {
        Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new RuntimeException("Meeting not found with id: " + meetingId));

        // Ownership check: Only the organizer who created the meeting or a Collector can add tasks
        Long currentUserId = securityUtils.getCurrentUserId();
        if (!securityUtils.isCollector() && !meeting.getUserId().equals(currentUserId)) {
            throw new AccessDeniedException("Unauthorized: You are not the organizer of this meeting");
        }

        if (meeting.getStatus() != MeetingStatus.ONGOING) {
            throw new MeetingValidationException("Tasks can be assigned only after the meeting has started.");
        }

        Task task = new Task();
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        
        if (request.getPriority() != null) {
            String priorityStr = request.getPriority().toUpperCase().replace(" ", "_");
            task.setPriority(TaskPriority.valueOf(priorityStr));
        } else {
            task.setPriority(TaskPriority.MEDIUM);
        }
        
        task.setDeadline(request.getDeadline());
        task.setDepartment(meeting.getDepartmentName());
        task.setStatus(TaskStatus.PENDING);
        task.setProgress(0);
        task.setMeetingId(meetingId);
        task.setNoteId(request.getNoteId());

        Task savedTask = taskRepository.save(task);

        // Handle both assignedUsers (DTOs) and assignedUserIds (Longs)
        List<Long> userIdsToAssign = new ArrayList<>();
        if (request.getAssignedUserIds() != null && !request.getAssignedUserIds().isEmpty()) {
            userIdsToAssign.addAll(request.getAssignedUserIds());
        } else if (request.getAssignedUsers() != null && !request.getAssignedUsers().isEmpty()) {
            userIdsToAssign.addAll(request.getAssignedUsers().stream().map(UserSummaryDTO::getId).collect(Collectors.toList()));
        }

        if (!userIdsToAssign.isEmpty()) {
            for (Long userId : userIdsToAssign) {
                TaskAssignedUser assignment = new TaskAssignedUser();
                assignment.setTaskId(savedTask.getId());
                assignment.setUserId(userId);
                assignment.setStatus(TaskStatus.PENDING);
                assignment.setProgress(0);
                taskAssignedUserRepository.save(assignment);
            }
        }

        logTaskAction("CREATE_TASK", savedTask);
        return mapToDTO(savedTask);
    }

    public List<TaskDTO> getTasksByMeeting(Long meetingId) {
        return taskRepository.findByMeetingId(meetingId).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public PagedResponseDTO<TaskDTO> getTasksByMeeting(Long meetingId, int page, int size) {
        org.springframework.data.domain.Pageable pageable = PaginationUtils.createPageable(page, size, "updatedAt", Sort.Direction.DESC);
        return PageMapper.toPagedResponse(taskRepository.findByMeetingId(meetingId, pageable)
                .map(this::mapToDTO));
    }

    public PagedResponseDTO<TaskDTO> getTasksByUser(Long userId, String search, List<String> status, Boolean overdue, int page, int size) {
        // Ownership Check: User can only see their own tasks unless they are Organizer/Collector
        Long currentUserId = securityUtils.getCurrentUserId();
        if (!securityUtils.isAdminOrCollector() && !userId.equals(currentUserId)) {
            throw new AccessDeniedException("Unauthorized: You can only view your own tasks");
        }

        org.springframework.data.domain.Pageable pageable = PaginationUtils.createPageable(page, size, "updatedAt", Sort.Direction.DESC);
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        
        List<TaskStatus> taskStatus = null;
        if (status != null && !status.isEmpty()) {
            taskStatus = status.stream()
                    .filter(s -> s != null && !s.isEmpty() && !s.equalsIgnoreCase("ALL"))
                    .map(s -> TaskStatus.valueOf(s.toUpperCase().replace(" ", "_")))
                    .collect(Collectors.toList());
            if (taskStatus.isEmpty()) taskStatus = null;
        }

        if (Boolean.TRUE.equals(overdue)) {
            List<TaskStatus> inactiveStatuses = Arrays.asList(TaskStatus.COMPLETED, TaskStatus.CLOSED);
            return PageMapper.toPagedResponse(taskRepository.findOverdueByUserIdWithFilters(userId, normalizedSearch, inactiveStatuses, LocalDate.now(), pageable)
                    .map(this::mapToDTO));
        }

        if (taskStatus == null || taskStatus.isEmpty()) {
            return PageMapper.toPagedResponse(taskRepository.findByUserIdWithoutStatusFilters(userId, normalizedSearch, pageable)
                    .map(this::mapToDTO));
        }

        return PageMapper.toPagedResponse(taskRepository.findByUserIdWithStatusFilters(userId, normalizedSearch, taskStatus, pageable)
                .map(this::mapToDTO));
    }

    @Transactional
    public TaskDTO updateTaskStatus(Long taskId, String status) {
        Long currentUserId = securityUtils.getCurrentUserId();
        if (currentUserId == null) {
            throw new AccessDeniedException("Unauthorized: No logged in user found");
        }

        // Check if assigned to this user
        TaskAssignedUser assignment = taskAssignedUserRepository.findByTaskIdAndUserId(taskId, currentUserId)
                .orElseThrow(() -> new AccessDeniedException("Unauthorized: You are not assigned to this task"));

        String statusStr = status.toUpperCase().replace(" ", "_");
        TaskStatus newStatus = TaskStatus.valueOf(statusStr);
        assignment.setStatus(newStatus);
        
        if (newStatus == TaskStatus.COMPLETED) {
            assignment.setProgress(100);
        }
        
        taskAssignedUserRepository.save(assignment);
        updateAggregateTaskStatus(taskId);
        
        Task task = taskRepository.findById(taskId).orElseThrow();
        logTaskAction("UPDATE_TASK_STATUS", task, "User specific status update to " + newStatus);
        return mapToDTO(task);
    }

    @Transactional
    public TaskDTO updateTaskProgress(Long taskId, TaskDTO request) {
        Long currentUserId = securityUtils.getCurrentUserId();
        if (currentUserId == null) {
            throw new AccessDeniedException("Unauthorized: No logged in user found");
        }

        TaskAssignedUser assignment = taskAssignedUserRepository.findByTaskIdAndUserId(taskId, currentUserId)
                .orElseThrow(() -> new AccessDeniedException("Unauthorized: You are not assigned to this task"));

        if (request.getProgress() != null) {
            assignment.setProgress(request.getProgress());
            if (request.getProgress() >= 100) {
                assignment.setStatus(TaskStatus.COMPLETED);
            } else if (request.getProgress() > 0 && assignment.getStatus() == TaskStatus.PENDING) {
                assignment.setStatus(TaskStatus.IN_PROGRESS);
            }
        }

        if (request.getStatus() != null) {
            assignment.setStatus(TaskStatus.valueOf(request.getStatus().toUpperCase().replace(" ", "_")));
        }

        if (request.getProgressNotes() != null) {
            assignment.setProgressNotes(request.getProgressNotes());
        }

        taskAssignedUserRepository.save(assignment);
        updateAggregateTaskStatus(taskId);

        Task task = taskRepository.findById(taskId).orElseThrow();
        logTaskAction("UPDATE_TASK_PROGRESS", task, "User specific progress update");
        return mapToDTO(task);
    }

    private void updateAggregateTaskStatus(Long taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        
        List<TaskAssignedUser> assignments = taskAssignedUserRepository.findByTaskId(taskId);
        if (assignments.isEmpty()) return;

        int totalMembers = assignments.size();
        long completedCount = assignments.stream().filter(a -> a.getStatus() == TaskStatus.COMPLETED).count();
        long pendingCount = assignments.stream().filter(a -> a.getStatus() == TaskStatus.PENDING).count();

        if (completedCount == totalMembers) {
            task.setStatus(TaskStatus.COMPLETED);
            task.setProgress(100);
        } else if (pendingCount == totalMembers) {
            task.setStatus(TaskStatus.PENDING);
            task.setProgress(0);
        } else {
            // Mixed State: At least one is done, or some are in progress
            task.setStatus(TaskStatus.IN_PROGRESS);
            // Progress = percentage of members who have finished
            int completionRatio = (int) ((completedCount * 100) / totalMembers);
            
            // If no one is fully completed but some have started, show a minimum progress 
            // based on the average of their individual progress components
            if (completionRatio == 0 && assignments.stream().anyMatch(a -> a.getStatus() == TaskStatus.IN_PROGRESS)) {
                double avgProgress = assignments.stream()
                        .mapToInt(TaskAssignedUser::getProgress)
                        .average()
                        .orElse(0.0);
                task.setProgress(Math.max(5, (int) avgProgress));
            } else {
                task.setProgress(completionRatio);
            }
        }

        taskRepository.save(task);
    }

    @Transactional
    public TaskDTO handoverTask(Long taskId, Long newUserId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));

        // Ownership Check: Only the organizer of the meeting or Collector can handover
        Meeting meeting = meetingRepository.findById(task.getMeetingId()).orElseThrow();
        Long currentUserId = securityUtils.getCurrentUserId();
        if (!securityUtils.isCollector() && !meeting.getUserId().equals(currentUserId)) {
            throw new AccessDeniedException("Unauthorized: You are not the organizer of the meeting associated with this task");
        }

        User newUser = userRepository.findById(newUserId)
                .orElseThrow(() -> new IllegalArgumentException("Target user not found"));

        Employee newEmployee = employeeRepository.findByUserId(newUserId)
                .orElseThrow(() -> new IllegalArgumentException("Target user is not a registered employee"));

        // Security Check: Same Department
        String employeeDepartment = newEmployee.getDepartmentName();
        if (task.getDepartment() == null || employeeDepartment == null || !task.getDepartment().equalsIgnoreCase(employeeDepartment)) {
            throw new IllegalArgumentException("Cannot handover task to an employee from a different department");
        }

        // Get current assignments to log who is being replaced
        List<TaskAssignedUser> currentAssignments = taskAssignedUserRepository.findByTaskId(taskId);
        String oldAssignees = currentAssignments.stream()
                .map(a -> userRepository.findById(a.getUserId()).map(User::getName).orElse("Unknown"))
                .collect(Collectors.joining(", "));

        // Perform handover: Delete old assignments and create new one
        taskAssignedUserRepository.deleteByTaskId(taskId);
        
        TaskAssignedUser newAssignment = new TaskAssignedUser();
        newAssignment.setTaskId(taskId);
        newAssignment.setUserId(newUserId);
        newAssignment.setStatus(TaskStatus.PENDING);
        newAssignment.setProgress(0);
        taskAssignedUserRepository.save(newAssignment);

        // Reset aggregate task state
        task.setStatus(TaskStatus.PENDING);
        task.setProgress(0);
        task.setProgressNotes(null); // Clear overall notes if any
        
        Task savedTask = taskRepository.save(task);

        logTaskAction("HANDOVER_TASK", savedTask, String.format("Handed over from [%s] to [%s]", oldAssignees, newUser.getName()));
        
        return mapToDTO(savedTask);
    }

    public List<TaskDTO> getIncompleteTasksByDepartment(String department) {
        List<Meeting> deptMeetings = meetingRepository.findAll().stream()
                .filter(meeting -> meeting.getDepartmentName() != null && meeting.getDepartmentName().equalsIgnoreCase(department))
                .collect(Collectors.toList());

        List<Long> meetingIds = deptMeetings.stream().map(Meeting::getId).collect(Collectors.toList());

        return taskRepository.findByMeetingIdIn(meetingIds).stream()
                .filter(t -> t.getStatus() != TaskStatus.COMPLETED && t.getStatus() != TaskStatus.CLOSED)
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public PagedResponseDTO<TaskDTO> getIncompleteTasksByDepartment(String department, int page, int size) {
        org.springframework.data.domain.Pageable pageable = PaginationUtils.createPageable(page, size, "deadline", Sort.Direction.ASC);
        return PageMapper.toPagedResponse(taskRepository.findIncompleteByDepartment(
                department,
                List.of(TaskStatus.COMPLETED, TaskStatus.CLOSED),
                pageable
        ).map(this::mapToDTO));
    }

    @Transactional
    public List<TaskDTO> carryForwardTasks(Long meetingId, List<Long> taskIds) {
        if (taskIds == null || taskIds.isEmpty()) {
            return new ArrayList<>();
        }

        Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new IllegalArgumentException("Meeting not found"));

        // Ownership Check
        Long currentUserId = securityUtils.getCurrentUserId();
        if (!securityUtils.isCollector() && !meeting.getUserId().equals(currentUserId)) {
            throw new AccessDeniedException("Unauthorized: You are not the organizer of this meeting");
        }

        List<Long> uniqueTaskIds = taskIds.stream()
                .filter(id -> id != null)
                .distinct()
                .collect(Collectors.toList());

        List<Task> oldTasks = taskRepository.findAllById(uniqueTaskIds);
        List<Task> newTasks = new ArrayList<>();

        for (Task oldTask : oldTasks) {
            Task newTask = new Task();
            newTask.setTitle(oldTask.getTitle());
            newTask.setDescription(oldTask.getDescription());
            newTask.setPriority(oldTask.getPriority());
            newTask.setDeadline(oldTask.getDeadline());
            newTask.setDepartment(oldTask.getDepartment());
            newTask.setStatus(TaskStatus.PENDING);
            newTask.setProgress(0);
            newTask.setMeetingId(meetingId);
            
            Task savedNewTask = taskRepository.save(newTask);
            newTasks.add(savedNewTask);

            // Carry forward assignments with default status
            List<TaskAssignedUser> oldAssignments = taskAssignedUserRepository.findByTaskId(oldTask.getId());
            for (TaskAssignedUser oldAssign : oldAssignments) {
                TaskAssignedUser newAssign = new TaskAssignedUser();
                newAssign.setTaskId(savedNewTask.getId());
                newAssign.setUserId(oldAssign.getUserId());
                newAssign.setStatus(TaskStatus.PENDING);
                newAssign.setProgress(0);
                taskAssignedUserRepository.save(newAssign);
            }

            // Mark old task as closed
            oldTask.setStatus(TaskStatus.CLOSED);
            taskRepository.save(oldTask);
            logTaskAction("CARRY_FORWARD_TASK_SOURCE", oldTask);
            logTaskAction("CARRY_FORWARD_TASK_DEST", savedNewTask);
        }

        return newTasks.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    public TaskDTO getTaskById(Long taskId) {
        return taskRepository.findById(taskId)
                .map(this::mapToDTO)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
    }

    public PagedResponseDTO<TaskDTO> getAllTasks(String search, List<String> status, String department, Boolean overdue, int page, int size) {
        org.springframework.data.domain.Pageable pageable = PaginationUtils.createPageable(page, size, "updatedAt", Sort.Direction.DESC);
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        String normalizedDepartment = (department != null && !department.isBlank() && !department.equalsIgnoreCase("ALL"))
                ? department.trim()
                : null;
        
        List<TaskStatus> taskStatus = null;
        if (status != null && !status.isEmpty()) {
            taskStatus = status.stream()
                    .filter(s -> s != null && !s.isEmpty() && !s.equalsIgnoreCase("ALL"))
                    .map(s -> TaskStatus.valueOf(s.toUpperCase().replace(" ", "_")))
                    .collect(Collectors.toList());
            if (taskStatus.isEmpty()) taskStatus = null;
        }

        if (Boolean.TRUE.equals(overdue)) {
            List<TaskStatus> inactiveStatuses = Arrays.asList(TaskStatus.COMPLETED, TaskStatus.CLOSED);
            return PageMapper.toPagedResponse(taskRepository.findOverdueWithFilters(normalizedSearch, inactiveStatuses, LocalDate.now(), normalizedDepartment, pageable)
                    .map(this::mapToDTO));
        }

        if (taskStatus == null || taskStatus.isEmpty()) {
            return PageMapper.toPagedResponse(taskRepository.findAllWithoutStatusFilters(normalizedSearch, normalizedDepartment, pageable)
                    .map(this::mapToDTO));
        }

        return PageMapper.toPagedResponse(taskRepository.findAllWithStatusFilters(normalizedSearch, taskStatus, normalizedDepartment, pageable)
                .map(this::mapToDTO));
    }

    @Transactional
    public void deleteTask(Long taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));

        // Ownership Check
        Meeting meeting = meetingRepository.findById(task.getMeetingId()).orElseThrow();
        Long currentUserId = securityUtils.getCurrentUserId();
        if (!securityUtils.isCollector() && !meeting.getUserId().equals(currentUserId)) {
            throw new AccessDeniedException("Unauthorized: You are not the organizer of the meeting associated with this task");
        }

        taskAssignedUserRepository.deleteByTaskId(taskId);
        taskRepository.deleteById(taskId);
    }

    private TaskDTO mapToDTO(Task task) {
        TaskDTO dto = new TaskDTO();
        dto.setId(task.getId());
        dto.setTitle(task.getTitle());
        dto.setDescription(task.getDescription());
        dto.setPriority(task.getPriority().name());
        dto.setDeadline(task.getDeadline());
        dto.setDepartment(task.getDepartment());
        dto.setStatus(task.getStatus().name());
        dto.setProgress(task.getProgress());
        dto.setProgressNotes(task.getProgressNotes());
        dto.setMeetingId(task.getMeetingId());
        dto.setNoteId(task.getNoteId());
        dto.setCreatedAt(task.getCreatedAt());
        dto.setUpdatedAt(task.getUpdatedAt());

        if (task.getMeetingId() != null) {
            meetingRepository.findById(task.getMeetingId())
                    .ifPresent(m -> dto.setMeetingTitle(m.getTitle()));
        }

        // Optimized user fetching to avoid N+1 problem
        List<TaskAssignedUser> assignments = taskAssignedUserRepository.findByTaskId(task.getId());
        List<Long> userIds = assignments.stream().map(TaskAssignedUser::getUserId).collect(Collectors.toList());
        
        java.util.Map<Long, User> userMap = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, u -> u));

        List<UserSummaryDTO> assignedUsers = assignments.stream()
                .map(a -> {
                    User u = userMap.get(a.getUserId());
                    if (u != null) {
                        UserSummaryDTO summary = new UserSummaryDTO(u.getId(), u.getName(), u.getEmail());
                        summary.setStatus(a.getStatus().name());
                        summary.setProgress(a.getProgress());
                        summary.setProgressNotes(a.getProgressNotes());
                        summary.setUpdatedAt(a.getUpdatedAt());
                        return summary;
                    }
                    return new UserSummaryDTO(a.getUserId(), "Unknown", "");
                })
                .collect(Collectors.toList());

        // Apply filtering for Employee role
        if (securityUtils.isEmployee() && !securityUtils.isAdminOrCollector()) {
            Long currentUserId = securityUtils.getCurrentUserId();
            List<UserSummaryDTO> filteredUsers = assignedUsers.stream()
                    .filter(u -> u.getId().equals(currentUserId))
                    .collect(Collectors.toList());
            dto.setAssignedUsers(filteredUsers);
        } else {
            dto.setAssignedUsers(assignedUsers);
        }
        
        return dto;
    }

    private void logTaskAction(String action, Task task) {
        logTaskAction(action, task, null);
    }

    private void logTaskAction(String action, Task task, String customDetail) {
        Long currentUserId = securityUtils.getCurrentUserId();
        if (currentUserId == null) {
            return;
        }

        String detail = String.format(
                "Task ID: %d | Title: %s | Status: %s",
                task.getId(),
                task.getTitle(),
                task.getStatus().name()
        );

        if (customDetail != null && !customDetail.isBlank()) {
            detail += " | " + customDetail;
        }

        userLogService.logAction(currentUserId, action, detail);
    }

    private Long getCurrentUserId() {
        return securityUtils.getCurrentUserId();
    }
}
