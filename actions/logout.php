<?php
/** Выход из системы. */
require __DIR__ . '/../includes/init.php';
require_post();
check_csrf();

logout_user();
session_start();
flash('success', 'Вы вышли из системы.');
redirect('login.php');
