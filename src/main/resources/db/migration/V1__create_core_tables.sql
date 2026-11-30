-- V1__create_core_tables.sql
-- Tabela de membros (alunos da academia)
CREATE TABLE members (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50)
);

-- Tabela de treinos
CREATE TABLE workouts (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL
);

-- Tabela de matriculas
CREATE TABLE enrollments (
    id BIGSERIAL PRIMARY KEY,
    enrollment_date TIMESTAMP NOT NULL,
    member_id BIGINT NOT NULL,
    workout_id BIGINT NOT NULL,
    CONSTRAINT fk_enrollment_member FOREIGN KEY (member_id) REFERENCES members(id),
    CONSTRAINT fk_enrollment_workout FOREIGN KEY (workout_id) REFERENCES workouts(id),
    CONSTRAINT uk_enrollment_member_workout UNIQUE (member_id, workout_id)
);

