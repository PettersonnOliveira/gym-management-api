package com.portfolio.Gym.Management.API.Services;

import com.portfolio.Gym.Management.API.DTO.AuthResponseDTO;
import com.portfolio.Gym.Management.API.DTO.LoginRequestDTO;
import com.portfolio.Gym.Management.API.DTO.RegisterRequestDTO;
import com.portfolio.Gym.Management.API.Entities.User;
import com.portfolio.Gym.Management.API.Exceptions.BusinessRuleException;
import com.portfolio.Gym.Management.API.Exceptions.InvalidCredentialsException;
import com.portfolio.Gym.Management.API.Repositories.MemberRepository;
import com.portfolio.Gym.Management.API.Repositories.UserRepository;
import com.portfolio.Gym.Management.API.Security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            MemberRepository memberRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponseDTO register(RegisterRequestDTO inputData) {
        String email = normalizeEmail(inputData.email());
        if (userRepository.existsByEmail(email)) {
            throw new BusinessRuleException("Email já cadastrado");
        }

        User user = new User(
                email,
                passwordEncoder.encode(inputData.password()),
                User.Role.USER
        );
        User savedUser = userRepository.save(user);

        memberRepository.findFirstByEmailIgnoreCaseAndUserIsNullOrderById(email).ifPresent(member -> {
            member.setUser(savedUser);
            memberRepository.save(member);
        });

        return toResponse(savedUser);
    }

    public AuthResponseDTO login(LoginRequestDTO inputData) {
        String email = normalizeEmail(inputData.email());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new InvalidCredentialsException("Credenciais inválidas"));

        if (!passwordEncoder.matches(inputData.password(), user.getPassword())) {
            throw new InvalidCredentialsException("Credenciais inválidas");
        }

        return toResponse(user);
    }

    public boolean emailExists(String email) {
        return userRepository.existsByEmail(normalizeEmail(email));
    }

    private AuthResponseDTO toResponse(User user) {
        return new AuthResponseDTO(
                jwtService.generateToken(user),
                user.getEmail(),
                user.getRole().name()
        );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
