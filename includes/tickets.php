<?php
/**
 * Работа с заявками и историей. Вся логика БД — здесь, а не в HTML-страницах.
 * Все запросы — подготовленные (prepare / execute), данные пользователя в SQL не подставляются.
 */

const TICKET_SELECT = '
    SELECT t.*,
           a.name  AS author_name, a.email AS author_email,
           w.name  AS worker_name, w.email AS worker_email
    FROM tickets t
    JOIN users a      ON a.id = t.author_id
    LEFT JOIN users w ON w.id = t.worker_id
';

function get_ticket($id)
{
    $stmt = db()->prepare(TICKET_SELECT . ' WHERE t.id = ?');
    $stmt->execute([(int)$id]);
    return $stmt->fetch() ?: null;
}

function get_tickets_by_author($authorId)
{
    $stmt = db()->prepare(TICKET_SELECT . ' WHERE t.author_id = ? ORDER BY t.created_at DESC, t.id DESC');
    $stmt->execute([(int)$authorId]);
    return $stmt->fetchAll();
}

function get_tickets_by_worker($workerId)
{
    $stmt = db()->prepare(TICKET_SELECT . ' WHERE t.worker_id = ? ORDER BY t.created_at DESC, t.id DESC');
    $stmt->execute([(int)$workerId]);
    return $stmt->fetchAll();
}

function get_all_tickets()
{
    $stmt = db()->prepare(TICKET_SELECT . ' ORDER BY t.created_at DESC, t.id DESC');
    $stmt->execute();
    return $stmt->fetchAll();
}

/** Количество заявок по каждому статусу (для карточек-счётчиков диспетчера). */
function count_tickets_by_status()
{
    $counts = array_fill_keys(array_keys(statuses()), 0);
    $stmt = db()->prepare('SELECT status, COUNT(*) AS cnt FROM tickets GROUP BY status');
    $stmt->execute();
    foreach ($stmt->fetchAll() as $row) {
        $counts[$row['status']] = (int)$row['cnt'];
    }
    return $counts;
}

function get_ticket_history($ticketId)
{
    $stmt = db()->prepare('
        SELECT h.*, u.name AS user_name, u.role AS user_role
        FROM ticket_history h
        JOIN users u ON u.id = h.user_id
        WHERE h.ticket_id = ?
        ORDER BY h.created_at ASC, h.id ASC
    ');
    $stmt->execute([(int)$ticketId]);
    return $stmt->fetchAll();
}

function add_history($ticketId, $userId, $oldStatus, $newStatus, $comment)
{
    $stmt = db()->prepare('
        INSERT INTO ticket_history (ticket_id, user_id, old_status, new_status, comment, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
    ');
    $stmt->execute([(int)$ticketId, (int)$userId, $oldStatus, $newStatus, $comment !== '' ? $comment : null]);
    return (int)db()->lastInsertId();
}

function get_history_item($id)
{
    $stmt = db()->prepare('
        SELECT h.*, u.name AS user_name, u.role AS user_role
        FROM ticket_history h JOIN users u ON u.id = h.user_id
        WHERE h.id = ?
    ');
    $stmt->execute([(int)$id]);
    return $stmt->fetch() ?: null;
}

function create_ticket($title, $description, $category, $authorId, $photo)
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('
            INSERT INTO tickets (title, description, category, status, author_id, photo, created_at)
            VALUES (?, ?, ?, \'new\', ?, ?, NOW())
        ');
        $stmt->execute([$title, $description, $category, (int)$authorId, $photo]);
        $id = (int)$pdo->lastInsertId();

        add_history($id, $authorId, null, 'new', 'Заявка создана');
        $pdo->commit();
        return $id;
    } catch (Exception $ex) {
        $pdo->rollBack();
        throw $ex;
    }
}

/* ---------- Права доступа к заявке ---------- */

/** Может ли пользователь видеть заявку. */
function can_view_ticket($user, $ticket)
{
    switch ($user['role']) {
        case 'dispatcher':
            return true;
        case 'worker':
            return (int)$ticket['worker_id'] === (int)$user['id'];
        case 'user':
            return (int)$ticket['author_id'] === (int)$user['id'];
    }
    return false;
}

function is_final_status($status)
{
    return in_array($status, ['done', 'rejected'], true);
}

/** Статусы, для которых комментарий обязателен. */
function status_requires_comment($status)
{
    return in_array($status, ['done', 'rejected'], true);
}

/**
 * Какие статусы пользователь может поставить заявке прямо сейчас.
 * Возвращает массив: статус => подпись кнопки.
 */
function allowed_status_actions($user, $ticket)
{
    $status    = $ticket['status'];
    $hasWorker = !empty($ticket['worker_id']);

    if ($user['role'] === 'worker' && (int)$ticket['worker_id'] === (int)$user['id']) {
        if ($status === 'assigned') {
            return ['in_progress' => 'Взять в работу', 'rejected' => 'Отклонить'];
        }
        if ($status === 'in_progress') {
            return ['done' => 'Завершить', 'rejected' => 'Отклонить'];
        }
        return [];
    }

    if ($user['role'] === 'dispatcher') {
        if (is_final_status($status)) {
            return [];
        }
        $actions = [];
        if ($hasWorker && $status !== 'in_progress') {
            $actions['in_progress'] = 'В работу';
        }
        if ($hasWorker) {
            $actions['done'] = 'Выполнена';
        }
        $actions['rejected'] = 'Отклонить';
        return $actions;
    }

    return [];
}

/** Описание кнопок для JS (после AJAX-смены статуса кнопки перерисовываются). */
function actions_for_js($user, $ticket)
{
    $result = [];
    foreach (allowed_status_actions($user, $ticket) as $status => $label) {
        $result[] = [
            'status'           => $status,
            'label'            => $label,
            'requires_comment' => status_requires_comment($status),
        ];
    }
    return $result;
}

/**
 * Смена статуса заявки.
 * Возвращает ['ok' => true, 'history_id' => ...] или ['ok' => false, 'error' => '...'].
 */
function change_ticket_status($ticket, $newStatus, $comment, $user)
{
    $actions = allowed_status_actions($user, $ticket);
    if (!isset($actions[$newStatus])) {
        return ['ok' => false, 'error' => 'Это действие недоступно для заявки в текущем статусе.'];
    }
    if (status_requires_comment($newStatus) && $comment === '') {
        return ['ok' => false, 'error' => $newStatus === 'done'
            ? 'Опишите, что именно было сделано.'
            : 'Укажите причину отклонения.'];
    }
    if (str_len($comment) > 2000) {
        return ['ok' => false, 'error' => 'Комментарий слишком длинный (максимум 2000 символов).'];
    }

    $pdo = db();
    $pdo->beginTransaction();
    try {
        // Условие status = ? защищает от одновременного изменения двумя людьми
        $stmt = $pdo->prepare('UPDATE tickets SET status = ? WHERE id = ? AND status = ?');
        $stmt->execute([$newStatus, (int)$ticket['id'], $ticket['status']]);
        if ($stmt->rowCount() === 0) {
            $pdo->rollBack();
            return ['ok' => false, 'error' => 'Заявку уже изменил кто-то другой. Обновите страницу.'];
        }
        $historyId = add_history($ticket['id'], $user['id'], $ticket['status'], $newStatus, $comment);
        $pdo->commit();
    } catch (Exception $ex) {
        $pdo->rollBack();
        throw $ex;
    }

    notify_author_status($ticket, $newStatus, $comment);

    return ['ok' => true, 'history_id' => $historyId];
}

/** Назначение исполнителя (только диспетчер). */
function assign_ticket_worker($ticket, $worker, $dispatcher)
{
    if (is_final_status($ticket['status'])) {
        return ['ok' => false, 'error' => 'Нельзя назначить исполнителя закрытой заявке.'];
    }
    if (!$worker || $worker['role'] !== 'worker') {
        return ['ok' => false, 'error' => 'Выберите исполнителя из списка.'];
    }
    if ((int)$ticket['worker_id'] === (int)$worker['id']) {
        return ['ok' => false, 'error' => 'Этот исполнитель уже назначен.'];
    }

    $oldStatus = $ticket['status'];
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("UPDATE tickets SET worker_id = ?, status = 'assigned' WHERE id = ?");
        $stmt->execute([(int)$worker['id'], (int)$ticket['id']]);
        add_history($ticket['id'], $dispatcher['id'], $oldStatus, 'assigned', 'Назначен исполнитель: ' . $worker['name']);
        $pdo->commit();
    } catch (Exception $ex) {
        $pdo->rollBack();
        throw $ex;
    }

    notify_worker_assigned($ticket, $worker);
    if ($oldStatus !== 'assigned') {
        notify_author_status($ticket, 'assigned', 'Назначен исполнитель: ' . $worker['name']);
    }

    return ['ok' => true];
}

/* ---------- Загрузка фото ---------- */

/**
 * Проверяет и сохраняет загруженное фото.
 * Возвращает ['ok' => true, 'file' => имя|null] или ['ok' => false, 'error' => '...'].
 */
function save_uploaded_photo($file)
{
    if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return ['ok' => true, 'file' => null]; // фото не обязательно
    }
    if ($file['error'] !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'error' => 'Ошибка загрузки файла. Возможно, он слишком большой.'];
    }
    if ($file['size'] > UPLOAD_MAX_SIZE) {
        return ['ok' => false, 'error' => 'Фото должно быть не больше 5 МБ.'];
    }

    // Проверяем реальное содержимое файла, а не только расширение
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/gif' => 'gif', 'image/webp' => 'webp'];
    $info = @getimagesize($file['tmp_name']);
    $mime = $info['mime'] ?? '';
    if (!isset($allowed[$mime])) {
        return ['ok' => false, 'error' => 'Можно загрузить только изображение JPG, PNG, GIF или WEBP.'];
    }

    $name = date('Ymd_His') . '_' . bin2hex(random_bytes(8)) . '.' . $allowed[$mime];
    $dir  = APP_ROOT . '/uploads';
    if (!is_dir($dir)) {
        mkdir($dir, 0777, true);
    }
    if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name)) {
        return ['ok' => false, 'error' => 'Не удалось сохранить файл.'];
    }
    return ['ok' => true, 'file' => $name];
}
