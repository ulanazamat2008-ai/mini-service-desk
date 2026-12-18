<?php
require __DIR__ . '/includes/init.php';

if (current_user()) {
    redirect(home_page_for(current_user()['role']));
}

$old_email  = $_SESSION['old_email'] ?? '';
unset($_SESSION['old_email']);
$page_title = 'Вход';
require __DIR__ . '/includes/header.php';

// Демо-аккаунты для быстрого входа (пароль у всех: 123456)
$demo = [
    ['user@example.com',       'Заявитель',   'bi-person'],
    ['dispatcher@example.com', 'Диспетчер',   'bi-headset'],
    ['worker@example.com',     'Исполнитель', 'bi-tools'],
];
?>
<div class="auth">
    <!-- Левая часть: презентация -->
    <section class="auth-hero">
        <div class="hero-grid"></div>
        <div class="blob blob-1"></div>
        <div class="blob blob-2"></div>
        <div class="blob blob-3"></div>

        <div class="hero-content">
            <div class="brand brand-hero">
                <span class="brand-logo"><i class="bi bi-lightning-charge-fill"></i></span>
                <span>Service<span class="brand-accent">Desk</span></span>
            </div>

            <h1 class="hero-title">Заявки на обслуживание <span class="text-gradient">под полным контролем</span></h1>
            <p class="hero-sub">Принимайте, распределяйте и отслеживайте заявки ИТ-поддержки и ремонта в одном месте — от «Новая» до «Выполнена».</p>

            <ul class="hero-features">
                <li><span><i class="bi bi-diagram-3"></i></span>Прозрачный путь каждой заявки</li>
                <li><span><i class="bi bi-envelope-paper"></i></span>Email-уведомления о каждом изменении</li>
                <li><span><i class="bi bi-shield-check"></i></span>Роли и защищённый доступ</li>
            </ul>

            <div class="hero-preview">
                <div class="hp-row"><span class="hp-id">#6</span><span class="hp-title">Не работает интернет в 305</span><?= status_badge('in_progress') ?></div>
                <div class="hp-row"><span class="hp-id">#5</span><span class="hp-title">Течёт кран на кухне</span><?= status_badge('assigned') ?></div>
                <div class="hp-row"><span class="hp-id">#4</span><span class="hp-title">Нет доступа к общей папке</span><?= status_badge('done') ?></div>
            </div>
        </div>
    </section>

    <!-- Правая часть: форма -->
    <section class="auth-form">
        <div class="auth-card">
            <div class="brand brand-mobile d-lg-none">
                <span class="brand-logo"><i class="bi bi-lightning-charge-fill"></i></span>
                <span>Service<span class="brand-accent">Desk</span></span>
            </div>

            <h2 class="auth-title">С возвращением 👋</h2>
            <p class="text-muted mb-4">Войдите, чтобы продолжить работу с заявками</p>

            <form method="post" action="<?= e(url('actions/login.php')) ?>" class="js-validate" novalidate>
                <?= csrf_field() ?>
                <div class="field mb-3">
                    <label for="email" class="form-label">Email</label>
                    <div class="input-icon">
                        <i class="bi bi-envelope"></i>
                        <input type="email" class="form-control" id="email" name="email"
                               value="<?= e($old_email) ?>" placeholder="name@company.kz" required autofocus>
                    </div>
                    <div class="invalid-feedback">Введите корректный email</div>
                </div>
                <div class="field mb-4">
                    <label for="password" class="form-label">Пароль</label>
                    <div class="input-icon">
                        <i class="bi bi-lock"></i>
                        <input type="password" class="form-control" id="password" name="password" placeholder="••••••" required>
                        <button type="button" class="pass-toggle js-pass-toggle" aria-label="Показать пароль"><i class="bi bi-eye"></i></button>
                    </div>
                    <div class="invalid-feedback">Введите пароль</div>
                </div>
                <button class="btn btn-gradient btn-lg w-100" type="submit">Войти <i class="bi bi-arrow-right"></i></button>
            </form>

            <div class="divider"><span>Демо-доступ в один клик</span></div>
            <div class="demo-grid">
                <?php foreach ($demo as $d): ?>
                    <button type="button" class="demo-btn" data-demo-email="<?= e($d[0]) ?>">
                        <i class="bi <?= e($d[2]) ?>"></i>
                        <span><?= e($d[1]) ?></span>
                    </button>
                <?php endforeach; ?>
            </div>
            <p class="demo-note">
                Пароль у всех: <code>123456</code> · ещё аккаунты:
                <a href="#" data-demo-email="user2@example.com">user2</a>,
                <a href="#" data-demo-email="worker2@example.com">worker2</a>
            </p>
        </div>
    </section>
</div>
<?php require __DIR__ . '/includes/footer.php'; ?>
