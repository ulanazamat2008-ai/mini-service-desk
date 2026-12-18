<?php
/**
 * Шапка страницы: боковое меню (для вошедших) и контейнер контента.
 * Перед подключением можно задать $page_title и $active_page.
 */
$user        = current_user();
$page_title  = $page_title ?? 'Mini Service Desk';
$active_page = $active_page ?? '';

// Пункты меню для каждой роли: файл => [название, иконка]
$menu = [];
if ($user) {
    switch ($user['role']) {
        case 'user':
            $menu = [
                'my_tickets.php'    => ['Мои заявки', 'bi-grid-1x2'],
                'create_ticket.php' => ['Создать заявку', 'bi-plus-circle'],
            ];
            break;
        case 'dispatcher':
            $menu = ['dispatcher.php' => ['Все заявки', 'bi-kanban']];
            break;
        case 'worker':
            $menu = ['worker.php' => ['Мои задачи', 'bi-list-task']];
            break;
    }
}
?>
<!DOCTYPE html>
<html lang="ru" data-bs-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= e($page_title) ?> — Mini Service Desk</title>
    <script>
        // Тема (светлая/тёмная) применяется до отрисовки, чтобы не было «мигания»
        (function () {
            var t = localStorage.getItem('sd-theme');
            if (!t) t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            document.documentElement.setAttribute('data-bs-theme', t);
        })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link rel="stylesheet" href="<?= e(url('assets/css/style.css')) ?>">
</head>
<body class="<?= $user ? 'app' : 'guest' ?>">

<!-- Уведомления (toast) -->
<div class="toast-stack" id="toast-stack">
    <?php foreach (get_flashes() as $f): ?>
        <div class="sd-toast sd-toast-<?= e($f['type']) ?>" role="alert">
            <span class="ti"><i class="bi <?= $f['type'] === 'success' ? 'bi-check-circle-fill' : ($f['type'] === 'danger' ? 'bi-x-circle-fill' : 'bi-exclamation-triangle-fill') ?>"></i></span>
            <div class="tt"><?= e($f['message']) ?></div>
            <button type="button" class="tc" aria-label="Закрыть"><i class="bi bi-x-lg"></i></button>
        </div>
    <?php endforeach; ?>
</div>

<?php if ($user): ?>
<aside class="sidebar offcanvas-lg offcanvas-start" id="sidebar" tabindex="-1" aria-label="Меню">
    <div class="sidebar-inner">
        <div class="d-flex align-items-center justify-content-between">
            <a class="brand" href="<?= e(url('index.php')) ?>">
                <span class="brand-logo"><i class="bi bi-lightning-charge-fill"></i></span>
                <span>Service<span class="brand-accent">Desk</span></span>
            </a>
            <button type="button" class="btn-close btn-close-white d-lg-none mb-4" data-bs-dismiss="offcanvas" data-bs-target="#sidebar" aria-label="Закрыть"></button>
        </div>

        <div class="sidebar-label">Навигация</div>
        <nav class="nav flex-column">
            <?php foreach ($menu as $href => $item): ?>
                <a class="nav-link <?= $active_page === $href ? 'active' : '' ?>" href="<?= e(url($href)) ?>">
                    <i class="bi <?= e($item[1]) ?>"></i><span><?= e($item[0]) ?></span>
                </a>
            <?php endforeach; ?>
        </nav>

        <div class="sidebar-promo">
            <i class="bi bi-bell"></i>
            <div>Уведомления об изменениях приходят на <b>email</b></div>
        </div>

        <div class="sidebar-footer">
            <div class="user-card">
                <?= avatar($user['name'], 'avatar-lg') ?>
                <div class="min-w-0">
                    <div class="user-name text-truncate"><?= e($user['name']) ?></div>
                    <div class="user-role"><?= e(role_label($user['role'])) ?></div>
                </div>
            </div>
            <form method="post" action="<?= e(url('actions/logout.php')) ?>" class="m-0">
                <?= csrf_field() ?>
                <button class="btn btn-logout w-100" type="submit"><i class="bi bi-box-arrow-right"></i> Выйти</button>
            </form>
        </div>
    </div>
</aside>

<div class="app-main">
    <header class="topbar">
        <button class="btn btn-icon d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#sidebar" aria-label="Открыть меню">
            <i class="bi bi-list"></i>
        </button>
        <div class="topbar-crumbs">
            <span class="text-muted d-none d-sm-inline">Mini Service Desk</span>
            <i class="bi bi-chevron-right text-muted small d-none d-sm-inline"></i>
            <span class="fw-semibold"><?= e($page_title) ?></span>
        </div>
        <div class="ms-auto d-flex align-items-center gap-2">
            <button class="btn btn-icon js-theme-toggle" type="button" title="Сменить тему" aria-label="Сменить тему">
                <i class="bi bi-moon-stars"></i>
            </button>
            <span class="role-chip d-none d-md-inline-flex"><i class="bi bi-person-badge"></i><?= e(role_label($user['role'])) ?></span>
        </div>
    </header>
    <main class="content">
<?php else: ?>
    <button class="btn btn-icon js-theme-toggle guest-theme" type="button" title="Сменить тему" aria-label="Сменить тему">
        <i class="bi bi-moon-stars"></i>
    </button>
    <main>
<?php endif; ?>
