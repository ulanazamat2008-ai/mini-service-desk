<?php
/**
 * Общий файл инициализации. Подключается в начале каждой страницы и каждого обработчика.
 */

define('APP_ROOT', dirname(__DIR__));

require APP_ROOT . '/config/config.php';
require APP_ROOT . '/includes/db.php';
require APP_ROOT . '/includes/functions.php';
require APP_ROOT . '/includes/auth.php';
require APP_ROOT . '/includes/mail.php';
require APP_ROOT . '/includes/users.php';
require APP_ROOT . '/includes/tickets.php';

date_default_timezone_set('Asia/Almaty');

// Сессия: cookie недоступна из JavaScript
ini_set('session.cookie_httponly', '1');
ini_set('session.use_strict_mode', '1');
session_start();
