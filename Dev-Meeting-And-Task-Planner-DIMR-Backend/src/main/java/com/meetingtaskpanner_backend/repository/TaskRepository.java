package com.meetingtaskpanner_backend.repository;

import com.meetingtaskpanner_backend.entity.Task;
import com.meetingtaskpanner_backend.entity.TaskStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByMeetingId(Long meetingId);

    Page<Task> findByMeetingId(Long meetingId, Pageable pageable);
    
    List<Task> findByMeetingIdIn(List<Long> meetingIds);

    @Modifying
    @Query("UPDATE Task t SET t.noteId = null WHERE t.meetingId = :meetingId")
    void unlinkNotesByMeetingId(@Param("meetingId") Long meetingId);

    @Modifying
    @Query("DELETE FROM Task t WHERE t.meetingId = :meetingId")
    void deleteByMeetingId(@Param("meetingId") Long meetingId);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.status NOT IN :statuses")
    long countByStatusNotIn(@Param("statuses") List<TaskStatus> statuses);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.status NOT IN :statuses AND t.deadline < :date")
    long countByStatusNotInAndDeadlineBefore(@Param("statuses") List<TaskStatus> statuses, @Param("date") LocalDate date);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.status IN :statuses")
    long countByStatusIn(@Param("statuses") List<TaskStatus> statuses);

    long countByMeetingIdInAndStatusNotIn(List<Long> meetingIds, List<TaskStatus> statuses);

    long countByMeetingIdInAndStatusNotInAndDeadlineBefore(List<Long> meetingIds, List<TaskStatus> statuses, LocalDate date);

    long countByMeetingIdInAndStatusIn(List<Long> meetingIds, List<TaskStatus> statuses);

    long countByMeetingIdIn(List<Long> meetingIds);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.meetingId IN (SELECT m.id FROM Meeting m WHERE m.userId = :organizerId) AND t.status IN :statuses")
    long countByOrganizerIdAndStatusIn(@Param("organizerId") Long organizerId, @Param("statuses") List<TaskStatus> statuses);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.meetingId IN (SELECT m.id FROM Meeting m WHERE m.userId = :organizerId) AND t.status NOT IN :statuses")
    long countByOrganizerIdAndStatusNotIn(@Param("organizerId") Long organizerId, @Param("statuses") List<TaskStatus> statuses);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.meetingId IN (SELECT m.id FROM Meeting m WHERE m.userId = :organizerId) AND t.status NOT IN :statuses AND t.deadline < :date")
    long countByOrganizerIdAndStatusNotInAndDeadlineBefore(@Param("organizerId") Long organizerId, @Param("statuses") List<TaskStatus> statuses, @Param("date") LocalDate date);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.meetingId IN (SELECT m.id FROM Meeting m WHERE m.userId = :organizerId)")
    long countByOrganizerId(@Param("organizerId") Long organizerId);

    List<Task> findByMeetingIdInOrderByUpdatedAtDesc(List<Long> meetingIds, Pageable pageable);

    @Query("SELECT t FROM Task t WHERE t.meetingId IN (SELECT m.id FROM Meeting m WHERE m.userId = :organizerId) ORDER BY t.updatedAt DESC")
    List<Task> findByOrganizerIdOrderByUpdatedAtDesc(@Param("organizerId") Long organizerId, Pageable pageable);

    List<Task> findByStatusNotInAndDeadlineBefore(List<TaskStatus> statuses, LocalDate date);

    @Query("SELECT t FROM Task t WHERE " +
           "(:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:department IS NULL OR t.department = :department)")
    org.springframework.data.domain.Page<Task> findAllWithoutStatusFilters(
            @Param("search") String search,
            @Param("department") String department,
            org.springframework.data.domain.Pageable pageable);

    @Query("SELECT t FROM Task t WHERE " +
           "(:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "t.status IN :status AND " +
           "(:department IS NULL OR t.department = :department)")
    org.springframework.data.domain.Page<Task> findAllWithStatusFilters(
            @Param("search") String search,
            @Param("status") List<TaskStatus> status,
            @Param("department") String department,
            org.springframework.data.domain.Pageable pageable);

    @Query("SELECT t FROM Task t WHERE " +
           "(:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(t.status NOT IN :inactiveStatuses AND t.deadline < :today) AND " +
           "(:department IS NULL OR t.department = :department)")
    org.springframework.data.domain.Page<Task> findOverdueWithFilters(
            @Param("search") String search,
            @Param("inactiveStatuses") List<TaskStatus> inactiveStatuses,
            @Param("today") LocalDate today,
            @Param("department") String department,
            org.springframework.data.domain.Pageable pageable);

@Query("SELECT t FROM Task t WHERE LOWER(t.department) = LOWER(:department) AND t.status NOT IN :statuses")
Page<Task> findIncompleteByDepartment(
        @Param("department") String department,
        @Param("statuses") List<TaskStatus> statuses,
        Pageable pageable);
@Query("SELECT t FROM Task t JOIN TaskAssignedUser tau ON t.id = tau.taskId WHERE " +
       "tau.userId = :userId AND " +
       "(:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
       "(t.status NOT IN :inactiveStatuses AND t.deadline < :today)")
org.springframework.data.domain.Page<Task> findOverdueByUserIdWithFilters(
        @Param("userId") Long userId,
        @Param("search") String search,
        @Param("inactiveStatuses") List<TaskStatus> inactiveStatuses,
        @Param("today") LocalDate today,
        org.springframework.data.domain.Pageable pageable);

@Query("SELECT t FROM Task t JOIN TaskAssignedUser tau ON t.id = tau.taskId WHERE " +
       "tau.userId = :userId AND " +
       "(:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')))")
org.springframework.data.domain.Page<Task> findByUserIdWithoutStatusFilters(
        @Param("userId") Long userId,
        @Param("search") String search,
        org.springframework.data.domain.Pageable pageable);

@Query("SELECT t FROM Task t JOIN TaskAssignedUser tau ON t.id = tau.taskId WHERE " +
       "tau.userId = :userId AND " +
       "(:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
       "t.status IN :status")
org.springframework.data.domain.Page<Task> findByUserIdWithStatusFilters(
        @Param("userId") Long userId,
        @Param("search") String search,
        @Param("status") List<TaskStatus> status,
        org.springframework.data.domain.Pageable pageable);

@Query("SELECT m.department.name, COUNT(t), SUM(CASE WHEN t.status IN (com.meetingtaskpanner_backend.entity.TaskStatus.COMPLETED, com.meetingtaskpanner_backend.entity.TaskStatus.CLOSED) THEN 1 ELSE 0 END) " +
       "FROM Task t JOIN Meeting m ON t.meetingId = m.id GROUP BY m.department.name")
List<Object[]> findDepartmentPerformanceRaw();
}
