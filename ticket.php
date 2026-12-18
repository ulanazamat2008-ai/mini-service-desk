<?php
require __DIR__ . '/includes/init.php';

$user   = require_login();
$ticket = get_ticket($_GET['id'] ?? 0);

if (!$ticket) {
    show_error_page(404, 'Заявка не найдена', 'Такой заявки не существует.');
}
// Заявитель видит только свои заявки, исполнитель — только назначенные на него
if (!can_view_ticket($user, $ticket)) {
    show_error_page(403, 'Доступ запрещён', 'У вас нет доступа к этой заявке.');
}

$history    = get_ticket_history($ticket['id']);
$actions    = allowed_status_actions($user, $ticket);
$workers    = $user['role'] === 'dispatcher' ? get_workers() : [];
$can_assign = $user['role'] === 'dispatcher' && !is_final_status($ticket['status']);

// Из какого статуса заявку перевели в текущий (нужно для степпера у отклонённых заявок)
$prev_status = '';
foreach ($history as $h) {
    if ($h['new_status'] === $ticket['status']) {
        $prev_status = (string)$h['old_status'];
    }
}

$action_icons = ['in_progress' => 'bi-play-fill', 'done' => 'bi-check2', 'rejected' => 'bi-x-lg'];

$back       = home_page_for($user['role']);
$page_title = 'Заявка №' . $ticket['id'];
require __DIR__ . '/includes/header.php';
?>
<a href="<?= e(url($back)) ?>" class="back-link"><i class="bi bi-arrow-left"></i> Назад к списку</a>

<div class="ticket-hero sd-card">
    <div class="ticket-hero-top">
        <div class="min-w-0">
            <div class="ticket-hero-id">Заявка #<?= (int)$ticket['id'] ?> · <i class="bi <?= e(category_icon($ticket['category'])) ?>"></i> <?= e($ticket['category']) ?></div>
            <h1 class="ticket-hero-title"><?= e($ticket['title']) ?></h1>
        </div>
        <span id="ticket-status" class="status-lg"><?= status_badge($ticket['status']) ?></span>
    </div>
    <!-- Степпер жизненного цикла: рисуется в app.js -->
    <div class="stepper" id="stepper" data-status="<?= e($ticket['status']) ?>" data-prev="<?= e($prev_status) ?>"></div>
</div>

<div class="row g-4">
    <!-- Левая колонка: детали и история -->
    <div class="col-xl-8">
        <div class="sd-card p-4 mb-4">
            <div class="meta-grid mb-4">
                <div class="meta-item">
                    <div class="meta-label"><i class="bi bi-person"></i> Заявитель</div>
                    <div class="meta-value"><?= avatar($ticket['author_name']) ?><span><?= e($ticket['author_name']) ?></span></div>
                </div>
                <div class="meta-item">
                    <div class="meta-label"><i class="bi bi-tools"></i> Исполнитель</div>
                    <div class="meta-value" id="ticket-worker">
                        <?php if ($ticket['worker_name']): ?>
                            <?= avatar($ticket['worker_name']) ?><span><?= e($ticket['worker_name']) ?></span>
                        <?php else: ?>
                            <span class="text-muted fw-normal">не назначен</span>
                        <?php endif; ?>
                    </div>
                </div>
                <div class="meta-item">
                    <div class="meta-label"><i class="bi bi-calendar3"></i> Создана</div>
                    <div class="meta-value"><?= e(format_date($ticket['created_at'])) ?></div>
                </div>
            </div>

            <h2 class="section-label">Описание</h2>
            <p class="ticket-description mb-0"><?= nl2br(e($ticket['description'])) ?></p>

            <?php if ($ticket['photo']): ?>
                <h2 class="section-label mt-4">Фото</h2>
                <a href="<?= e(url('uploads/' . $ticket['photo'])) ?>" target="_blank" class="photo-frame">
                    <img src="<?= e(url('uploads/' . $ticket['photo'])) ?>" alt="Фото к заявке">
                    <span class="photo-zoom"><i class="bi bi-arrows-fullscreen"></i></span>
                </a>
            <?php endif; ?>
        </div>

        <div class="sd-card p-4">
            <h2 class="card-heading"><i class="bi bi-clock-history"></i> История изменений</h2>
            <ul class="timeline" id="timeline">
                <?php foreach ($history as $h): ?>
                    <li class="timeline-item">
                        <span class="timeline-dot <?= e(status_class($h['new_status'])) ?>"><i class="bi <?= e(status_icon($h['new_status'])) ?>"></i></span>
                        <div class="timeline-head">
                            <strong><?= e($h['user_name']) ?></strong>
                            <span class="role"><?= e(role_label($h['user_role'])) ?></span>
                            <span class="time"><?= e(format_date($h['created_at'])) ?></span>
                        </div>
                        <?php if ($h['new_status'] && $h['old_status'] !== $h['new_status']): ?>
                            <div class="timeline-change">
                                <?php if ($h['old_status']): ?>
                                    <?= status_badge($h['old_status']) ?><i class="bi bi-arrow-right text-muted"></i>
                                <?php endif; ?>
                                <?= status_badge($h['new_status']) ?>
                            </div>
                        <?php endif; ?>
                        <?php if ($h['comment'] !== null && $h['comment'] !== ''): ?>
                            <div class="timeline-comment"><?= nl2br(e($h['comment'])) ?></div>
                        <?php endif; ?>
                    </li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>

    <!-- Правая колонка: действия -->
    <div class="col-xl-4">
        <?php if ($can_assign): ?>
            <div class="sd-card p-4 mb-4" id="assign-card">
                <h2 class="card-heading"><i class="bi bi-person-plus"></i> Назначить исполнителя</h2>
                <form method="post" action="<?= e(url('actions/assign.php')) ?>" class="js-validate" novalidate>
                    <?= csrf_field() ?>
                    <input type="hidden" name="ticket_id" value="<?= (int)$ticket['id'] ?>">
                    <div class="field mb-3">
                        <select name="worker_id" class="form-select" required>
                            <option value="">— выберите исполнителя —</option>
                            <?php foreach ($workers as $w): ?>
                                <option value="<?= (int)$w['id'] ?>" <?= (int)$ticket['worker_id'] === (int)$w['id'] ? 'selected' : '' ?>>
                                    <?= e($w['name']) ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                        <div class="invalid-feedback">Выберите исполнителя</div>
                    </div>
                    <button type="submit" class="btn btn-gradient w-100"><i class="bi bi-person-check"></i> Назначить</button>
                </form>
            </div>
        <?php endif; ?>

        <div class="sd-card p-4 <?= $actions ? '' : 'd-none' ?>" id="status-card">
            <h2 class="card-heading"><i class="bi bi-arrow-repeat"></i> Изменить статус</h2>
            <form method="post" action="<?= e(url('actions/change_status.php')) ?>" id="status-form" novalidate>
                <?= csrf_field() ?>
                <input type="hidden" name="ticket_id" value="<?= (int)$ticket['id'] ?>">
                <div class="mb-3">
                    <label for="comment" class="form-label">Комментарий</label>
                    <textarea name="comment" id="comment" class="form-control" rows="4" maxlength="2000"
                              placeholder="Что сделано / причина отклонения"></textarea>
                    <div class="invalid-feedback" id="comment-error">Комментарий обязателен</div>
                    <div class="form-text"><i class="bi bi-info-circle"></i> При «Завершить» и «Отклонить» комментарий обязателен</div>
                </div>
                <div class="d-grid gap-2" id="status-buttons">
                    <?php foreach ($actions as $status => $label): ?>
                        <button type="submit" class="btn btn-status btn-status-<?= e($status) ?>"
                                name="status" value="<?= e($status) ?>"
                                data-requires-comment="<?= status_requires_comment($status) ? '1' : '0' ?>">
                            <i class="bi <?= e($action_icons[$status] ?? 'bi-arrow-right') ?>"></i> <?= e($label) ?>
                        </button>
                    <?php endforeach; ?>
                </div>
            </form>
        </div>

        <?php if (!$actions && !$can_assign): ?>
            <div class="sd-card p-4 note-card">
                <?php if ($user['role'] === 'user' && !is_final_status($ticket['status'])): ?>
                    <i class="bi bi-envelope-paper"></i>
                    <div><b>Следите за статусом здесь.</b><br>При каждом изменении вам придёт письмо на email.</div>
                <?php else: ?>
                    <i class="bi bi-lock"></i>
                    <div><b>Заявка закрыта.</b><br>Действия с ней больше недоступны.</div>
                <?php endif; ?>
            </div>
        <?php endif; ?>
    </div>
</div>
<?php require __DIR__ . '/includes/footer.php'; ?>
