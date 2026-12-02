package com.portfolio.Gym.Management.API;

import com.portfolio.Gym.Management.API.Controllers.AuthController;
import com.portfolio.Gym.Management.API.DTO.RegisterRequestDTO;
import com.portfolio.Gym.Management.API.Exceptions.GlobalExceptionHandler;
import com.portfolio.Gym.Management.API.Services.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthControllerRegistrationTest {
    @Test
    void duplicateEmailRaceReturnsBadRequestInsteadOfServerError() throws Exception {
        String email = "duplicate@example.com";
        AuthService authService = mock(AuthService.class);
        when(authService.register(any(RegisterRequestDTO.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate email"));
        when(authService.emailExists(email)).thenReturn(true);

        MockMvc mockMvc = MockMvcBuilders
                .standaloneSetup(new AuthController(authService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"duplicate@example.com","password":"senha123"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(content().string("Email já cadastrado"));
    }
}
