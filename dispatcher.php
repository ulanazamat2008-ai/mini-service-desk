<?php
require __DIR__ . '/includes/init.php';

$user    = require_role('dispatcher');
$tickets = get_all_tickets();
$counts  = count_by_status($tickets);

$page_title  = 'Все заявки';
$active_page = 'dispatcher.php';
require __DIR__ . '/includes/header.php';
?>
<div class="page-head">
    <div>
        <h1 class="page-title">Все заявки</h1>
        <p class="page-sub">Распределяйте заявки между исполнителями и следите за выполнением</p>
    </div>
    <?php if ($counts['new'] > 0): ?>
        <button type="button" class="btn btn-soft js-stat-shortcut" data-status="new">
            <i class="bi bi-inbox"></i> Ждут назначения: <b><?= (int)$counts['new'] ?></b>
        </button>
    <?php endif; ?>
</div>

<?php require __DIR__ . '/includes/stats.php'; ?>

<?php
$show_author          = true;
$show_worker          = true;
$show_category_filter = true;
$search_placeholder   = 'Поиск по номеру, теме, заявителю, исполнителю...';
require __DIR__ . '/includes/ticket_table.php';
?>
<?php require __DIR__ . '/includes/footer.php'; ?>
