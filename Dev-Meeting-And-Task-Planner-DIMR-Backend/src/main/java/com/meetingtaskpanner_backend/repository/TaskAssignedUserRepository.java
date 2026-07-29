package com.meetingtaskpanner_backend.repository;

import com.meetingtaskpanner_backend.entity.TaskAssignedUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TaskAssignedUserRepository extends JpaRepository<TaskAssignedUser, Long> {
    List<TaskAssignedUser> findByTaskId(Long taskId);
    List<TaskAssignedUser> findByUserId(Long userId);
    Optional<TaskAssignedUser> findByTaskIdAndUserId(Long taskId, Long userId);

    @Modifying
    @Query("DELETE FROM TaskAssignedUser t WHERE t.taskId = :taskId")
    void deleteByTaskId(@Param("taskId") Long taskId);
    
    @Modifying
    @Query("DELETE FROM TaskAssignedUser t WHERE t.taskId IN :taskIds")
    void deleteByTaskIdIn(@Param("taskIds") List<Long> taskIds);

    @Modifying
    @Query("DELETE FROM TaskAssignedUser t WHERE t.userId IN :userIds")
    void deleteByUserIdIn(@Param("userIds") List<Long> userIds);
}
