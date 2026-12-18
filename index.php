<?php
require __DIR__ . '/includes/init.php';

// Главная: отправляем пользователя на страницу его роли (или на вход)
$user = current_user();
redirect($user ? home_page_for($user['role']) : 'login.php');
