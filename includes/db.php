<?php
/**
 * Подключение к базе данных через PDO.
 * Возвращает одно и то же соединение на весь запрос.
 */
function db()
{
    static $pdo = null;

    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // ошибки — исключения
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // массивы с именами колонок
                PDO::ATTR_EMULATE_PREPARES   => false,                  // настоящие подготовленные запросы
            ]);
        } catch (PDOException $e) {
            http_response_code(500);
            echo '<h2>Не удалось подключиться к базе данных</h2>';
            echo '<p>Проверьте, что MySQL запущен, база <b>' . htmlspecialchars(DB_NAME) . '</b> импортирована из файла database.sql, '
               . 'а логин/пароль в файле config/config.php указаны верно.</p>';
            exit;
        }
    }

    return $pdo;
}
