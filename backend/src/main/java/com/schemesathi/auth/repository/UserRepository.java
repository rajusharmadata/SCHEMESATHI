package com.schemesathi.auth.repository;

import com.schemesathi.auth.entity.Role;
import com.schemesathi.auth.entity.User;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByGoogleSubject(String googleSubject);

    Optional<User> findByEmailAndRole(String email, Role role);

    boolean existsByEmail(String email);
}
