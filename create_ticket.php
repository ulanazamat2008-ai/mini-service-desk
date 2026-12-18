<?php
require __DIR__ . '/includes/init.php';

$user = require_role('user');

// Значения, введённые до ошибки (чтобы не набирать заново)
$old = $_SESSION['old_input'] ?? ['title' => '', 'category' => '', 'description' => ''];
unset($_SESSION['old_input']);

$page_title  = 'Новая заявка';
$active_page = 'create_ticket.php';
require __DIR__ . '/includes/header.php';
?>
<div class="page-head">
    <div>
        <h1 class="page-title">Новая заявка</h1>
        <p class="page-sub">Опишите проблему — диспетчер назначит исполнителя, а вы получите уведомление</p>
    </div>
</div>

<div class="row g-4">
    <div class="col-xl-8">
        <form method="post" action="<?= e(url('actions/create_ticket.php')) ?>"
              enctype="multipart/form-data" id="create-ticket-form" class="sd-card p-4 p-md-5" novalidate>
            <?= csrf_field() ?>

            <div class="field mb-4">
                <label for="title" class="form-label">Тема <span class="req">*</span></label>
                <input type="text" class="form-control form-control-lg" id="title" name="title" maxlength="150"
                       value="<?= e($old['title']) ?>" placeholder="Например: Не работает принтер в кабинете 214" required>
                <div class="invalid-feedback">Тема должна содержать от 3 до 150 символов</div>
            </div>

            <div class="field mb-4">
                <div class="form-label">Категория <span class="req">*</span></div>
                <div class="cat-grid" id="category-grid">
                    <?php foreach (category_icons() as $c => $icon): ?>
                        <?php $id = 'cat-' . md5($c); ?>
                        <div class="cat-tile">
                            <input type="radio" name="category" id="<?= e($id) ?>" value="<?= e($c) ?>" <?= $old['category'] === $c ? 'checked' : '' ?>>
                            <label for="<?= e($id) ?>"><i class="bi <?= e($icon) ?>"></i><span><?= e($c) ?></span></label>
                        </div>
                    <?php endforeach; ?>
                </div>
                <div class="invalid-feedback" id="category-error">Выберите категорию</div>
            </div>

            <div class="field mb-4">
                <label for="description" class="form-label">Описание проблемы <span class="req">*</span></label>
                <textarea class="form-control" id="description" name="description" rows="6" maxlength="2000"
                          placeholder="Что случилось, где и с какого времени? Что уже пробовали сделать?" required><?= e($old['description']) ?></textarea>
                <div class="d-flex justify-content-between align-items-start gap-2 mt-1">
                    <div class="invalid-feedback" id="desc-error">Описание должно содержать от 10 до 2000 символов</div>
                    <small class="char-counter ms-auto"><span id="desc-counter">0</span> / 2000</small>
                </div>
            </div>

            <div class="field mb-4">
                <div class="form-label">Фото <span class="text-muted fw-normal">(необязательно)</span></div>
                <input type="file" class="visually-hidden" id="photo" name="photo" accept="image/jpeg,image/png,image/gif,image/webp">
                <label for="photo" class="dropzone" id="dropzone">
                    <span class="dz-empty">
                        <i class="bi bi-cloud-arrow-up"></i>
                        <span class="dz-title">Перетащите фото сюда или <u>выберите файл</u></span>
                        <span class="dz-hint">JPG, PNG, GIF или WEBP · до 5 МБ</span>
                    </span>
                    <span class="dz-filled">
                        <img id="photo-preview" alt="Предпросмотр">
                        <span class="dz-file"><i class="bi bi-image"></i> <span id="photo-name"></span></span>
                        <button type="button" class="btn btn-sm btn-soft-danger" id="photo-remove"><i class="bi bi-trash"></i> Убрать</button>
                    </span>
                </label>
                <div class="invalid-feedback" id="photo-error">Можно загрузить только изображение не больше 5 МБ</div>
            </div>

            <div class="d-flex flex-wrap gap-2">
                <button type="submit" class="btn btn-gradient btn-lg"><i class="bi bi-send"></i> Отправить заявку</button>
                <a href="<?= e(url('my_tickets.php')) ?>" class="btn btn-ghost btn-lg">Отмена</a>
            </div>
        </form>
    </div>

    <div class="col-xl-4">
        <div class="sd-card p-4 tips-card">
            <div class="tips-icon"><i class="bi bi-lightbulb"></i></div>
            <h2 class="h6 fw-bold mt-3">Как составить хорошую заявку</h2>
            <ul class="tips-list">
                <li><i class="bi bi-check2"></i>Коротко и понятно назовите проблему в теме</li>
                <li><i class="bi bi-check2"></i>Укажите кабинет, этаж или номер оборудования</li>
                <li><i class="bi bi-check2"></i>Напишите, с какого времени это происходит</li>
                <li><i class="bi bi-check2"></i>Приложите фото — так мастер быстрее поймёт, что взять с собой</li>
            </ul>
        </div>
        <div class="sd-card p-4 mt-4">
            <h2 class="h6 fw-bold mb-3">Что будет дальше</h2>
            <div class="mini-steps">
                <div><?= status_badge('new') ?><span>заявка создана</span></div>
                <div><?= status_badge('assigned') ?><span>диспетчер назначил мастера</span></div>
                <div><?= status_badge('in_progress') ?><span>мастер работает</span></div>
                <div><?= status_badge('done') ?><span>готово, вам придёт письмо</span></div>
            </div>
        </div>
    </div>
</div>
<?php require __DIR__ . '/includes/footer.php'; ?>
