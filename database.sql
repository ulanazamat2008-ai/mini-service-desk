-- =====================================================================
--  Mini Service Desk — база данных
--  Импорт: phpMyAdmin -> вкладка «Импорт» -> выбрать этот файл -> «Вперёд».
--  ВНИМАНИЕ: при повторном импорте все данные будут сброшены к исходным.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS service_desk
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE service_desk;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS ticket_history;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
--  Пользователи
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100) NOT NULL COMMENT 'ФИО',
    email         VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('user', 'dispatcher', 'worker') NOT NULL DEFAULT 'user'
                  COMMENT 'user — заявитель, dispatcher — диспетчер, worker — исполнитель',
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
--  Заявки
-- ---------------------------------------------------------------------
CREATE TABLE tickets (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    title       VARCHAR(150) NOT NULL COMMENT 'Тема',
    description TEXT NOT NULL COMMENT 'Описание проблемы',
    category    VARCHAR(50) NOT NULL COMMENT 'Категория',
    status      ENUM('new', 'assigned', 'in_progress', 'done', 'rejected') NOT NULL DEFAULT 'new',
    author_id   INT UNSIGNED NOT NULL COMMENT 'Кто создал',
    worker_id   INT UNSIGNED NULL COMMENT 'Кто назначен',
    photo       VARCHAR(255) NULL COMMENT 'Имя файла фото в папке uploads/',
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_tickets_status (status),
    KEY idx_tickets_category (category),
    CONSTRAINT fk_tickets_author FOREIGN KEY (author_id) REFERENCES users (id),
    CONSTRAINT fk_tickets_worker FOREIGN KEY (worker_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
--  История изменений / комментарии
-- ---------------------------------------------------------------------
CREATE TABLE ticket_history (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ticket_id  INT UNSIGNED NOT NULL,
    user_id    INT UNSIGNED NOT NULL COMMENT 'Кто изменил',
    old_status ENUM('new', 'assigned', 'in_progress', 'done', 'rejected') NULL,
    new_status ENUM('new', 'assigned', 'in_progress', 'done', 'rejected') NULL,
    comment    TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_history_ticket (ticket_id),
    CONSTRAINT fk_history_ticket FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE CASCADE,
    CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
--  Тестовые аккаунты (пароль у всех: 123456)
-- ---------------------------------------------------------------------
INSERT INTO users (id, name, email, password_hash, role) VALUES
(1, 'Иванов Иван Иванович',      'user@example.com',       '$2y$10$P6xavRpF2/9vv4k2cFYMg.9i4BpewS/GfjuOvzFp6UyHRqdMTn4kG', 'user'),
(2, 'Петрова Анна Сергеевна',    'user2@example.com',      '$2y$10$P6xavRpF2/9vv4k2cFYMg.9i4BpewS/GfjuOvzFp6UyHRqdMTn4kG', 'user'),
(3, 'Сидоров Пётр Алексеевич',   'dispatcher@example.com', '$2y$10$P6xavRpF2/9vv4k2cFYMg.9i4BpewS/GfjuOvzFp6UyHRqdMTn4kG', 'dispatcher'),
(4, 'Кузнецов Андрей Викторович', 'worker@example.com',    '$2y$10$P6xavRpF2/9vv4k2cFYMg.9i4BpewS/GfjuOvzFp6UyHRqdMTn4kG', 'worker'),
(5, 'Ахметов Ерлан Маратович',   'worker2@example.com',    '$2y$10$P6xavRpF2/9vv4k2cFYMg.9i4BpewS/GfjuOvzFp6UyHRqdMTn4kG', 'worker');

-- ---------------------------------------------------------------------
--  Демонстрационные заявки (чтобы система не была пустой)
-- ---------------------------------------------------------------------
INSERT INTO tickets (id, title, description, category, status, author_id, worker_id, created_at) VALUES
(1, 'Не включается принтер в кабинете 214', 'Принтер HP LaserJet не включается, индикатор питания не горит. Розетку проверяли — работает.', 'ИТ', 'new', 1, NULL, NOW() - INTERVAL 1 HOUR),
(2, 'Течёт кран на кухне 2 этажа', 'Из-под смесителя постоянно капает вода, под раковиной лужа.', 'Сантехника', 'assigned', 2, 5, NOW() - INTERVAL 1 DAY),
(3, 'Мигает свет в переговорной', 'Две лампы на потолке мигают, работать невозможно.', 'Электрика', 'in_progress', 1, 4, NOW() - INTERVAL 2 DAY),
(4, 'Нет доступа к общей папке', 'После смены пароля не открывается сетевая папка \\\\server\\docs.', 'ИТ', 'done', 1, 4, NOW() - INTERVAL 3 DAY),
(5, 'Купить новое кресло', 'Прошу купить новое офисное кресло, старое неудобное.', 'Мебель', 'rejected', 2, NULL, NOW() - INTERVAL 4 DAY);

INSERT INTO ticket_history (ticket_id, user_id, old_status, new_status, comment, created_at) VALUES
(1, 1, NULL, 'new', 'Заявка создана', NOW() - INTERVAL 1 HOUR),

(2, 2, NULL, 'new', 'Заявка создана', NOW() - INTERVAL 1 DAY),
(2, 3, 'new', 'assigned', 'Назначен исполнитель: Ахметов Ерлан Маратович', NOW() - INTERVAL 20 HOUR),

(3, 1, NULL, 'new', 'Заявка создана', NOW() - INTERVAL 2 DAY),
(3, 3, 'new', 'assigned', 'Назначен исполнитель: Кузнецов Андрей Викторович', NOW() - INTERVAL 47 HOUR),
(3, 4, 'assigned', 'in_progress', 'Заказал новые лампы, замена завтра утром.', NOW() - INTERVAL 40 HOUR),

(4, 1, NULL, 'new', 'Заявка создана', NOW() - INTERVAL 3 DAY),
(4, 3, 'new', 'assigned', 'Назначен исполнитель: Кузнецов Андрей Викторович', NOW() - INTERVAL 71 HOUR),
(4, 4, 'assigned', 'in_progress', NULL, NOW() - INTERVAL 70 HOUR),
(4, 4, 'in_progress', 'done', 'Обновил учётные данные в диспетчере учётных данных Windows, доступ восстановлен.', NOW() - INTERVAL 68 HOUR),

(5, 2, NULL, 'new', 'Заявка создана', NOW() - INTERVAL 4 DAY),
(5, 3, 'new', 'rejected', 'Закупка мебели не входит в обслуживание. Оформите служебную записку на имя руководителя.', NOW() - INTERVAL 95 HOUR);
