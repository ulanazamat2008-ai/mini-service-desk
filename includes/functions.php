<?php
/**
 * Вспомогательные функции: экранирование, редиректы, flash-сообщения, CSRF, справочники.
 */

/** Экранирование вывода — защита от XSS. Используется при выводе ЛЮБЫХ данных в HTML. */
function e($value)
{
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

/** Базовый URL приложения (работает, даже если проект лежит в подпапке, например /service-desk/). */
function base_url()
{
    static $base = null;
    if ($base === null) {
        $script = str_replace('\\', '/', realpath($_SERVER['SCRIPT_FILENAME']));
        $root   = str_replace('\\', '/', APP_ROOT);
        $rel    = substr($script, strlen($root));          // например: /actions/login.php
        $name   = $_SERVER['SCRIPT_NAME'];                 // например: /service-desk/actions/login.php
        $base   = substr($name, 0, strlen($name) - strlen($rel)) . '/';
    }
    return $base;
}

function url($path = '')
{
    return base_url() . ltrim($path, '/');
}

function redirect($path)
{
    header('Location: ' . url($path));
    exit;
}

/* ---------- Flash-сообщения (показываются один раз после редиректа) ---------- */

function flash($type, $message)
{
    $_SESSION['flash'][] = ['type' => $type, 'message' => $message];
}

function get_flashes()
{
    $items = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return $items;
}

/* ---------- AJAX / JSON ---------- */

function is_ajax()
{
    return ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'XMLHttpRequest';
}

function json_response($data, $code = 200)
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---------- Защита форм от CSRF ---------- */

function csrf_token()
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field()
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function check_csrf()
{
    $sent = $_POST['csrf'] ?? '';
    if (!is_string($sent) || !hash_equals(csrf_token(), $sent)) {
        if (is_ajax()) {
            json_response(['ok' => false, 'error' => 'Сессия устарела. Обновите страницу.'], 419);
        }
        flash('danger', 'Сессия устарела. Попробуйте ещё раз.');
        redirect('index.php');
    }
}

function require_post()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        exit('Метод не поддерживается');
    }
}

/* ---------- Справочники ---------- */

/** Статусы: ключ в БД => [название, CSS-класс цвета, иконка Bootstrap Icons] */
function statuses()
{
    return [
        'new'         => ['Новая',     'status-new',         'bi-inbox'],
        'assigned'    => ['Назначена', 'status-assigned',    'bi-person-check'],
        'in_progress' => ['В работе',  'status-in_progress', 'bi-gear-wide-connected'],
        'done'        => ['Выполнена', 'status-done',        'bi-check2-circle'],
        'rejected'    => ['Отклонена', 'status-rejected',    'bi-x-octagon'],
    ];
}

function status_label($status)
{
    return statuses()[$status][0] ?? (string)$status;
}

function status_class($status)
{
    return statuses()[$status][1] ?? 'status-none';
}

function status_icon($status)
{
    return statuses()[$status][2] ?? 'bi-chat-left-text';
}

/** Цветная «таблетка» статуса */
function status_badge($status)
{
    return '<span class="status-pill ' . e(status_class($status)) . '"><span class="dot"></span>' . e(status_label($status)) . '</span>';
}

/** Категории => иконка */
function category_icons()
{
    return [
        'ИТ'                     => 'bi-pc-display',
        'Сантехника'             => 'bi-droplet',
        'Электрика'              => 'bi-lightning-charge',
        'Отопление и вентиляция' => 'bi-thermometer-half',
        'Мебель'                 => 'bi-lamp',
        'Другое'                 => 'bi-three-dots',
    ];
}

function categories()
{
    return array_keys(category_icons());
}

function category_icon($category)
{
    return category_icons()[$category] ?? 'bi-tag';
}

/** Инициалы для аватара: «Иванов Иван Иванович» => «ИИ» */
function initials($name)
{
    $result = '';
    foreach (array_slice(preg_split('/\s+/u', trim((string)$name)), 0, 2) as $part) {
        if (preg_match('/^./u', $part, $m)) {
            $result .= $m[0];
        }
    }
    return function_exists('mb_strtoupper') ? mb_strtoupper($result, 'UTF-8') : $result;
}

/** Круглый аватар с инициалами, цвет зависит от имени */
function avatar($name, $extraClass = '')
{
    $color = abs(crc32((string)$name)) % 6;
    return '<span class="avatar avatar-c' . $color . ' ' . e($extraClass) . '" title="' . e($name) . '">' . e(initials($name)) . '</span>';
}

/** Сколько заявок в каждом статусе (для карточек-счётчиков) */
function count_by_status($tickets)
{
    $counts = array_fill_keys(array_keys(statuses()), 0);
    foreach ($tickets as $t) {
        if (isset($counts[$t['status']])) {
            $counts[$t['status']]++;
        }
    }
    return $counts;
}

function roles()
{
    return [
        'user'       => 'Заявитель',
        'dispatcher' => 'Диспетчер',
        'worker'     => 'Исполнитель',
    ];
}

function role_label($role)
{
    return roles()[$role] ?? $role;
}

function format_date($datetime)
{
    return date('d.m.Y H:i', strtotime($datetime));
}

/** Длина строки в символах (с поддержкой кириллицы). */
function str_len($s)
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : (int)preg_match_all('/./us', $s);
}

/** Страница ошибки (403 / 404) */
function show_error_page($code, $title, $text)
{
    http_response_code($code);
    if (is_ajax()) {
        json_response(['ok' => false, 'error' => $text], $code);
    }
    $page_title = $title;
    require APP_ROOT . '/includes/header.php';
    $icon = $code == 403 ? 'bi-shield-lock' : 'bi-search';
    echo '<div class="error-page">'
       . '<div class="error-icon"><i class="bi ' . $icon . '"></i></div>'
       . '<div class="error-code">' . (int)$code . '</div>'
       . '<h2 class="error-title">' . e($title) . '</h2>'
       . '<p class="text-muted mb-4">' . e($text) . '</p>'
       . '<a class="btn btn-gradient" href="' . e(url('index.php')) . '"><i class="bi bi-house"></i> На главную</a>'
       . '</div>';
    require APP_ROOT . '/includes/footer.php';
    exit;
}
