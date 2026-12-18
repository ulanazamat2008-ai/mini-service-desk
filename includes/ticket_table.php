<?php
/**
 * Панель фильтров и таблица заявок (общая для всех ролей).
 * Перед подключением задать: $tickets, $show_author, $show_worker, $show_category_filter, $search_placeholder.
 * Строки содержат data-атрибуты, по которым JS фильтрует и ищет без перезагрузки.
 */
$show_author          = $show_author ?? false;
$show_worker          = $show_worker ?? false;
$show_category_filter = $show_category_filter ?? false;
$search_placeholder   = $search_placeholder ?? 'Поиск по номеру, теме, описанию...';
$colspan = 5 + ($show_author ? 1 : 0) + ($show_worker ? 1 : 0);
?>
<div class="sd-card">
    <div class="toolbar">
        <div class="search-box">
            <i class="bi bi-search"></i>
            <input type="search" class="form-control js-search" placeholder="<?= e($search_placeholder) ?>">
        </div>
        <select class="form-select js-filter-status" aria-label="Статус">
            <option value="">Все статусы</option>
            <?php foreach (statuses() as $key => $s): ?>
                <option value="<?= e($key) ?>"><?= e($s[0]) ?></option>
            <?php endforeach; ?>
        </select>
        <?php if ($show_category_filter): ?>
            <select class="form-select js-filter-category" aria-label="Категория">
                <option value="">Все категории</option>
                <?php foreach (categories() as $c): ?>
                    <option value="<?= e($c) ?>"><?= e($c) ?></option>
                <?php endforeach; ?>
            </select>
        <?php endif; ?>
        <button type="button" class="btn btn-icon js-reset-filters" title="Сбросить фильтры" aria-label="Сбросить фильтры">
            <i class="bi bi-arrow-counterclockwise"></i>
        </button>
        <div class="toolbar-count">
            Показано <b class="js-visible-count"><?= count($tickets) ?></b> из <?= count($tickets) ?>
        </div>
    </div>

    <div class="table-responsive">
        <table class="table sd-table align-middle mb-0">
            <thead>
            <tr>
                <th style="width:70px">№</th>
                <th>Заявка</th>
                <th>Категория</th>
                <?php if ($show_author): ?><th>Заявитель</th><?php endif; ?>
                <?php if ($show_worker): ?><th>Исполнитель</th><?php endif; ?>
                <th>Статус</th>
                <th>Создана</th>
            </tr>
            </thead>
            <tbody>
            <?php foreach ($tickets as $t): ?>
                <tr class="ticket-row"
                    data-status="<?= e($t['status']) ?>"
                    data-category="<?= e($t['category']) ?>"
                    data-href="<?= e(url('ticket.php?id=' . (int)$t['id'])) ?>">
                    <td><span class="ticket-id">#<?= (int)$t['id'] ?></span></td>
                    <td>
                        <a href="<?= e(url('ticket.php?id=' . (int)$t['id'])) ?>" class="ticket-title"><?= e($t['title']) ?></a>
                        <div class="ticket-desc"><?= e($t['description']) ?></div>
                    </td>
                    <td><span class="cat-chip"><i class="bi <?= e(category_icon($t['category'])) ?>"></i><?= e($t['category']) ?></span></td>
                    <?php if ($show_author): ?>
                        <td><span class="person"><?= avatar($t['author_name']) ?><?= e($t['author_name']) ?></span></td>
                    <?php endif; ?>
                    <?php if ($show_worker): ?>
                        <td>
                            <?php if ($t['worker_name']): ?>
                                <span class="person"><?= avatar($t['worker_name']) ?><?= e($t['worker_name']) ?></span>
                            <?php else: ?>
                                <span class="text-muted small"><i class="bi bi-hourglass"></i> не назначен</span>
                            <?php endif; ?>
                        </td>
                    <?php endif; ?>
                    <td><?= status_badge($t['status']) ?></td>
                    <td class="text-nowrap small">
                        <?php $ts = strtotime($t['created_at']); ?>
                        <div class="fw-medium"><?= date('d.m.Y', $ts) ?></div>
                        <div class="text-muted"><?= date('H:i', $ts) ?></div>
                    </td>
                </tr>
            <?php endforeach; ?>
            <tr class="no-results <?= $tickets ? 'd-none' : '' ?>">
                <td colspan="<?= $colspan ?>">
                    <div class="empty">
                        <i class="bi <?= $tickets ? 'bi-search' : 'bi-inbox' ?>"></i>
                        <div class="fw-semibold"><?= $tickets ? 'Ничего не найдено' : 'Заявок пока нет' ?></div>
                        <div class="small"><?= $tickets ? 'Попробуйте изменить условия поиска' : 'Здесь появятся заявки' ?></div>
                    </div>
                </td>
            </tr>
            </tbody>
        </table>
    </div>
</div>
