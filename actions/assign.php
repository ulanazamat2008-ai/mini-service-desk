<?php
/** Назначение исполнителя (только диспетчер). */
require __DIR__ . '/../includes/init.php';
require_post();
$user = require_role('dispatcher');
check_csrf();

$ticket = get_ticket($_POST['ticket_id'] ?? 0);
if (!$ticket) {
    show_error_page(404, 'Заявка не найдена', 'Такой заявки не существует.');
}

$worker = find_user($_POST['worker_id'] ?? 0);
$result = assign_ticket_worker($ticket, $worker, $user);

if ($result['ok']) {
    flash('success', 'Исполнитель «' . $worker['name'] . '» назначен. Ему отправлено уведомление.');
} else {
    flash('danger', $result['error']);
}
redirect('ticket.php?id=' . (int)$ticket['id']);
