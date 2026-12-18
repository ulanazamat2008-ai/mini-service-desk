/**
 * Mini Service Desk — клиентская логика (jQuery).
 *  0. Тема (светлая/тёмная) и уведомления-«тосты»
 *  1. Валидация форм на клиенте
 *  2. Живой поиск и фильтрация таблиц без перезагрузки
 *  3. Обязательный комментарий при «Завершить» / «Отклонить»
 *  4. Смена статуса через AJAX без перезагрузки страницы
 */
$(function () {

    /* ---------- Вспомогательное ---------- */

    // Экранирование текста перед вставкой в HTML (защита от XSS на клиенте)
    function escapeHtml(text) {
        return $('<div>').text(text == null ? '' : String(text)).html();
    }

    /* ---------- 0. Уведомления и тема ---------- */

    var TOAST_ICONS = {
        success: 'bi-check-circle-fill',
        danger: 'bi-x-circle-fill',
        warning: 'bi-exclamation-triangle-fill'
    };

    function hideToast($t) {
        $t.addClass('hiding');
        setTimeout(function () { $t.remove(); }, 250);
    }

    function autoHide($t) {
        setTimeout(function () { hideToast($t); }, 5000);
    }

    function showAlert(type, message) {
        var $t = $(
            '<div class="sd-toast sd-toast-' + type + '" role="alert">' +
            '<span class="ti"><i class="bi ' + (TOAST_ICONS[type] || TOAST_ICONS.warning) + '"></i></span>' +
            '<div class="tt">' + escapeHtml(message) + '</div>' +
            '<button type="button" class="tc" aria-label="Закрыть"><i class="bi bi-x-lg"></i></button></div>'
        );
        $('#toast-stack').append($t);
        autoHide($t);
    }

    $('#toast-stack').on('click', '.tc', function () {
        hideToast($(this).closest('.sd-toast'));
    });
    $('#toast-stack .sd-toast').each(function () { autoHide($(this)); });

    function syncThemeIcon() {
        var dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        $('.js-theme-toggle i').attr('class', 'bi ' + (dark ? 'bi-sun' : 'bi-moon-stars'));
    }
    syncThemeIcon();
    $('.js-theme-toggle').on('click', function () {
        var next = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-bs-theme', next);
        try { localStorage.setItem('sd-theme', next); } catch (e) { /* приватный режим */ }
        syncThemeIcon();
    });

    /* ---------- 1. Простая валидация (форма входа, назначение исполнителя) ---------- */

    $('form.js-validate').on('submit', function (e) {
        var ok = true;
        $(this).find('[required]').each(function () {
            var $f = $(this);
            var val = $.trim($f.val());
            var bad = val === '' || ($f.attr('type') === 'email' && !/^\S+@\S+\.\S+$/.test(val));
            $f.toggleClass('is-invalid', bad);
            // у поля с иконкой сообщение об ошибке лежит уровнем выше
            $f.closest('.field').find('.invalid-feedback').toggleClass('d-block', bad);
            if (bad) ok = false;
        });
        if (!ok) e.preventDefault();
    });

    $('form').on('input change', '.is-invalid', function () {
        $(this).removeClass('is-invalid').closest('.field').find('.invalid-feedback').removeClass('d-block');
    });

    // Клик по демо-аккаунту подставляет email и пароль
    $('[data-demo-email]').on('click', function (e) {
        e.preventDefault();
        $('#email').val($(this).data('demo-email')).removeClass('is-invalid');
        $('#password').val('123456').removeClass('is-invalid').focus();
        $('.auth-card .invalid-feedback').removeClass('d-block');
        $('.demo-btn').removeClass('border-primary');
        $(this).filter('.demo-btn').addClass('border-primary');
    });

    // Показать / скрыть пароль
    $('.js-pass-toggle').on('click', function () {
        var $p = $('#password');
        var show = $p.attr('type') === 'password';
        $p.attr('type', show ? 'text' : 'password');
        $(this).find('i').attr('class', 'bi ' + (show ? 'bi-eye-slash' : 'bi-eye'));
    });

    /* ---------- 1. Валидация формы создания заявки ---------- */

    var $createForm = $('#create-ticket-form');
    if ($createForm.length) {
        var $desc = $('#description');
        var $photo = $('#photo');
        var $drop = $('#dropzone');
        var MAX_PHOTO = 5 * 1024 * 1024;
        var PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

        function updateCounter() {
            var len = $desc.val().length;
            $('#desc-counter').parent().toggleClass('text-danger', len > 0 && len < 10);
            $('#desc-counter').text(len);
        }
        $desc.on('input', updateCounter);
        updateCounter();

        // Предпросмотр фото
        function showPhoto() {
            var file = $photo[0].files[0];
            var ok = file && PHOTO_TYPES.indexOf(file.type) !== -1;
            if (ok) {
                $('#photo-preview').attr('src', URL.createObjectURL(file));
                $('#photo-name').text(file.name + ' · ' + (file.size / 1024 / 1024).toFixed(2) + ' МБ');
            }
            $drop.toggleClass('has-file', !!ok).removeClass('is-invalid');
            $('#photo-error').removeClass('d-block');
        }
        $photo.on('change', showPhoto);

        $('#photo-remove').on('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            $photo.val('');
            showPhoto();
        });

        // Перетаскивание файла в зону загрузки
        $drop.on('dragover dragenter', function (e) {
            e.preventDefault();
            $drop.addClass('dragover');
        }).on('dragleave drop', function (e) {
            e.preventDefault();
            $drop.removeClass('dragover');
        }).on('drop', function (e) {
            var files = e.originalEvent.dataTransfer && e.originalEvent.dataTransfer.files;
            if (files && files.length) {
                $photo[0].files = files;
                showPhoto();
            }
        });

        $('input[name=category]').on('change', function () {
            $('#category-grid').removeClass('is-invalid');
            $('#category-error').removeClass('d-block');
        });

        $createForm.on('submit', function (e) {
            var title = $.trim($('#title').val());
            var badTitle = title.length < 3 || title.length > 150;
            $('#title').toggleClass('is-invalid', badTitle);

            var badCategory = !$('input[name=category]:checked').length;
            $('#category-grid').toggleClass('is-invalid', badCategory);
            $('#category-error').toggleClass('d-block', badCategory);

            var descLen = $.trim($desc.val()).length;
            var badDesc = descLen < 10 || descLen > 2000;
            $desc.toggleClass('is-invalid', badDesc);
            $('#desc-error').toggleClass('d-block', badDesc);

            var file = $photo[0].files[0];
            var badPhoto = !!file && (file.size > MAX_PHOTO || PHOTO_TYPES.indexOf(file.type) === -1);
            $drop.toggleClass('is-invalid', badPhoto);
            $('#photo-error').toggleClass('d-block', badPhoto);

            if (badTitle || badCategory || badDesc || badPhoto) {
                e.preventDefault();
                var $first = $createForm.find('.is-invalid').first();
                $('html, body').animate({ scrollTop: Math.max($first.offset().top - 120, 0) }, 200);
                if ($first.is('input, textarea')) $first.focus();
            } else {
                $createForm.find('button[type=submit]').prop('disabled', true)
                    .html('<span class="spinner-border spinner-border-sm"></span> Отправка...');
            }
        });

        $desc.on('input', function () { $('#desc-error').removeClass('d-block'); });
    }

    /* ---------- 2. Живой поиск и фильтры по таблице ---------- */

    var $rows = $('.sd-table tbody tr.ticket-row');

    function applyFilters() {
        var query    = $.trim($('.js-search').val() || '').toLowerCase();
        var status   = $('.js-filter-status').val() || '';
        var category = $('.js-filter-category').val() || '';
        var visible  = 0;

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

    $('.js-search').on('input', applyFilters);
    $('.js-filter-status, .js-filter-category').on('change', applyFilters);

    // Клик по карточке-счётчику — фильтр по статусу (повторный клик снимает)
    $('.js-stat, .js-stat-shortcut').on('click', function () {
        var s = $(this).data('status');
        var $sel = $('.js-filter-status');
        $sel.val($sel.val() === s ? '' : s);
        applyFilters();
    });

    $('.js-reset-filters').on('click', function () {
        $('.js-search').val('');
        $('.js-filter-status, .js-filter-category').val('');
        applyFilters();
    });

    // Клик по строке открывает заявку
    $rows.on('click', function (e) {
        if (!$(e.target).closest('a').length) {
            window.location = $(this).data('href');
        }
    });

    /* ---------- Степпер жизненного цикла заявки ---------- */

    var STEPS = [
        { key: 'new',         label: 'Новая',     icon: 'bi-inbox' },
        { key: 'assigned',    label: 'Назначена', icon: 'bi-person-check' },
        { key: 'in_progress', label: 'В работе',  icon: 'bi-gear-wide-connected' },
        { key: 'done',        label: 'Выполнена', icon: 'bi-check2-circle' }
    ];

    function renderStepper(status, prev) {
        var $s = $('#stepper');
        if (!$s.length) return;
        $s.attr('data-status', status);

        var rejected = status === 'rejected';
        // для отклонённой — шаг, на котором её отклонили, заменяется на «Отклонена»
        var idx = -1;
        $.each(STEPS, function (i, st) { if (st.key === (rejected ? prev : status)) idx = i; });
        if (rejected) idx = Math.min(Math.max(idx, 0) + 1, STEPS.length - 1);

        var html = '';
        $.each(STEPS, function (i, st) {
            var cls = 'step', icon = st.icon, label = st.label;
            if (i < idx) {
                cls += ' done';
                icon = 'bi-check-lg';
            } else if (i === idx) {
                cls += ' current';
                if (rejected) {
                    cls += ' rejected';
                    icon = 'bi-x-lg';
                    label = 'Отклонена';
                } else if (status === 'done') {
                    cls += ' final';
                    icon = 'bi-check-lg';
                }
            }
            if (rejected && i > idx) return; // после отклонения шагов нет
            html += '<div class="' + cls + '"><div class="step-dot"><i class="bi ' + icon + '"></i></div>' +
                    '<div class="step-label">' + escapeHtml(label) + '</div></div>';
        });
        $s.html(html);
    }
    renderStepper($('#stepper').data('status'), $('#stepper').data('prev'));

    /* ---------- 3 и 4. Смена статуса ---------- */

    var $statusForm = $('#status-form');
    if ($statusForm.length) {
        var $comment = $('#comment');
        var clickedButton = null;
        var ACTION_ICONS = { in_progress: 'bi-play-fill', done: 'bi-check2', rejected: 'bi-x-lg' };

        // Запоминаем, какая кнопка нажата
        $statusForm.on('click', 'button[name=status]', function () {
            clickedButton = this;
        });

        // При наведении/фокусе на «Завершить»/«Отклонить» подсвечиваем, что комментарий обязателен
        $statusForm.on('mouseenter focus', 'button[data-requires-comment=1]', function () {
            $comment.addClass('is-required').attr('required', true);
        });
        $statusForm.on('mouseleave blur', 'button[data-requires-comment=1]', function () {
            if (!$comment.hasClass('is-invalid')) {
                $comment.removeClass('is-required').removeAttr('required');
            }
        });
        $comment.on('input', function () {
            if ($.trim($comment.val()) !== '') {
                $comment.removeClass('is-invalid');
            }
        });

        $statusForm.on('submit', function (e) {
            e.preventDefault();
            if (!clickedButton) return;

            var $btn = $(clickedButton);
            var status = $btn.val();
            var requiresComment = $btn.data('requires-comment') == 1;
            var comment = $.trim($comment.val());

            // Обязательный комментарий
            if (requiresComment && comment === '') {
                $comment.attr('required', true).addClass('is-invalid is-required').focus();
                $('#comment-error').text(status === 'done'
                    ? 'Опишите, что именно было сделано'
                    : 'Укажите причину отклонения');
                return;
            }

            var data = $statusForm.serializeArray();
            data.push({ name: 'status', value: status });

            var $buttons = $statusForm.find('button').prop('disabled', true);
            var oldHtml = $btn.html();
            $btn.html('<span class="spinner-border spinner-border-sm"></span> Сохранение...');

            $.ajax({
                url: $statusForm.attr('action'),
                method: 'POST',
                data: $.param(data),
                dataType: 'json'
            }).done(function (res) {
                if (!res.ok) {
                    $btn.html(oldHtml);
                    showAlert('danger', res.error || 'Ошибка');
                    return;
                }
                updateTicketView(res);
                showAlert('success', res.message);
            }).fail(function (xhr) {
                $btn.html(oldHtml);
                var msg = (xhr.responseJSON && xhr.responseJSON.error) || 'Не удалось изменить статус. Попробуйте ещё раз.';
                showAlert('danger', msg);
            }).always(function () {
                $buttons.prop('disabled', false);
                clickedButton = null;
            });
        });

        function pill(cls, label) {
            return '<span class="status-pill ' + escapeHtml(cls) + '"><span class="dot"></span>' + escapeHtml(label) + '</span>';
        }

        // Обновление страницы после успешной смены статуса
        function updateTicketView(res) {
            var h = res.history;

            // Статус и степпер
            $('#ticket-status').html(pill(res.status_class, res.status_label));
            renderStepper(res.status, h.old_status || '');

            // Новый пункт в таймлайне
            var html = '<li class="timeline-item is-new">' +
                '<span class="timeline-dot ' + escapeHtml(h.new_class) + '"><i class="bi ' + escapeHtml(h.new_icon || 'bi-dot') + '"></i></span>' +
                '<div class="timeline-head"><strong>' + escapeHtml(h.user_name) + '</strong>' +
                '<span class="role">' + escapeHtml(h.user_role) + '</span>' +
                '<span class="time">' + escapeHtml(h.date) + '</span></div>' +
                '<div class="timeline-change">' +
                (h.old_status ? pill(h.old_class, h.old_label) + '<i class="bi bi-arrow-right text-muted"></i>' : '') +
                pill(h.new_class, h.new_label) + '</div>' +
                (h.comment ? '<div class="timeline-comment">' + escapeHtml(h.comment).replace(/\n/g, '<br>') + '</div>' : '') +
                '</li>';
            $('#timeline').append(html);

            // Перерисовываем кнопки по новому статусу
            var $box = $('#status-buttons').empty();
            $.each(res.actions, function (_, a) {
                $('<button type="submit" name="status" class="btn btn-status"></button>')
                    .addClass('btn-status-' + a.status)
                    .val(a.status)
                    .attr('data-requires-comment', a.requires_comment ? '1' : '0')
                    .html('<i class="bi ' + (ACTION_ICONS[a.status] || 'bi-arrow-right') + '"></i> ' + escapeHtml(a.label))
                    .appendTo($box);
            });

            $comment.val('').removeClass('is-invalid is-required').removeAttr('required');

            if (!res.actions.length) {
                $('#status-card').addClass('d-none')
                    .after('<div class="sd-card p-4 note-card"><i class="bi bi-lock"></i>' +
                           '<div><b>Заявка закрыта.</b><br>Действия с ней больше недоступны.</div></div>');
            }
            if (res.is_final) {
                $('#assign-card').addClass('d-none');
            }
        }
    }
});
