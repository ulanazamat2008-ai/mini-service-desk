<?php
require __DIR__ . '/includes/init.php';

$user    = require_role('user');
$tickets = get_tickets_by_author($user['id']);
$counts  = count_by_status($tickets);

$page_title  = 'Мои заявки';
$active_page = 'my_tickets.php';
require __DIR__ . '/includes/header.php';
?>
<div class="page-head">
    <div>
        <h1 class="page-title">Мои заявки</h1>
        <p class="page-sub">Все ваши обращения и их текущий статус</p>
    </div>
    <a href="<?= e(url('create_ticket.php')) ?>" class="btn btn-gradient"><i class="bi bi-plus-lg"></i> Создать заявку</a>
</div>

<?php require __DIR__ . '/includes/stats.php'; ?>

<?php
$show_author = false;
$show_worker = true;
require __DIR__ . '/includes/ticket_table.php';
?>
<?php require __DIR__ . '/includes/footer.php'; ?>
