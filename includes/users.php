<?php
/**
 * Работа с таблицей users. Все запросы — подготовленные (prepare / execute).
 */

function find_user_by_email($email)
{
    $stmt = db()->prepare('SELECT * FROM users WHERE email = ?');
    $stmt->execute([$email]);
    return $stmt->fetch() ?: null;
}

function find_user($id)
{
    $stmt = db()->prepare('SELECT id, name, email, role FROM users WHERE id = ?');
    $stmt->execute([(int)$id]);
    return $stmt->fetch() ?: null;
}

function get_workers()
{
    $stmt = db()->prepare("SELECT id, name, email FROM users WHERE role = 'worker' ORDER BY name");
    $stmt->execute();
    return $stmt->fetchAll();
}
