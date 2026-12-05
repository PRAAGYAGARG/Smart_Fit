package com.smartfit.userservice.repository;

import com.smartfit.userservice.model.RefreshToken;
import com.smartfit.userservice.model.TokenStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, String> {

    @Modifying
    @Query("UPDATE RefreshToken r SET r.status = :newStatus WHERE r.familyId = :familyId AND r.status = :currentStatus")
    int updateStatusByFamilyIdAndCurrentStatus(
            @Param("familyId") String familyId,
            @Param("currentStatus") TokenStatus currentStatus,
            @Param("newStatus") TokenStatus newStatus
    );

    long countByUserIdAndStatus(String userId, TokenStatus status);

    List<RefreshToken> findByUserIdOrderByCreatedAtDesc(String userId);
}
