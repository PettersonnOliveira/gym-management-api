package com.portfolio.Gym.Management.API;

import com.portfolio.Gym.Management.API.DTO.AuthResponseDTO;
import com.portfolio.Gym.Management.API.DTO.EnrollmentRequestDTO;
import com.portfolio.Gym.Management.API.DTO.LoginRequestDTO;
import com.portfolio.Gym.Management.API.DTO.MemberRequestDTO;
import com.portfolio.Gym.Management.API.DTO.MemberResponseDTO;
import com.portfolio.Gym.Management.API.DTO.RegisterRequestDTO;
import com.portfolio.Gym.Management.API.DTO.WorkoutRequestDTO;
import com.portfolio.Gym.Management.API.DTO.WorkoutResponseDTO;
import com.portfolio.Gym.Management.API.Security.JwtService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.List;
import java.util.Locale;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "admin.password=admin123")
@AutoConfigureMockMvc
class AuthenticationAndFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JsonMapper objectMapper;
    @Autowired
    private JwtService jwtService;

    private String login(String email, String password) throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequestDTO(email, password))))
                .andExpect(status().isOk())
                .andReturn();

        AuthResponseDTO auth = objectMapper.readValue(
                loginResult.getResponse().getContentAsString(),
                AuthResponseDTO.class
        );
        assertNotNull(auth.token(), "Token JWT nao deve ser nulo");
        assertEquals(email.toLowerCase(Locale.ROOT), auth.email());
        assertTrue(jwtService.isTokenValid(auth.token(), auth.email()));
        return auth.token();
    }

    private String registerAndLogin(String email, String password) throws Exception {
        MvcResult registrationResult = mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new RegisterRequestDTO(email, password))))
                .andExpect(status().isOk())
                .andReturn();

        AuthResponseDTO registration = objectMapper.readValue(
                registrationResult.getResponse().getContentAsString(),
                AuthResponseDTO.class
        );
        assertNotNull(registration.token(), "Registration should return a JWT");
        assertTrue(jwtService.isTokenValid(registration.token(), registration.email()));

        return login(email, password);
    }

    private String asJson(Object obj) throws Exception {
        return objectMapper.writeValueAsString(obj);
    }
    @Test
    void registerAndLoginReturnToken() throws Exception {
        String token = registerAndLogin("aluno@teste.com", "senha123");
        assertTrue(token.length() > 10, "JWT deve ter conteudo");
    }

    @Test
    void loginWithWrongPasswordReturns401() throws Exception {
        registerAndLogin("senhaerrada@teste.com", "senha123");

        mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new LoginRequestDTO("senhaerrada@teste.com", "senhaErrada"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registerDuplicateEmailReturns400() throws Exception {
        registerAndLogin("duplicado@teste.com", "senha123");

        mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new RegisterRequestDTO("duplicado@teste.com", "senha123"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void invalidTokenReturns401() throws Exception {
        mockMvc.perform(get("/members")
                .header("Authorization", "Bearer token.invalido.adulterado"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void emptyBearerTokenReturns401() throws Exception {
        mockMvc.perform(get("/members")
                .header("Authorization", "Bearer "))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tamperedTokenReturns401() throws Exception {
        String validToken = registerAndLogin("token@teste.com", "senha123");
        String tampered = validToken.substring(0, validToken.length() - 5) + "XXXXX";

        mockMvc.perform(get("/members")
                .header("Authorization", "Bearer " + tampered))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void expiredTokenReturns401() throws Exception {
        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(
                "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
        ));
        long now = System.currentTimeMillis();
        String expiredToken = Jwts.builder()
                .subject("expired@teste.com")
                .issuedAt(new Date(now - 2_000))
                .expiration(new Date(now - 1_000))
                .signWith(key)
                .compact();

        mockMvc.perform(get("/members")
                .header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized());
    }
    @Test
    void regularUserCannotCreateMemberReturns403() throws Exception {
        String token = registerAndLogin("comum@teste.com", "senha123");

        mockMvc.perform(post("/members")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new MemberRequestDTO("Fulano", "fulano@teste.com", "11999999999"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void regularUserCannotCreateWorkoutReturns403() throws Exception {
        String token = registerAndLogin("comum2@teste.com", "senha123");

        mockMvc.perform(post("/workouts")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new WorkoutRequestDTO("Treino X", "Descricao", 60))))
                .andExpect(status().isForbidden());
    }

    @Test
    void regularUserCannotCreateEnrollmentReturns403() throws Exception {
        String token = registerAndLogin("comum3@teste.com", "senha123");

        mockMvc.perform(post("/enrollments")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new EnrollmentRequestDTO(1L, 1L))))
                .andExpect(status().isForbidden());
    }

    @Test
    void registrationClaimsExistingMemberWithMatchingEmail() throws Exception {
        String email = "membroexistente@teste.com";
        String adminToken = login("admin@sistema.com", "admin123");

        MvcResult memberResult = mockMvc.perform(post("/members")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new MemberRequestDTO("Aluno Existente", email, "11999999993"))))
                .andExpect(status().isCreated())
                .andReturn();
        MemberResponseDTO member = objectMapper.readValue(
                memberResult.getResponse().getContentAsString(),
                MemberResponseDTO.class
        );

        String userToken = registerAndLogin(email, "senha123");
        mockMvc.perform(get("/members/" + member.id())
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
    }

    @Test
    void usersOnlyReadTheirOwnMembersAndEnrollments() throws Exception {
        String firstEmail = "isolamento1@teste.com";
        String secondEmail = "isolamento2@teste.com";
        String firstUserToken = registerAndLogin(firstEmail, "senha123");
        String secondUserToken = registerAndLogin(secondEmail, "senha123");
        String adminToken = login("admin@sistema.com", "admin123");

        MvcResult firstMemberResult = mockMvc.perform(post("/members")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new MemberRequestDTO("Aluno Um", firstEmail, "11999999991"))))
                .andExpect(status().isCreated())
                .andReturn();
        MemberResponseDTO firstMember = objectMapper.readValue(
                firstMemberResult.getResponse().getContentAsString(),
                MemberResponseDTO.class
        );

        MvcResult secondMemberResult = mockMvc.perform(post("/members")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new MemberRequestDTO("Aluno Dois", secondEmail, "11999999992"))))
                .andExpect(status().isCreated())
                .andReturn();
        MemberResponseDTO secondMember = objectMapper.readValue(
                secondMemberResult.getResponse().getContentAsString(),
                MemberResponseDTO.class
        );

        MvcResult workoutResult = mockMvc.perform(post("/workouts")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new WorkoutRequestDTO("Compartilhado", "Treino da academia", 45))))
                .andExpect(status().isCreated())
                .andReturn();
        WorkoutResponseDTO workout = objectMapper.readValue(
                workoutResult.getResponse().getContentAsString(),
                WorkoutResponseDTO.class
        );

        for (Long memberId : List.of(firstMember.id(), secondMember.id())) {
            mockMvc.perform(post("/enrollments")
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(asJson(new EnrollmentRequestDTO(memberId, workout.id()))))
                    .andExpect(status().isCreated());
        }

        mockMvc.perform(get("/members")
                        .header("Authorization", "Bearer " + firstUserToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].email").value(firstEmail));

        mockMvc.perform(get("/members/" + secondMember.id())
                        .header("Authorization", "Bearer " + firstUserToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/enrollments")
                        .header("Authorization", "Bearer " + firstUserToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].member.email").value(firstEmail));

        mockMvc.perform(get("/enrollments")
                        .header("Authorization", "Bearer " + secondUserToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].member.email").value(secondEmail));
    }

    @Test
    void authenticatedMemberWorkoutEnrollmentFlow() throws Exception {
        String adminToken = login("admin@sistema.com", "admin123");

        MvcResult memberResult = mockMvc.perform(post("/members")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new MemberRequestDTO("Maria Silva", "maria@teste.com", "11988887777"))))
                .andExpect(status().isCreated())
                .andReturn();
        com.portfolio.Gym.Management.API.DTO.MemberResponseDTO memberDto =
                objectMapper.readValue(memberResult.getResponse().getContentAsString(), com.portfolio.Gym.Management.API.DTO.MemberResponseDTO.class);
        assertNotNull(memberDto.id());
        assertEquals("Maria Silva", memberDto.name());

        mockMvc.perform(get("/members")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        MvcResult workoutResult = mockMvc.perform(post("/workouts")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new WorkoutRequestDTO("Musculacao", "Treino de forca", 60))))
                .andExpect(status().isCreated())
                .andReturn();
        com.portfolio.Gym.Management.API.DTO.WorkoutResponseDTO workoutDto =
                objectMapper.readValue(workoutResult.getResponse().getContentAsString(), com.portfolio.Gym.Management.API.DTO.WorkoutResponseDTO.class);
        assertNotNull(workoutDto.id());
        assertEquals("Musculacao", workoutDto.name());

        mockMvc.perform(post("/enrollments")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new EnrollmentRequestDTO(memberDto.id(), workoutDto.id()))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/enrollments")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/enrollments")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(asJson(new EnrollmentRequestDTO(memberDto.id(), workoutDto.id()))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void memberNotFoundReturns404() throws Exception {
        String adminToken = registerAndLogin("notfound@teste.com", "senha123");

        mockMvc.perform(get("/members/99999")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void workoutNotFoundReturns404() throws Exception {
        String adminToken = registerAndLogin("notfound2@teste.com", "senha123");

        mockMvc.perform(get("/workouts/99999")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }
}
