package com.meetingtaskpanner_backend.security;

import com.meetingtaskpanner_backend.entity.*;
import com.meetingtaskpanner_backend.repository.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service("meetingSecurityService")
public class MeetingSecurityService {

    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final MeetingParticipantRepository meetingParticipantRepository;
    private final AttachmentRepository attachmentRepository;
    private final TaskRepository taskRepository;

    public MeetingSecurityService(MeetingRepository meetingRepository, 
                                  UserRepository userRepository, 
                                  EmployeeRepository employeeRepository,
                                  MeetingParticipantRepository meetingParticipantRepository,
                                  AttachmentRepository attachmentRepository,
                                  TaskRepository taskRepository) {
        this.meetingRepository = meetingRepository;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.meetingParticipantRepository = meetingParticipantRepository;
        this.attachmentRepository = attachmentRepository;
        this.taskRepository = taskRepository;
    }

    public boolean hasMeetingAccess(Long meetingId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }

        String email = authentication.getName();
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return false;
        }

        // ORGANIZER and COLLECTOR roles have full access to all meetings
        if (user.getRole() == Role.ORGANIZER || user.getRole() == Role.COLLECTOR) {
            return true;
        }

        Optional<Meeting> meetingOpt = meetingRepository.findById(meetingId);
        if (meetingOpt.isEmpty()) {
            return true; // Let the controller handle 404
        }

        Meeting meeting = meetingOpt.get();

        // Check if meeting belongs to the user's department
        Optional<Employee> employeeOpt = employeeRepository.findByUserId(user.getId());
        String employeeDepartment = employeeOpt.map(Employee::getDepartmentName).orElse(null);
        String meetingDepartment = meeting.getDepartmentName();
        if (employeeDepartment != null && meetingDepartment != null && employeeDepartment.equalsIgnoreCase(meetingDepartment)) {
            return true;
        }

        // Check if the user is a participant in the meeting
        boolean isParticipant = meetingParticipantRepository.findByMeetingId(meetingId).stream()
                .anyMatch(p -> p.getUserId().equals(user.getId()));
        
        return isParticipant;
    }

    public boolean hasAttachmentAccess(Long attachmentId) {
        Optional<Attachment> attachmentOpt = attachmentRepository.findById(attachmentId);
        if (attachmentOpt.isEmpty()) {
            return true; // Let controller handle 404
        }
        Attachment attachment = attachmentOpt.get();
        if (attachment.getMeetingId() != null) {
            return hasMeetingAccess(attachment.getMeetingId());
        }
        if (attachment.getTaskId() != null) {
            Optional<Task> taskOpt = taskRepository.findById(attachment.getTaskId());
            if (taskOpt.isPresent()) {
                return hasMeetingAccess(taskOpt.get().getMeetingId());
            }
        }
        return true;
    }
}
