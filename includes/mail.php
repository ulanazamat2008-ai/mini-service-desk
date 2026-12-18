<?php
/**
 * Отправка email-уведомлений.
 * Режим задаётся в config/config.php (MAIL_MODE):
 *   'file' — письмо сохраняется в папку mails/ в формате .eml (открывается Outlook / Thunderbird / Блокнотом);
 *   'mail' — письмо отправляется функцией mail().
 */
function send_mail($to, $subject, $body)
{
    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $headers = 'From: ' . MAIL_FROM . "\r\n"
             . "MIME-Version: 1.0\r\n"
             . "Content-Type: text/plain; charset=UTF-8\r\n"
             . 'Content-Transfer-Encoding: 8bit';

    if (MAIL_MODE === 'mail') {
        return @mail($to, $encodedSubject, $body, $headers);
    }

    $dir = APP_ROOT . '/mails';
    if (!is_dir($dir)) {
        mkdir($dir, 0777, true);
    }
    $file = $dir . '/' . date('Y-m-d_H-i-s') . '_' . bin2hex(random_bytes(3)) . '.eml';
    $content = 'To: ' . $to . "\r\n"
             . 'Subject: ' . $encodedSubject . "\r\n"
             . 'Date: ' . date('r') . "\r\n"
             . $headers . "\r\n\r\n"
             . $body . "\r\n";

    return file_put_contents($file, $content) !== false;
}

/** Письмо исполнителю о назначении заявки. */
function notify_worker_assigned($ticket, $worker)
{
    $subject = 'Новая заявка №' . $ticket['id'];
    $body = 'Здравствуйте, ' . $worker['name'] . "!\n\n"
          . 'Вам назначена новая заявка №' . $ticket['id'] . ': ' . $ticket['title'] . "\n\n"
          . 'Категория: ' . $ticket['category'] . "\n"
          . 'Описание: ' . $ticket['description'] . "\n\n"
          . '-- Mini Service Desk';
    return send_mail($worker['email'], $subject, $body);
}

/** Письмо заявителю об изменении статуса. */
function notify_author_status($ticket, $newStatus, $comment)
{
    $subject = 'Статус заявки №' . $ticket['id'] . ' изменён';
    $body = 'Здравствуйте, ' . $ticket['author_name'] . "!\n\n"
          . 'Статус вашей заявки №' . $ticket['id'] . ' изменен на «' . status_label($newStatus) . '». '
          . 'Комментарий: ' . ($comment !== '' && $comment !== null ? $comment : '—') . "\n\n"
          . 'Тема заявки: ' . $ticket['title'] . "\n\n"
          . '-- Mini Service Desk';
    return send_mail($ticket['author_email'], $subject, $body);
}
