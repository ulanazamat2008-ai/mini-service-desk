<?php
/**
 * Настройки приложения.
 *
 * Локально (XAMPP, Laragon, OpenServer) ничего менять не нужно:
 * пользователь root, пароль пустой.
 *
 * На хостинге: скопируйте config.local.example.php в config.local.php
 * и впишите туда данные своей базы. Файл config.local.php не попадает в Git,
 * поэтому пароль от базы не окажется в открытом репозитории.
 */

if (is_file(__DIR__ . '/config.local.php')) {
    require __DIR__ . '/config.local.php';
}

defined('DB_HOST') || define('DB_HOST', '127.0.0.1');
defined('DB_PORT') || define('DB_PORT', '3306');
defined('DB_NAME') || define('DB_NAME', 'service_desk');
defined('DB_USER') || define('DB_USER', 'root');
defined('DB_PASS') || define('DB_PASS', '');

/**
 * Режим отправки почты:
 *  'file' — письма сохраняются файлами .eml в папку mails/ (работает везде, удобно для проверки);
 *  'mail' — письма отправляются стандартной функцией PHP mail() (нужен настроенный sendmail/SMTP).
 */
defined('MAIL_MODE') || define('MAIL_MODE', 'file');
defined('MAIL_FROM') || define('MAIL_FROM', 'servicedesk@localhost');

// Загрузка фото к заявке
defined('UPLOAD_MAX_SIZE') || define('UPLOAD_MAX_SIZE', 5 * 1024 * 1024); // 5 МБ
