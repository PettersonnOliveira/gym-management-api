package com.portfolio.Gym.Management.API.Repositories;

import com.portfolio.Gym.Management.API.Entities.Member;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Long> {
    Optional<Member> findFirstByEmailIgnoreCaseAndUserIsNullOrderById(String email);

    List<Member> findAllByUser_EmailIgnoreCase(String email);

    boolean existsByIdAndUser_EmailIgnoreCase(Long id, String email);

    boolean existsByUser_Id(Long userId);
}
