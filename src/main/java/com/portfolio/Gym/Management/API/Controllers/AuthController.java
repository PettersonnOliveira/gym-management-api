package com.portfolio.Gym.Management.API.Controllers;

import com.portfolio.Gym.Management.API.DTO.AuthResponseDTO;
import com.portfolio.Gym.Management.API.DTO.LoginRequestDTO;
import com.portfolio.Gym.Management.API.DTO.RegisterRequestDTO;
import com.portfolio.Gym.Management.API.Exceptions.BusinessRuleException;
import com.portfolio.Gym.Management.API.Services.AuthService;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponseDTO> register(@RequestBody @Valid RegisterRequestDTO inputData) {
        try {
            AuthResponseDTO response = authService.register(inputData);
            return ResponseEntity.ok(response);
        } catch (DataIntegrityViolationException exception) {
            if (authService.emailExists(inputData.email())) {
                throw new BusinessRuleException("Email já cadastrado");
            }
            throw exception;
        }
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDTO> login(@RequestBody @Valid LoginRequestDTO inputData) {
        return ResponseEntity.ok(authService.login(inputData));
    }
}
