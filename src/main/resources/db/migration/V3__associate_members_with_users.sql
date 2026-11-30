ALTER TABLE members
    ADD COLUMN user_id BIGINT;

ALTER TABLE members
    ADD CONSTRAINT fk_members_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

WITH matches AS (
    SELECT m.id AS member_id,
           u.id AS user_id,
           ROW_NUMBER() OVER (PARTITION BY u.id ORDER BY m.id) AS row_number
    FROM members m
    JOIN users u ON lower(m.email) = lower(u.email)
)
UPDATE members m
SET user_id = matches.user_id
FROM matches
WHERE matches.member_id = m.id
  AND matches.row_number = 1;

CREATE UNIQUE INDEX uk_members_user_id ON members(user_id);
