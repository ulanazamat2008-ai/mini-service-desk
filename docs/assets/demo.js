/**
 * Mini Service Desk — онлайн-демо (работает без сервера, на GitHub Pages).
 * Повторяет логику PHP-версии: роли, заявки, назначение, статусы, история, уведомления.
 * Данные хранятся в localStorage браузера; кнопка «Сбросить демо-данные» возвращает исходное состояние.
 */
$(function () {
    'use strict';

    var DB_KEY = 'sd-demo-v1';
    var USER_KEY = 'sd-demo-user';
    var PASSWORD = '123456';
    var MAX_PHOTO = 5 * 1024 * 1024;
    var PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    /* ===================== Справочники ===================== */

    var STATUSES = {
        new:         ['Новая',     'status-new',         'bi-inbox'],
        assigned:    ['Назначена', 'status-assigned',    'bi-person-check'],
        in_progress: ['В работе',  'status-in_progress', 'bi-gear-wide-connected'],
        done:        ['Выполнена', 'status-done',        'bi-check2-circle'],
        rejected:    ['Отклонена', 'status-rejected',    'bi-x-octagon']
    };
    var CATEGORIES = {
        'ИТ': 'bi-pc-display',
        'Сантехника': 'bi-droplet',
        'Электрика': 'bi-lightning-charge',
        'Отопление и вентиляция': 'bi-thermometer-half',
        'Мебель': 'bi-lamp',
        'Другое': 'bi-three-dots'
    };
    var ROLES = { user: 'Заявитель', dispatcher: 'Диспетчер', worker: 'Исполнитель' };
    var HOME = { user: '#/my', dispatcher: '#/dispatcher', worker: '#/worker' };
    var ACTION_ICONS = { in_progress: 'bi-play-fill', done: 'bi-check2', rejected: 'bi-x-lg' };

    /* ===================== Хранилище ===================== */

    function ago(hours) {
        return new Date(Date.now() - hours * 3600 * 1000).toISOString();
    }

    function seedData() {
        var users = [
            { id: 1, name: 'Иванов Иван Иванович',       email: 'user@example.com',       role: 'user' },
            { id: 2, name: 'Петрова Анна Сергеевна',     email: 'user2@example.com',      role: 'user' },
            { id: 3, name: 'Сидоров Пётр Алексеевич',    email: 'dispatcher@example.com', role: 'dispatcher' },
            { id: 4, name: 'Кузнецов Андрей Викторович', email: 'worker@example.com',     role: 'worker' },
            { id: 5, name: 'Ахметов Ерлан Маратович',    email: 'worker2@example.com',    role: 'worker' }
        ];
        var tickets = [
            { id: 1, title: 'Не включается принтер в кабинете 214', description: 'Принтер HP LaserJet не включается, индикатор питания не горит. Розетку проверяли — работает.', category: 'ИТ', status: 'new', author_id: 1, worker_id: null, photo: null, created_at: ago(1) },
            { id: 2, title: 'Течёт кран на кухне 2 этажа', description: 'Из-под смесителя постоянно капает вода, под раковиной лужа.', category: 'Сантехника', status: 'assigned', author_id: 2, worker_id: 5, photo: null, created_at: ago(24) },
            { id: 3, title: 'Мигает свет в переговорной', description: 'Две лампы на потолке мигают, работать невозможно.', category: 'Электрика', status: 'in_progress', author_id: 1, worker_id: 4, photo: null, created_at: ago(48) },
            { id: 4, title: 'Нет доступа к общей папке', description: 'После смены пароля не открывается сетевая папка \\\\server\\docs.', category: 'ИТ', status: 'done', author_id: 1, worker_id: 4, photo: null, created_at: ago(72) },
            { id: 5, title: 'Купить новое кресло', description: 'Прошу купить новое офисное кресло, старое неудобное.', category: 'Мебель', status: 'rejected', author_id: 2, worker_id: null, photo: null, created_at: ago(96) }
        ];
        var h = [
            [1, 1, null, 'new', 'Заявка создана', 1],
            [2, 2, null, 'new', 'Заявка создана', 24],
            [2, 3, 'new', 'assigned', 'Назначен исполнитель: Ахметов Ерлан Маратович', 20],
            [3, 1, null, 'new', 'Заявка создана', 48],
            [3, 3, 'new', 'assigned', 'Назначен исполнитель: Кузнецов Андрей Викторович', 47],
            [3, 4, 'assigned', 'in_progress', 'Заказал новые лампы, замена завтра утром.', 40],
            [4, 1, null, 'new', 'Заявка создана', 72],
            [4, 3, 'new', 'assigned', 'Назначен исполнитель: Кузнецов Андрей Викторович', 71],
            [4, 4, 'assigned', 'in_progress', null, 70],
            [4, 4, 'in_progress', 'done', 'Обновил учётные данные в диспетчере учётных данных Windows, доступ восстановлен.', 68],
            [5, 2, null, 'new', 'Заявка создана', 96],
            [5, 3, 'new', 'rejected', 'Закупка мебели не входит в обслуживание. Оформите служебную записку на имя руководителя.', 95]
        ];
        var history = h.map(function (r, i) {
            return { id: i + 1, ticket_id: r[0], user_id: r[1], old_status: r[2], new_status: r[3], comment: r[4], created_at: ago(r[5]) };
        });
        return { users: users, tickets: tickets, history: history, mails: [], next: { ticket: 6, history: history.length + 1, mail: 1 } };
    }

    var db = load();

    function load() {
        try {
            var raw = localStorage.getItem(DB_KEY);
            if (raw) {
                var data = JSON.parse(raw);
                if (data && data.users && data.tickets) return data;
            }
        } catch (e) { /* повреждённые данные — создаём заново */ }
        var fresh = seedData();
        save(fresh);
        return fresh;
    }

    function save(data) {
        try {
            localStorage.setItem(DB_KEY, JSON.stringify(data || db));
            return true;
        } catch (e) {
            return false;
        }
    }

    function resetDemo() {
        db = seedData();
        save();
    }

    function findUser(id) {
        for (var i = 0; i < db.users.length; i++) if (db.users[i].id === id) return db.users[i];
        return null;
    }
    function findTicket(id) {
        for (var i = 0; i < db.tickets.length; i++) if (db.tickets[i].id === id) return db.tickets[i];
        return null;
    }
    function currentUser() {
        var id = null;
        try { id = parseInt(localStorage.getItem(USER_KEY), 10); } catch (e) {}
        return id ? findUser(id) : null;
    }
    function setCurrentUser(u) {
        try {
            if (u) localStorage.setItem(USER_KEY, String(u.id));
            else localStorage.removeItem(USER_KEY);
        } catch (e) {}
    }

    /* ===================== Бизнес-логика (как в includes/tickets.php) ===================== */

    function isFinal(status) { return status === 'done' || status === 'rejected'; }
    function requiresComment(status) { return status === 'done' || status === 'rejected'; }

    function canView(user, t) {
        if (user.role === 'dispatcher') return true;
        if (user.role === 'user') return t.author_id === user.id;
        if (user.role === 'worker') return t.worker_id === user.id;
        return false;
    }

    function allowedActions(user, t) {
        var s = t.status, hasWorker = !!t.worker_id;
        if (user.role === 'worker' && t.worker_id === user.id) {
            if (s === 'assigned') return [['in_progress', 'Взять в работу'], ['rejected', 'Отклонить']];
            if (s === 'in_progress') return [['done', 'Завершить'], ['rejected', 'Отклонить']];
            return [];
        }
        if (user.role === 'dispatcher') {
            if (isFinal(s)) return [];
            var a = [];
            if (hasWorker && s !== 'in_progress') a.push(['in_progress', 'В работу']);
            if (hasWorker) a.push(['done', 'Выполнена']);
            a.push(['rejected', 'Отклонить']);
            return a;
        }
        return [];
    }

    function addHistory(ticketId, userId, oldStatus, newStatus, comment) {
        db.history.push({
            id: db.next.history++, ticket_id: ticketId, user_id: userId,
            old_status: oldStatus, new_status: newStatus, comment: comment, created_at: new Date().toISOString()
        });
    }

    function sendMail(to, subject, body) {
        db.mails.push({ id: db.next.mail++, to_id: to.id, to_name: to.name, to_email: to.email, subject: subject, body: body, created_at: new Date().toISOString() });
    }

    function notifyWorkerAssigned(t, worker) {
        sendMail(worker, 'Новая заявка №' + t.id,
            'Здравствуйте, ' + worker.name + '!\n\n' +
            'Вам назначена новая заявка №' + t.id + ': ' + t.title + '\n\n' +
            'Категория: ' + t.category + '\n' +
            'Описание: ' + t.description + '\n\n-- Mini Service Desk');
    }

    function notifyAuthorStatus(t, newStatus, comment) {
        var author = findUser(t.author_id);
        sendMail(author, 'Статус заявки №' + t.id + ' изменён',
            'Здравствуйте, ' + author.name + '!\n\n' +
            'Статус вашей заявки №' + t.id + ' изменен на «' + STATUSES[newStatus][0] + '». ' +
            'Комментарий: ' + (comment ? comment : '—') + '\n\n' +
            'Тема заявки: ' + t.title + '\n\n-- Mini Service Desk');
    }

    function createTicket(user, title, category, description, photo) {
        var t = {
            id: db.next.ticket++, title: title, description: description, category: category,
            status: 'new', author_id: user.id, worker_id: null, photo: photo || null, created_at: new Date().toISOString()
        };
        db.tickets.push(t);
        addHistory(t.id, user.id, null, 'new', 'Заявка создана');
        return t;
    }

    function assignWorker(user, t, workerId) {
        if (user.role !== 'dispatcher') return 'Доступ запрещён.';
        if (isFinal(t.status)) return 'Заявка закрыта, назначение невозможно.';
        var w = findUser(workerId);
        if (!w || w.role !== 'worker') return 'Выберите исполнителя из списка.';
        var old = t.status;
        t.worker_id = w.id;
        t.status = 'assigned';
        addHistory(t.id, user.id, old, 'assigned', 'Назначен исполнитель: ' + w.name);
        notifyWorkerAssigned(t, w);
        return null;
    }

    function changeStatus(user, t, newStatus, comment) {
        var ok = allowedActions(user, t).some(function (a) { return a[0] === newStatus; });
        if (!ok) return 'Это действие недоступно для текущего статуса заявки.';
        if (requiresComment(newStatus) && !comment) return 'Для этого статуса комментарий обязателен.';
        var old = t.status;
        t.status = newStatus;
        addHistory(t.id, user.id, old, newStatus, comment || null);
        notifyAuthorStatus(t, newStatus, comment);
        return null;
    }

    /* ===================== Вспомогательные функции вывода ===================== */

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function fmtDate(iso) {
        var d = new Date(iso);
        return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
    function statusPill(s) {
        var st = STATUSES[s];
        if (!st) return '';
        return '<span class="status-pill ' + st[1] + '"><span class="dot"></span>' + esc(st[0]) + '</span>';
    }
    function initials(name) {
        return String(name || '').trim().split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0); }).join('').toUpperCase();
    }
    function avatar(name, extra) {
        var h = 0, s = String(name || '');
        for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
        return '<span class="avatar avatar-c' + (h % 6) + ' ' + (extra || '') + '" title="' + esc(name) + '">' + esc(initials(name)) + '</span>';
    }
    function catIcon(c) { return CATEGORIES[c] || 'bi-tag'; }
    function countByStatus(list) {
        var c = { new: 0, assigned: 0, in_progress: 0, done: 0, rejected: 0 };
        list.forEach(function (t) { if (c[t.status] !== undefined) c[t.status]++; });
        return c;
    }

    /* ===================== Уведомления и тема ===================== */

    var TOAST_ICONS = { success: 'bi-check-circle-fill', danger: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill' };

    function toast(type, message) {
        var $t = $('<div class="sd-toast sd-toast-' + type + '" role="alert">' +
            '<span class="ti"><i class="bi ' + (TOAST_ICONS[type] || TOAST_ICONS.warning) + '"></i></span>' +
            '<div class="tt">' + esc(message) + '</div>' +
            '<button type="button" class="tc" aria-label="Закрыть"><i class="bi bi-x-lg"></i></button></div>');
        $('#toast-stack').append($t);
        setTimeout(function () { hideToast($t); }, 5000);
    }
    function hideToast($t) {
        $t.addClass('hiding');
        setTimeout(function () { $t.remove(); }, 250);
    }
    $('#toast-stack').on('click', '.tc', function () { hideToast($(this).closest('.sd-toast')); });

    function syncThemeIcon() {
        var dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        $('.js-theme-toggle i').attr('class', 'bi ' + (dark ? 'bi-sun' : 'bi-moon-stars'));
    }
    $(document).on('click', '.js-theme-toggle', function () {
        var next = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-bs-theme', next);
        try { localStorage.setItem('sd-theme', next); } catch (e) {}
        syncThemeIcon();
    });

    /* ===================== Разметка: вход ===================== */

    function loginView() {
        var demo = [
            ['user@example.com', 'Заявитель', 'bi-person'],
            ['dispatcher@example.com', 'Диспетчер', 'bi-headset'],
            ['worker@example.com', 'Исполнитель', 'bi-tools']
        ];
        var demoHtml = demo.map(function (d) {
            return '<button type="button" class="demo-btn" data-demo-email="' + d[0] + '"><i class="bi ' + d[2] + '"></i><span>' + d[1] + '</span></button>';
        }).join('');

        return '' +
            '<button class="btn btn-icon js-theme-toggle guest-theme" type="button" title="Сменить тему" aria-label="Сменить тему"><i class="bi bi-moon-stars"></i></button>' +
            '<main><div class="auth">' +
            '<section class="auth-hero"><div class="hero-grid"></div><div class="blob blob-1"></div><div class="blob blob-2"></div><div class="blob blob-3"></div>' +
            '<div class="hero-content">' +
            '<div class="brand brand-hero"><span class="brand-logo"><i class="bi bi-lightning-charge-fill"></i></span><span>Service<span class="brand-accent">Desk</span></span></div>' +
            '<h1 class="hero-title">Заявки на обслуживание <span class="text-gradient">под полным контролем</span></h1>' +
            '<p class="hero-sub">Принимайте, распределяйте и отслеживайте заявки ИТ-поддержки и ремонта в одном месте — от «Новая» до «Выполнена».</p>' +
            '<ul class="hero-features">' +
            '<li><span><i class="bi bi-diagram-3"></i></span>Прозрачный путь каждой заявки</li>' +
            '<li><span><i class="bi bi-envelope-paper"></i></span>Email-уведомления о каждом изменении</li>' +
            '<li><span><i class="bi bi-shield-check"></i></span>Роли и защищённый доступ</li></ul>' +
            '<div class="hero-preview">' +
            '<div class="hp-row"><span class="hp-id">#6</span><span class="hp-title">Не работает интернет в 305</span>' + statusPill('in_progress') + '</div>' +
            '<div class="hp-row"><span class="hp-id">#5</span><span class="hp-title">Течёт кран на кухне</span>' + statusPill('assigned') + '</div>' +
            '<div class="hp-row"><span class="hp-id">#4</span><span class="hp-title">Нет доступа к общей папке</span>' + statusPill('done') + '</div>' +
            '</div></div></section>' +
            '<section class="auth-form"><div class="auth-card">' +
            '<div class="brand brand-mobile d-lg-none"><span class="brand-logo"><i class="bi bi-lightning-charge-fill"></i></span><span>Service<span class="brand-accent">Desk</span></span></div>' +
            '<h2 class="auth-title">С возвращением 👋</h2>' +
            '<p class="text-muted mb-4">Войдите, чтобы продолжить работу с заявками</p>' +
            '<form id="login-form" novalidate>' +
            '<div class="field mb-3"><label for="email" class="form-label">Email</label>' +
            '<div class="input-icon"><i class="bi bi-envelope"></i><input type="email" class="form-control" id="email" placeholder="name@company.kz" autocomplete="username"></div>' +
            '<div class="invalid-feedback" id="email-error">Введите корректный email</div></div>' +
            '<div class="field mb-4"><label for="password" class="form-label">Пароль</label>' +
            '<div class="input-icon"><i class="bi bi-lock"></i><input type="password" class="form-control" id="password" placeholder="••••••" autocomplete="current-password">' +
            '<button type="button" class="pass-toggle js-pass-toggle" aria-label="Показать пароль"><i class="bi bi-eye"></i></button></div>' +
            '<div class="invalid-feedback" id="password-error">Введите пароль</div></div>' +
            '<button class="btn btn-gradient btn-lg w-100" type="submit">Войти <i class="bi bi-arrow-right"></i></button>' +
            '</form>' +
            '<div class="divider"><span>Демо-доступ в один клик</span></div>' +
            '<div class="demo-grid">' + demoHtml + '</div>' +
            '<p class="demo-note">Пароль у всех: <code>123456</code> · ещё аккаунты: ' +
            '<a href="#" data-demo-email="user2@example.com">user2</a>, <a href="#" data-demo-email="worker2@example.com">worker2</a></p>' +
            '<p class="login-footer-note"><i class="bi bi-info-circle"></i> Онлайн-демо: данные хранятся в вашем браузере.<br>' +
            '<a href="https://github.com/ulanazamat2008-ai/mini-service-desk" target="_blank" rel="noopener">Исходный код PHP-версии на GitHub</a></p>' +
            '</div></section></div></main>';
    }

    /* ===================== Разметка: оболочка приложения ===================== */

    function menuFor(user) {
        var m = [];
        if (user.role === 'user') m = [['#/my', 'Мои заявки', 'bi-grid-1x2'], ['#/create', 'Создать заявку', 'bi-plus-circle']];
        if (user.role === 'dispatcher') m = [['#/dispatcher', 'Все заявки', 'bi-kanban']];
        if (user.role === 'worker') m = [['#/worker', 'Мои задачи', 'bi-list-task']];
        m.push(['#/mail', 'Почта', 'bi-envelope-paper']);
        return m;
    }

    function shellView(user) {
        var nav = menuFor(user).map(function (i) {
            return '<a class="nav-link" href="' + i[0] + '" data-route="' + i[0] + '"><i class="bi ' + i[2] + '"></i><span>' + esc(i[1]) + '</span>' +
                (i[0] === '#/mail' ? '<span class="badge-count d-none" id="mail-count"></span>' : '') + '</a>';
        }).join('');

        return '' +
            '<aside class="sidebar offcanvas-lg offcanvas-start" id="sidebar" tabindex="-1" aria-label="Меню"><div class="sidebar-inner">' +
            '<div class="d-flex align-items-center justify-content-between">' +
            '<a class="brand" href="' + HOME[user.role] + '"><span class="brand-logo"><i class="bi bi-lightning-charge-fill"></i></span><span>Service<span class="brand-accent">Desk</span></span></a>' +
            '<button type="button" class="btn-close btn-close-white d-lg-none mb-4" data-bs-dismiss="offcanvas" data-bs-target="#sidebar" aria-label="Закрыть"></button></div>' +
            '<div class="sidebar-label">Навигация</div><nav class="nav flex-column">' + nav + '</nav>' +
            '<div class="sidebar-promo"><i class="bi bi-bell"></i><div>Уведомления об изменениях приходят на <b>email</b> — в демо они видны в разделе «Почта»</div></div>' +
            '<div class="sidebar-footer">' +
            '<div class="user-card">' + avatar(user.name, 'avatar-lg') + '<div class="min-w-0"><div class="user-name text-truncate">' + esc(user.name) + '</div><div class="user-role">' + esc(ROLES[user.role]) + '</div></div></div>' +
            '<button type="button" class="btn btn-reset-demo w-100 js-reset-demo"><i class="bi bi-arrow-counterclockwise"></i> <span>Сбросить демо-данные</span></button>' +
            '<button type="button" class="btn btn-logout w-100 js-logout"><i class="bi bi-box-arrow-right"></i> Выйти</button>' +
            '</div></div></aside>' +
            '<div class="app-main">' +
            '<header class="topbar">' +
            '<button class="btn btn-icon d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#sidebar" aria-label="Открыть меню"><i class="bi bi-list"></i></button>' +
            '<div class="topbar-crumbs"><span class="text-muted d-none d-sm-inline">Mini Service Desk</span><i class="bi bi-chevron-right text-muted small d-none d-sm-inline"></i><span class="fw-semibold" id="crumb-title"></span></div>' +
            '<div class="ms-auto d-flex align-items-center gap-2">' +
            '<span class="demo-chip d-none d-md-inline-flex" title="Данные хранятся в вашем браузере"><i class="bi bi-stars"></i>Демо</span>' +
            '<button class="btn btn-icon js-theme-toggle" type="button" title="Сменить тему" aria-label="Сменить тему"><i class="bi bi-moon-stars"></i></button>' +
            '<span class="role-chip d-none d-md-inline-flex"><i class="bi bi-person-badge"></i>' + esc(ROLES[user.role]) + '</span>' +
            '</div></header>' +
            '<main class="content" id="page"></main>' +
            '<footer class="app-footer">Mini Service Desk · ' + new Date().getFullYear() + ' · Система заявок на обслуживание · онлайн-демо</footer>' +
            '</div>';
    }

    /* ===================== Разметка: компоненты ===================== */

    function statsView(counts, hide) {
        hide = hide || [];
        return '<div class="stats-grid mb-4">' + Object.keys(STATUSES).filter(function (k) { return hide.indexOf(k) === -1; }).map(function (k) {
            var s = STATUSES[k];
            return '<button type="button" class="stat-card sd-card ' + s[1] + ' js-stat" data-status="' + k + '">' +
                '<span class="stat-icon"><i class="bi ' + s[2] + '"></i></span>' +
                '<span class="stat-text"><span class="stat-value">' + counts[k] + '</span><span class="stat-label">' + s[0] + '</span></span></button>';
        }).join('') + '</div>';
    }

    function tableView(tickets, o) {
        var colspan = 5 + (o.author ? 1 : 0) + (o.worker ? 1 : 0);
        var statusOptions = Object.keys(STATUSES).map(function (k) { return '<option value="' + k + '">' + STATUSES[k][0] + '</option>'; }).join('');
        var catOptions = Object.keys(CATEGORIES).map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');

        var rows = tickets.map(function (t) {
            var a = findUser(t.author_id), w = t.worker_id ? findUser(t.worker_id) : null;
            var d = new Date(t.created_at);
            return '<tr class="ticket-row" data-status="' + t.status + '" data-category="' + esc(t.category) + '" data-href="#/ticket/' + t.id + '">' +
                '<td><span class="ticket-id">#' + t.id + '</span></td>' +
                '<td><a href="#/ticket/' + t.id + '" class="ticket-title">' + esc(t.title) + '</a><div class="ticket-desc">' + esc(t.description) + '</div></td>' +
                '<td><span class="cat-chip"><i class="bi ' + catIcon(t.category) + '"></i>' + esc(t.category) + '</span></td>' +
                (o.author ? '<td><span class="person">' + avatar(a.name) + esc(a.name) + '</span></td>' : '') +
                (o.worker ? '<td>' + (w ? '<span class="person">' + avatar(w.name) + esc(w.name) + '</span>' : '<span class="text-muted small"><i class="bi bi-hourglass"></i> не назначен</span>') + '</td>' : '') +
                '<td>' + statusPill(t.status) + '</td>' +
                '<td class="text-nowrap small"><div class="fw-medium">' + fmtDate(t.created_at).slice(0, 10) + '</div><div class="text-muted">' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '</div></td></tr>';
        }).join('');

        return '<div class="sd-card"><div class="toolbar">' +
            '<div class="search-box"><i class="bi bi-search"></i><input type="search" class="form-control js-search" placeholder="' + esc(o.placeholder || 'Поиск по номеру, теме, описанию...') + '"></div>' +
            '<select class="form-select js-filter-status" aria-label="Статус"><option value="">Все статусы</option>' + statusOptions + '</select>' +
            (o.categoryFilter ? '<select class="form-select js-filter-category" aria-label="Категория"><option value="">Все категории</option>' + catOptions + '</select>' : '') +
            '<button type="button" class="btn btn-icon js-reset-filters" title="Сбросить фильтры" aria-label="Сбросить фильтры"><i class="bi bi-arrow-counterclockwise"></i></button>' +
            '<div class="toolbar-count">Показано <b class="js-visible-count">' + tickets.length + '</b> из ' + tickets.length + '</div></div>' +
            '<div class="table-responsive"><table class="table sd-table align-middle mb-0"><thead><tr>' +
            '<th style="width:70px">№</th><th>Заявка</th><th>Категория</th>' +
            (o.author ? '<th>Заявитель</th>' : '') + (o.worker ? '<th>Исполнитель</th>' : '') +
            '<th>Статус</th><th>Создана</th></tr></thead><tbody>' + rows +
            '<tr class="no-results ' + (tickets.length ? 'd-none' : '') + '"><td colspan="' + colspan + '"><div class="empty">' +
            '<i class="bi ' + (tickets.length ? 'bi-search' : 'bi-inbox') + '"></i>' +
            '<div class="fw-semibold">' + (tickets.length ? 'Ничего не найдено' : 'Заявок пока нет') + '</div>' +
            '<div class="small">' + (tickets.length ? 'Попробуйте изменить условия поиска' : 'Здесь появятся заявки') + '</div></div></td></tr>' +
            '</tbody></table></div></div>';
    }

    function pageHead(title, sub, right) {
        return '<div class="page-head"><div><h1 class="page-title">' + esc(title) + '</h1><p class="page-sub">' + esc(sub) + '</p></div>' + (right || '') + '</div>';
    }

    function sortNewest(list) {
        return list.slice().sort(function (a, b) { return b.id - a.id; });
    }

    /* ===================== Страницы ===================== */

    function pageMy(user) {
        var list = sortNewest(db.tickets.filter(function (t) { return t.author_id === user.id; }));
        return {
            title: 'Мои заявки',
            html: pageHead('Мои заявки', 'Все ваши обращения и их текущий статус',
                '<a href="#/create" class="btn btn-gradient"><i class="bi bi-plus-lg"></i> Создать заявку</a>') +
                statsView(countByStatus(list)) + tableView(list, { worker: true })
        };
    }

    function pageDispatcher() {
        var list = sortNewest(db.tickets);
        var c = countByStatus(list);
        var right = c.new > 0 ? '<button type="button" class="btn btn-soft js-stat-shortcut" data-status="new"><i class="bi bi-inbox"></i> Ждут назначения: <b>' + c.new + '</b></button>' : '';
        return {
            title: 'Все заявки',
            html: pageHead('Все заявки', 'Распределяйте заявки между исполнителями и следите за выполнением', right) +
                statsView(c) + tableView(list, { author: true, worker: true, categoryFilter: true, placeholder: 'Поиск по номеру, теме, заявителю, исполнителю...' })
        };
    }

    function pageWorker(user) {
        var list = sortNewest(db.tickets.filter(function (t) { return t.worker_id === user.id; }));
        return {
            title: 'Мои задачи',
            html: pageHead('Мои задачи', 'Заявки, назначенные на вас') +
                statsView(countByStatus(list), ['new']) + tableView(list, { author: true, placeholder: 'Поиск по номеру, теме, заявителю...' })
        };
    }

    function pageCreate() {
        var tiles = Object.keys(CATEGORIES).map(function (c, i) {
            return '<div class="cat-tile"><input type="radio" name="category" id="cat-' + i + '" value="' + esc(c) + '">' +
                '<label for="cat-' + i + '"><i class="bi ' + CATEGORIES[c] + '"></i><span>' + esc(c) + '</span></label></div>';
        }).join('');
        return {
            title: 'Новая заявка',
            html: pageHead('Новая заявка', 'Опишите проблему — диспетчер назначит исполнителя, а вы получите уведомление') +
                '<div class="row g-4"><div class="col-xl-8">' +
                '<form id="create-ticket-form" class="sd-card p-4 p-md-5" novalidate>' +
                '<div class="field mb-4"><label for="title" class="form-label">Тема <span class="req">*</span></label>' +
                '<input type="text" class="form-control form-control-lg" id="title" maxlength="150" placeholder="Например: Не работает принтер в кабинете 214">' +
                '<div class="invalid-feedback">Тема должна содержать от 3 до 150 символов</div></div>' +
                '<div class="field mb-4"><div class="form-label">Категория <span class="req">*</span></div><div class="cat-grid" id="category-grid">' + tiles + '</div>' +
                '<div class="invalid-feedback" id="category-error">Выберите категорию</div></div>' +
                '<div class="field mb-4"><label for="description" class="form-label">Описание проблемы <span class="req">*</span></label>' +
                '<textarea class="form-control" id="description" rows="6" maxlength="2000" placeholder="Что случилось, где и с какого времени? Что уже пробовали сделать?"></textarea>' +
                '<div class="d-flex justify-content-between align-items-start gap-2 mt-1"><div class="invalid-feedback" id="desc-error">Описание должно содержать от 10 до 2000 символов</div>' +
                '<small class="char-counter ms-auto"><span id="desc-counter">0</span> / 2000</small></div></div>' +
                '<div class="field mb-4"><div class="form-label">Фото <span class="text-muted fw-normal">(необязательно)</span></div>' +
                '<input type="file" class="visually-hidden" id="photo" accept="image/jpeg,image/png,image/gif,image/webp">' +
                '<label for="photo" class="dropzone" id="dropzone"><span class="dz-empty"><i class="bi bi-cloud-arrow-up"></i>' +
                '<span class="dz-title">Перетащите фото сюда или <u>выберите файл</u></span><span class="dz-hint">JPG, PNG, GIF или WEBP · до 5 МБ</span></span>' +
                '<span class="dz-filled"><img id="photo-preview" alt="Предпросмотр"><span class="dz-file"><i class="bi bi-image"></i> <span id="photo-name"></span></span>' +
                '<button type="button" class="btn btn-sm btn-soft-danger" id="photo-remove"><i class="bi bi-trash"></i> Убрать</button></span></label>' +
                '<div class="invalid-feedback" id="photo-error">Можно загрузить только изображение не больше 5 МБ</div></div>' +
                '<div class="d-flex flex-wrap gap-2"><button type="submit" class="btn btn-gradient btn-lg"><i class="bi bi-send"></i> Отправить заявку</button>' +
                '<a href="#/my" class="btn btn-ghost btn-lg">Отмена</a></div></form></div>' +
                '<div class="col-xl-4"><div class="sd-card p-4 tips-card"><div class="tips-icon"><i class="bi bi-lightbulb"></i></div>' +
                '<h2 class="h6 fw-bold mt-3">Как составить хорошую заявку</h2><ul class="tips-list">' +
                '<li><i class="bi bi-check2"></i>Коротко и понятно назовите проблему в теме</li>' +
                '<li><i class="bi bi-check2"></i>Укажите кабинет, этаж или номер оборудования</li>' +
                '<li><i class="bi bi-check2"></i>Напишите, с какого времени это происходит</li>' +
                '<li><i class="bi bi-check2"></i>Приложите фото — так мастер быстрее поймёт, что взять с собой</li></ul></div>' +
                '<div class="sd-card p-4 mt-4"><h2 class="h6 fw-bold mb-3">Что будет дальше</h2><div class="mini-steps">' +
                '<div>' + statusPill('new') + '<span>заявка создана</span></div>' +
                '<div>' + statusPill('assigned') + '<span>диспетчер назначил мастера</span></div>' +
                '<div>' + statusPill('in_progress') + '<span>мастер работает</span></div>' +
                '<div>' + statusPill('done') + '<span>готово, вам придёт письмо</span></div></div></div></div></div>'
        };
    }

    function pageTicket(user, id, highlightLast) {
        var t = findTicket(id);
        if (!t) return errorPage(404, 'Заявка не найдена', 'Такой заявки не существует.');
        if (!canView(user, t)) return errorPage(403, 'Доступ запрещён', 'У вас нет доступа к этой заявке.');

        var author = findUser(t.author_id), worker = t.worker_id ? findUser(t.worker_id) : null;
        var history = db.history.filter(function (h) { return h.ticket_id === t.id; }).sort(function (a, b) { return a.id - b.id; });
        var actions = allowedActions(user, t);
        var canAssign = user.role === 'dispatcher' && !isFinal(t.status);
        var prev = '';
        history.forEach(function (h) { if (h.new_status === t.status) prev = h.old_status || ''; });

        var timeline = history.map(function (h, i) {
            var u = findUser(h.user_id);
            var change = '';
            if (h.new_status && h.old_status !== h.new_status) {
                change = '<div class="timeline-change">' + (h.old_status ? statusPill(h.old_status) + '<i class="bi bi-arrow-right text-muted"></i>' : '') + statusPill(h.new_status) + '</div>';
            }
            var isNew = highlightLast && i === history.length - 1 ? ' is-new' : '';
            return '<li class="timeline-item' + isNew + '"><span class="timeline-dot ' + STATUSES[h.new_status][1] + '"><i class="bi ' + STATUSES[h.new_status][2] + '"></i></span>' +
                '<div class="timeline-head"><strong>' + esc(u.name) + '</strong><span class="role">' + esc(ROLES[u.role]) + '</span><span class="time">' + fmtDate(h.created_at) + '</span></div>' +
                change + (h.comment ? '<div class="timeline-comment">' + nl2br(h.comment) + '</div>' : '') + '</li>';
        }).join('');

        var assignCard = '';
        if (canAssign) {
            var opts = db.users.filter(function (u) { return u.role === 'worker'; }).map(function (w) {
                return '<option value="' + w.id + '"' + (t.worker_id === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>';
            }).join('');
            assignCard = '<div class="sd-card p-4 mb-4" id="assign-card"><h2 class="card-heading"><i class="bi bi-person-plus"></i> Назначить исполнителя</h2>' +
                '<form id="assign-form" data-id="' + t.id + '" novalidate><div class="field mb-3"><select class="form-select" id="worker-select"><option value="">— выберите исполнителя —</option>' + opts + '</select>' +
                '<div class="invalid-feedback">Выберите исполнителя</div></div>' +
                '<button type="submit" class="btn btn-gradient w-100"><i class="bi bi-person-check"></i> Назначить</button></form></div>';
        }

        var statusCard = '';
        if (actions.length) {
            statusCard = '<div class="sd-card p-4" id="status-card"><h2 class="card-heading"><i class="bi bi-arrow-repeat"></i> Изменить статус</h2>' +
                '<form id="status-form" data-id="' + t.id + '" novalidate><div class="mb-3"><label for="comment" class="form-label">Комментарий</label>' +
                '<textarea id="comment" class="form-control" rows="4" maxlength="2000" placeholder="Что сделано / причина отклонения"></textarea>' +
                '<div class="invalid-feedback" id="comment-error">Комментарий обязателен</div>' +
                '<div class="form-text"><i class="bi bi-info-circle"></i> При «Завершить» и «Отклонить» комментарий обязателен</div></div>' +
                '<div class="d-grid gap-2" id="status-buttons">' + actions.map(function (a) {
                    return '<button type="button" class="btn btn-status btn-status-' + a[0] + '" name="status" value="' + a[0] + '" data-requires-comment="' + (requiresComment(a[0]) ? 1 : 0) + '">' +
                        '<i class="bi ' + (ACTION_ICONS[a[0]] || 'bi-arrow-right') + '"></i> ' + esc(a[1]) + '</button>';
                }).join('') + '</div></form></div>';
        }

        var note = '';
        if (!actions.length && !canAssign) {
            note = (user.role === 'user' && !isFinal(t.status))
                ? '<div class="sd-card p-4 note-card"><i class="bi bi-envelope-paper"></i><div><b>Следите за статусом здесь.</b><br>При каждом изменении вам придёт письмо на email.</div></div>'
                : '<div class="sd-card p-4 note-card"><i class="bi bi-lock"></i><div><b>Заявка закрыта.</b><br>Действия с ней больше недоступны.</div></div>';
        }

        return {
            title: 'Заявка №' + t.id,
            html: '<a href="' + HOME[user.role] + '" class="back-link"><i class="bi bi-arrow-left"></i> Назад к списку</a>' +
                '<div class="ticket-hero sd-card"><div class="ticket-hero-top"><div class="min-w-0">' +
                '<div class="ticket-hero-id">Заявка #' + t.id + ' · <i class="bi ' + catIcon(t.category) + '"></i> ' + esc(t.category) + '</div>' +
                '<h1 class="ticket-hero-title">' + esc(t.title) + '</h1></div>' +
                '<span id="ticket-status" class="status-lg">' + statusPill(t.status) + '</span></div>' +
                '<div class="stepper" id="stepper">' + stepperHtml(t.status, prev) + '</div></div>' +
                '<div class="row g-4"><div class="col-xl-8"><div class="sd-card p-4 mb-4"><div class="meta-grid mb-4">' +
                '<div class="meta-item"><div class="meta-label"><i class="bi bi-person"></i> Заявитель</div><div class="meta-value">' + avatar(author.name) + '<span>' + esc(author.name) + '</span></div></div>' +
                '<div class="meta-item"><div class="meta-label"><i class="bi bi-tools"></i> Исполнитель</div><div class="meta-value">' +
                (worker ? avatar(worker.name) + '<span>' + esc(worker.name) + '</span>' : '<span class="text-muted fw-normal">не назначен</span>') + '</div></div>' +
                '<div class="meta-item"><div class="meta-label"><i class="bi bi-calendar3"></i> Создана</div><div class="meta-value">' + fmtDate(t.created_at) + '</div></div></div>' +
                '<h2 class="section-label">Описание</h2><p class="ticket-description mb-0">' + nl2br(t.description) + '</p>' +
                (t.photo ? '<h2 class="section-label mt-4">Фото</h2><div class="photo-frame"><img src="' + t.photo + '" alt="Фото к заявке"></div>' : '') +
                '</div><div class="sd-card p-4"><h2 class="card-heading"><i class="bi bi-clock-history"></i> История изменений</h2><ul class="timeline" id="timeline">' + timeline + '</ul></div></div>' +
                '<div class="col-xl-4">' + assignCard + statusCard + note + '</div></div>'
        };
    }

    function pageMail(user, scope) {
        var all = scope === 'all';
        var list = db.mails.filter(function (m) { return all || m.to_id === user.id; }).sort(function (a, b) { return b.id - a.id; });
        var items = list.map(function (m) {
            return '<div class="sd-card mail-item"><div class="mail-head"><span class="mail-subject"><i class="bi bi-envelope text-primary me-1"></i>' + esc(m.subject) + '</span>' +
                '<span class="mail-time">' + fmtDate(m.created_at) + '</span></div>' +
                '<div class="mail-meta mb-2">Кому: <b>' + esc(m.to_name) + '</b> &lt;' + esc(m.to_email) + '&gt; · От: servicedesk@localhost</div>' +
                '<pre class="mail-body">' + esc(m.body) + '</pre></div>';
        }).join('');
        if (!list.length) {
            items = '<div class="sd-card"><div class="empty"><i class="bi bi-envelope-open"></i><div class="fw-semibold">Писем пока нет</div>' +
                '<div class="small">Письма появятся, когда диспетчер назначит исполнителя или изменится статус заявки</div></div></div>';
        }
        return {
            title: 'Почта',
            html: pageHead('Почта', 'Email-уведомления, которые отправила система',
                '<div class="mail-tabs"><button type="button" class="js-mail-scope ' + (all ? '' : 'active') + '" data-scope="me">Мне</button>' +
                '<button type="button" class="js-mail-scope ' + (all ? 'active' : '') + '" data-scope="all">Все письма</button></div>') +
                '<div class="demo-banner"><i class="bi bi-info-circle"></i><div>В PHP-версии письма отправляются через <b>mail()</b> или сохраняются в папку <b>mails/</b>. ' +
                'В онлайн-демо они показаны здесь: исполнитель получает письмо о назначении, заявитель — о каждом изменении статуса.</div></div>' +
                '<div class="mail-list">' + items + '</div>'
        };
    }

    function errorPage(code, title, text) {
        return {
            title: title,
            html: '<div class="error-page"><div class="error-icon"><i class="bi ' + (code === 403 ? 'bi-shield-lock' : 'bi-search') + '"></i></div>' +
                '<div class="error-code">' + code + '</div><h2 class="error-title">' + esc(title) + '</h2>' +
                '<p class="text-muted mb-4">' + esc(text) + '</p><a class="btn btn-gradient" href="#/"><i class="bi bi-house"></i> На главную</a></div>'
        };
    }

    /* ===================== Степпер ===================== */

    var STEPS = [['new', 'Новая', 'bi-inbox'], ['assigned', 'Назначена', 'bi-person-check'], ['in_progress', 'В работе', 'bi-gear-wide-connected'], ['done', 'Выполнена', 'bi-check2-circle']];

    function stepperHtml(status, prev) {
        var rejected = status === 'rejected', idx = -1;
        STEPS.forEach(function (st, i) { if (st[0] === (rejected ? prev : status)) idx = i; });
        if (rejected) idx = Math.min(Math.max(idx, 0) + 1, STEPS.length - 1);
        var html = '';
        STEPS.forEach(function (st, i) {
            if (rejected && i > idx) return;
            var cls = 'step', icon = st[2], label = st[1];
            if (i < idx) { cls += ' done'; icon = 'bi-check-lg'; }
            else if (i === idx) {
                cls += ' current';
                if (rejected) { cls += ' rejected'; icon = 'bi-x-lg'; label = 'Отклонена'; }
                else if (status === 'done') { cls += ' final'; icon = 'bi-check-lg'; }
            }
            html += '<div class="' + cls + '"><div class="step-dot"><i class="bi ' + icon + '"></i></div><div class="step-label">' + label + '</div></div>';
        });
        return html;
    }

    /* ===================== Маршрутизация ===================== */

    var shellFor = null;     // для какого пользователя отрисована оболочка
    var mailScope = 'me';

    function closeSidebar() {
        var el = document.getElementById('sidebar');
        if (el && window.bootstrap) {
            var oc = bootstrap.Offcanvas.getInstance(el);
            if (oc) oc.hide();
        }
    }

    function render(opts) {
        opts = opts || {};
        var user = currentUser();
        var hash = location.hash || '#/';
        var $app = $('#app');

        if (!user) {
            shellFor = null;
            $('body').removeClass('app').addClass('guest');
            document.title = 'Вход — Mini Service Desk';
            $app.html(loginView());
            syncThemeIcon();
            if (hash !== '#/login') history.replaceState(null, '', '#/login');
            return;
        }

        if (hash === '#/' || hash === '#/login' || hash === '') {
            location.replace(HOME[user.role]);
            return;
        }

        if (shellFor !== user.id) {
            $('body').removeClass('guest').addClass('app');
            $app.html(shellView(user));
            shellFor = user.id;
            syncThemeIcon();
        }
        closeSidebar();

        var page, m;
        if (hash === '#/my') page = user.role === 'user' ? pageMy(user) : null;
        else if (hash === '#/create') page = user.role === 'user' ? pageCreate() : null;
        else if (hash === '#/dispatcher') page = user.role === 'dispatcher' ? pageDispatcher() : null;
        else if (hash === '#/worker') page = user.role === 'worker' ? pageWorker(user) : null;
        else if (hash === '#/mail') page = pageMail(user, mailScope);
        else if ((m = hash.match(/^#\/ticket\/(\d+)$/))) page = pageTicket(user, parseInt(m[1], 10), opts.highlightLast);
        else page = errorPage(404, 'Страница не найдена', 'Такой страницы нет.');

        if (page === null) page = errorPage(403, 'Доступ запрещён', 'У вашей роли нет прав на просмотр этой страницы.');

        document.title = page.title + ' — Mini Service Desk';
        $('#crumb-title').text(page.title);
        $('#page').html(page.html);
        $('.sidebar .nav-link').each(function () {
            var r = $(this).data('route');
            var active = hash === r || (r === HOME[user.role] && /^#\/ticket\//.test(hash));
            $(this).toggleClass('active', active);
        });

        var mine = db.mails.filter(function (x) { return x.to_id === user.id; }).length;
        $('#mail-count').text(mine).toggleClass('d-none', mine === 0);

        if (!opts.keepScroll) window.scrollTo(0, 0);
    }

    $(window).on('hashchange', function () { render(); });

    /* ===================== Вход / выход / сброс ===================== */

    $(document).on('click', '[data-demo-email]', function (e) {
        e.preventDefault();
        $('#email').val($(this).data('demo-email')).removeClass('is-invalid');
        $('#password').val(PASSWORD).removeClass('is-invalid').focus();
        $('#email-error, #password-error').removeClass('d-block');
        $('.demo-btn').removeClass('border-primary');
        $(this).filter('.demo-btn').addClass('border-primary');
    });

    $(document).on('click', '.js-pass-toggle', function () {
        var $p = $('#password'), show = $p.attr('type') === 'password';
        $p.attr('type', show ? 'text' : 'password');
        $(this).find('i').attr('class', 'bi ' + (show ? 'bi-eye-slash' : 'bi-eye'));
    });

    $(document).on('submit', '#login-form', function (e) {
        e.preventDefault();
        var email = $.trim($('#email').val()).toLowerCase(), pass = $('#password').val();
        var badEmail = !/^\S+@\S+\.\S+$/.test(email), badPass = pass === '';
        $('#email').toggleClass('is-invalid', badEmail);
        $('#email-error').toggleClass('d-block', badEmail);
        $('#password').toggleClass('is-invalid', badPass);
        $('#password-error').toggleClass('d-block', badPass);
        if (badEmail || badPass) return;

        var u = db.users.filter(function (x) { return x.email === email; })[0];
        if (!u || pass !== PASSWORD) {
            toast('danger', 'Неверный email или пароль.');
            return;
        }
        setCurrentUser(u);
        toast('success', 'Добро пожаловать, ' + u.name + '!');
        location.hash = HOME[u.role];
        render();
    });

    $(document).on('input', '#email, #password', function () {
        $(this).removeClass('is-invalid');
        $('#' + this.id + '-error').removeClass('d-block');
    });

    $(document).on('click', '.js-logout', function () {
        closeSidebar();
        setCurrentUser(null);
        toast('success', 'Вы вышли из системы.');
        location.hash = '#/login';
        render();
    });

    var resetTimer = null;
    $(document).on('click', '.js-reset-demo', function () {
        var $b = $(this);
        if (!$b.hasClass('confirm')) {
            $b.addClass('confirm').find('span').text('Нажмите ещё раз для сброса');
            clearTimeout(resetTimer);
            resetTimer = setTimeout(function () { $b.removeClass('confirm').find('span').text('Сбросить демо-данные'); }, 4000);
            return;
        }
        resetDemo();
        var u = currentUser();
        toast('success', 'Демо-данные сброшены к исходным.');
        location.hash = u ? HOME[u.role] : '#/login';
        render();
    });

    $(document).on('click', '.js-mail-scope', function () {
        mailScope = $(this).data('scope');
        render({ keepScroll: true });
    });

    /* ===================== Поиск и фильтры ===================== */

    function applyFilters() {
        var query = $.trim($('.js-search').val() || '').toLowerCase();
        var status = $('.js-filter-status').val() || '';
        var category = $('.js-filter-category').val() || '';
        var $rows = $('.sd-table tbody tr.ticket-row'), visible = 0;
        $rows.each(function () {
            var $r = $(this);
            var match = (!status || $r.data('status') === status) &&
                        (!category || $r.data('category') === category) &&
                        (!query || $r.text().toLowerCase().indexOf(query) !== -1);
            $r.toggle(match);
            if (match) visible++;
        });
        $('.no-results').toggleClass('d-none', visible > 0 || !$rows.length);
        $('.js-visible-count').text(visible);
        $('.js-stat').removeClass('active').filter('[data-status="' + status + '"]').addClass('active');
    }

    $(document).on('input', '.js-search', applyFilters);
    $(document).on('change', '.js-filter-status, .js-filter-category', applyFilters);
    $(document).on('click', '.js-stat, .js-stat-shortcut', function () {
        var s = $(this).data('status'), $sel = $('.js-filter-status');
        $sel.val($sel.val() === s ? '' : s);
        applyFilters();
    });
    $(document).on('click', '.js-reset-filters', function () {
        $('.js-search').val('');
        $('.js-filter-status, .js-filter-category').val('');
        applyFilters();
    });
    $(document).on('click', '.ticket-row', function (e) {
        if (!$(e.target).closest('a').length) location.hash = $(this).data('href');
    });

    /* ===================== Создание заявки ===================== */

    var photoData = null;

    function readPhoto(file, done) {
        // Уменьшаем фото, чтобы оно поместилось в хранилище браузера
        var reader = new FileReader();
        reader.onload = function () {
            var img = new Image();
            img.onload = function () {
                var max = 1000, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
                var c = document.createElement('canvas');
                c.width = Math.round(w * k);
                c.height = Math.round(h * k);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                done(c.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = function () { done(null); };
            img.src = reader.result;
        };
        reader.onerror = function () { done(null); };
        reader.readAsDataURL(file);
    }

    function showPhoto(file) {
        var ok = file && PHOTO_TYPES.indexOf(file.type) !== -1 && file.size <= MAX_PHOTO;
        $('#dropzone').toggleClass('has-file', false).toggleClass('is-invalid', !!file && !ok);
        $('#photo-error').toggleClass('d-block', !!file && !ok);
        photoData = null;
        if (!ok) return;
        readPhoto(file, function (data) {
            if (!data) {
                $('#dropzone').addClass('is-invalid');
                $('#photo-error').addClass('d-block');
                return;
            }
            photoData = data;
            $('#photo-preview').attr('src', data);
            $('#photo-name').text(file.name + ' · ' + (file.size / 1024 / 1024).toFixed(2) + ' МБ');
            $('#dropzone').addClass('has-file');
        });
    }

    $(document).on('change', '#photo', function () { showPhoto(this.files[0]); });
    $(document).on('click', '#photo-remove', function (e) {
        e.preventDefault();
        e.stopPropagation();
        $('#photo').val('');
        photoData = null;
        $('#dropzone').removeClass('has-file is-invalid');
        $('#photo-error').removeClass('d-block');
    });
    $(document).on('dragover dragenter', '#dropzone', function (e) { e.preventDefault(); $(this).addClass('dragover'); });
    $(document).on('dragleave', '#dropzone', function (e) { e.preventDefault(); $(this).removeClass('dragover'); });
    $(document).on('drop', '#dropzone', function (e) {
        e.preventDefault();
        $(this).removeClass('dragover');
        var files = e.originalEvent.dataTransfer && e.originalEvent.dataTransfer.files;
        if (files && files.length) showPhoto(files[0]);
    });

    $(document).on('input', '#description', function () {
        var len = $(this).val().length;
        $('#desc-counter').text(len).parent().toggleClass('text-danger', len > 0 && len < 10);
        $('#desc-error').removeClass('d-block');
        $(this).removeClass('is-invalid');
    });
    $(document).on('input', '#title', function () { $(this).removeClass('is-invalid'); });
    $(document).on('change', 'input[name=category]', function () {
        $('#category-grid').removeClass('is-invalid');
        $('#category-error').removeClass('d-block');
    });

    $(document).on('submit', '#create-ticket-form', function (e) {
        e.preventDefault();
        var user = currentUser();
        if (!user || user.role !== 'user') return;

        var title = $.trim($('#title').val());
        var category = $('input[name=category]:checked').val() || '';
        var description = $.trim($('#description').val());
        var badTitle = title.length < 3 || title.length > 150;
        var badCategory = !CATEGORIES[category];
        var badDesc = description.length < 10 || description.length > 2000;
        var badPhoto = $('#dropzone').hasClass('is-invalid');

        $('#title').toggleClass('is-invalid', badTitle);
        $('#category-grid').toggleClass('is-invalid', badCategory);
        $('#category-error').toggleClass('d-block', badCategory);
        $('#description').toggleClass('is-invalid', badDesc);
        $('#desc-error').toggleClass('d-block', badDesc);

        if (badTitle || badCategory || badDesc || badPhoto) {
            var $first = $('#create-ticket-form .is-invalid').first();
            if ($first.length) {
                window.scrollTo({ top: Math.max($first.offset().top - 120, 0), behavior: 'smooth' });
                if ($first.is('input, textarea')) $first.focus();
            }
            return;
        }

        var t = createTicket(user, title, category, description, photoData);
        if (!save()) {
            // Фото не поместилось в хранилище браузера — сохраняем заявку без него
            t.photo = null;
            save();
            toast('warning', 'Фото слишком большое для демо-хранилища, заявка сохранена без него.');
        }
        photoData = null;
        toast('success', 'Заявка №' + t.id + ' создана. Мы сообщим вам об изменении статуса по email.');
        location.hash = '#/ticket/' + t.id;
    });

    /* ===================== Назначение исполнителя ===================== */

    $(document).on('submit', '#assign-form', function (e) {
        e.preventDefault();
        var user = currentUser(), t = findTicket(parseInt($(this).data('id'), 10));
        var wid = parseInt($('#worker-select').val(), 10);
        if (!wid) {
            $('#worker-select').addClass('is-invalid').closest('.field').find('.invalid-feedback').addClass('d-block');
            return;
        }
        var err = assignWorker(user, t, wid);
        if (err) { toast('danger', err); return; }
        save();
        toast('success', 'Исполнитель «' + findUser(wid).name + '» назначен. Ему отправлено уведомление.');
        render({ keepScroll: true, highlightLast: true });
    });
    $(document).on('change', '#worker-select', function () {
        $(this).removeClass('is-invalid').closest('.field').find('.invalid-feedback').removeClass('d-block');
    });

    /* ===================== Смена статуса ===================== */

    $(document).on('mouseenter focus', '#status-form button[data-requires-comment=1]', function () {
        $('#comment').addClass('is-required');
    });
    $(document).on('mouseleave blur', '#status-form button[data-requires-comment=1]', function () {
        if (!$('#comment').hasClass('is-invalid')) $('#comment').removeClass('is-required');
    });
    $(document).on('input', '#comment', function () {
        if ($.trim($(this).val()) !== '') $(this).removeClass('is-invalid');
    });

    $(document).on('click', '#status-form button[name=status]', function () {
        var user = currentUser();
        var t = findTicket(parseInt($('#status-form').data('id'), 10));
        var status = $(this).val();
        var comment = $.trim($('#comment').val());

        if (requiresComment(status) && comment === '') {
            $('#comment').addClass('is-invalid is-required').focus();
            $('#comment-error').text(status === 'done' ? 'Опишите, что именно было сделано' : 'Укажите причину отклонения');
            return;
        }

        var $btn = $(this), html = $btn.html();
        $('#status-form button').prop('disabled', true);
        $btn.html('<span class="spinner-border spinner-border-sm"></span> Сохранение...');

        // Небольшая задержка имитирует запрос к серверу (AJAX)
        setTimeout(function () {
            var err = changeStatus(user, t, status, comment);
            if (err) {
                $('#status-form button').prop('disabled', false);
                $btn.html(html);
                toast('danger', err);
                return;
            }
            save();
            toast('success', 'Статус изменён на «' + STATUSES[status][0] + '». Заявителю отправлено уведомление.');
            render({ keepScroll: true, highlightLast: true });
        }, 350);
    });

    /* ===================== Старт ===================== */

    render();
});
