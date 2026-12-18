<?php
/**
 * Карточки-счётчики по статусам. Клик по карточке — фильтр таблицы по этому статусу.
 * Перед подключением задать $counts (массив статус => количество)
 * и при необходимости $hide_statuses (какие статусы не показывать).
 */
$hide_statuses = $hide_statuses ?? [];
?>
<div class="stats-grid mb-4">
    <?php foreach (statuses() as $key => $s): ?>
        <?php if (in_array($key, $hide_statuses, true)) continue; ?>
        <button type="button" class="stat-card sd-card <?= e($s[1]) ?> js-stat" data-status="<?= e($key) ?>">
            <span class="stat-icon"><i class="bi <?= e($s[2]) ?>"></i></span>
            <span class="stat-text">
                <span class="stat-value"><?= (int)($counts[$key] ?? 0) ?></span>
                <span class="stat-label"><?= e($s[0]) ?></span>
            </span>
        </button>
    <?php endforeach; ?>
</div>
