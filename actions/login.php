<?php
/** Обработчик формы входа. */
require __DIR__ . '/../includes/init.php';
require_post();
check_csrf();

$email    = trim($_POST['email'] ?? '');
$password = (string)($_POST['password'] ?? '');

$user = $email !== '' ? find_user_by_email($email) : null;

if (!$user || !password_verify($password, $user['password_hash'])) {
    $_SESSION['old_email'] = $email;
    flash('danger', 'Неверный email или пароль.');
    redirect('login.php');
}

login_user($user);
redirect(home_page_for($user['role']));
