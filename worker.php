<?php
require __DIR__ . '/includes/init.php';

$user    = require_role('worker');
$tickets = get_tickets_by_worker($user['id']);
$counts  = count_by_status($tickets);

$page_title  = 'Мои задачи';
$active_page = 'worker.php';
require __DIR__ . '/includes/header.php';
?>
<div class="page-head">
    <div>
        <h1 class="page-title">Мои задачи</h1>
        <p class="page-sub">Заявки, назначенные на вас</p>
    </div>
</div>

<?php
$hide_statuses = ['new'];
require __DIR__ . '/includes/stats.php';

$show_author        = true;
$show_worker        = false;
$search_placeholder = 'Поиск по номеру, теме, заявителю...';
require __DIR__ . '/includes/ticket_table.php';
?>
<?php require __DIR__ . '/includes/footer.php'; ?>
