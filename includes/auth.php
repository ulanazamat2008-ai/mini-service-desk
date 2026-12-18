<?php
/**
 * Авторизация на сессиях и проверка прав доступа.
 */

/** Текущий пользователь или null, если не вошёл. */
function current_user()
{
    return $_SESSION['user'] ?? null;
}

function login_user($user)
{
    session_regenerate_id(true); // защита от фиксации сессии
    $_SESSION['user'] = [
        'id'    => (int)$user['id'],
        'name'  => $user['name'],
        'email' => $user['email'],
        'role'  => $user['role'],
    ];
}

function logout_user()
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
}

/** Главная страница для каждой роли. */
function home_page_for($role)
{
    $pages = [
        'user'       => 'my_tickets.php',
        'dispatcher' => 'dispatcher.php',
        'worker'     => 'worker.php',
    ];
    return $pages[$role] ?? 'login.php';
}

/** Пускает дальше только вошедших пользователей. */
function require_login()
{
    if (!current_user()) {
        if (is_ajax()) {
            json_response(['ok' => false, 'error' => 'Необходимо войти в систему'], 401);
        }
        flash('warning', 'Войдите в систему.');
        redirect('login.php');
    }
    return current_user();
}

/**
 * Пускает дальше только пользователей с указанными ролями.
 * Именно эта проверка не даёт заявителю открыть страницу диспетчера, подставив URL.
 */
function require_role($roles)
{
    $user = require_login();
    if (!in_array($user['role'], (array)$roles, true)) {
        show_error_page(403, 'Доступ запрещён', 'У вашей роли нет прав на просмотр этой страницы.');
    }
    return $user;
}
