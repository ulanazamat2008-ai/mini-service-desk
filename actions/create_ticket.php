<?php
/** Обработчик создания заявки (только заявитель). */
require __DIR__ . '/../includes/init.php';
require_post();
$user = require_role('user');
check_csrf();

$title       = trim($_POST['title'] ?? '');
$category    = trim($_POST['category'] ?? '');
$description = trim($_POST['description'] ?? '');

// Серверная проверка (дублирует JS-проверку: клиентской проверке доверять нельзя)
$errors = [];
if (str_len($title) < 3 || str_len($title) > 150) {
    $errors[] = 'Тема должна содержать от 3 до 150 символов.';
}
if (!in_array($category, categories(), true)) {
    $errors[] = 'Выберите категорию из списка.';
}
if (str_len($description) < 10 || str_len($description) > 2000) {
    $errors[] = 'Описание должно содержать от 10 до 2000 символов.';
}

$photo = null;
if (!$errors) {
    $upload = save_uploaded_photo($_FILES['photo'] ?? null);
    if (!$upload['ok']) {
        $errors[] = $upload['error'];
    } else {
        $photo = $upload['file'];
    }
}

if ($errors) {
    $_SESSION['old_input'] = ['title' => $title, 'category' => $category, 'description' => $description];
    flash('danger', implode(' ', $errors));
    redirect('create_ticket.php');
}

$id = create_ticket($title, $description, $category, $user['id'], $photo);

flash('success', 'Заявка №' . $id . ' создана. Мы сообщим вам об изменении статуса по email.');
redirect('ticket.php?id=' . $id);
