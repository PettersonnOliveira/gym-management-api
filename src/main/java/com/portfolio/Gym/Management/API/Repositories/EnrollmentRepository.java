package com.portfolio.Gym.Management.API.Repositories;

import com.portfolio.Gym.Management.API.Entities.Enrollment;
import com.portfolio.Gym.Management.API.Entities.Member;
import com.portfolio.Gym.Management.API.Entities.Workout;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByMemberAndWorkout(Member member, Workout workout);

    List<Enrollment> findAllByMember_User_EmailIgnoreCase(String email);
}
