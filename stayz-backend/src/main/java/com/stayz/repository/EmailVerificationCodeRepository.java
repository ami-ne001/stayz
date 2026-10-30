package com.stayz.repository;

import com.stayz.entity.EmailVerificationCode;
import com.stayz.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmailVerificationCodeRepository extends JpaRepository<EmailVerificationCode, Long> {
    List<EmailVerificationCode> findByUserAndUsedFalse(User user);
    List<EmailVerificationCode> findByEmailAndUsedFalse(String email);
    Optional<EmailVerificationCode> findTopByEmailAndCodeAndUsedFalseOrderByExpiryDateDesc(String email, String code);
}

