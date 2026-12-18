<?php
/**
 * Смена статуса заявки (исполнитель или диспетчер).
 * Работает и как обычная форма (с перезагрузкой), и через AJAX (возвращает JSON).
 */
require __DIR__ . '/../includes/init.php';
require_post();
$user = require_role(['worker', 'dispatcher']);
check_csrf();

$ticket = get_ticket($_POST['ticket_id'] ?? 0);
if (!$ticket || !can_view_ticket($user, $ticket)) {
    show_error_page(404, 'Заявка не найдена', 'Заявка не найдена или недоступна.');
}

$newStatus = (string)($_POST['status'] ?? '');
$comment   = trim((string)($_POST['comment'] ?? ''));

$result = change_ticket_status($ticket, $newStatus, $comment, $user);

if (is_ajax()) {
    if (!$result['ok']) {
        json_response(['ok' => false, 'error' => $result['error']], 422);
    }
    $updated = get_ticket($ticket['id']);
    $h = get_history_item($result['history_id']);
    json_response([
        'ok'           => true,
        'message'      => 'Статус изменён на «' . status_label($newStatus) . '». Заявителю отправлено уведомление.',
        'status'       => $newStatus,
        'status_label' => status_label($newStatus),
        'status_class' => status_class($newStatus),
        'is_final'     => is_final_status($newStatus),
        'actions'      => actions_for_js($user, $updated),
        'history'      => [
            'user_name'       => $h['user_name'],
            'user_role'       => role_label($h['user_role']),
            'old_status'      => $h['old_status'],
            'old_label'       => status_label($h['old_status']),
            'old_class'       => status_class($h['old_status']),
            'new_label'       => status_label($h['new_status']),
            'new_class'       => status_class($h['new_status']),
            'new_icon'        => status_icon($h['new_status']),
            'comment'         => $h['comment'],
            'date'            => format_date($h['created_at']),
        ],
    ]);
}

if ($result['ok']) {
    flash('success', 'Статус изменён на «' . status_label($newStatus) . '».');
} else {
    flash('danger', $result['error']);
}
redirect('ticket.php?id=' . (int)$ticket['id']);
