<?php

// Mesure indicative sur une base SQLite en mémoire, avec des données fictives.
$db = new PDO('sqlite::memory:');
$db->exec('CREATE TABLE tickets (id INTEGER PRIMARY KEY, status TEXT NOT NULL, created_at TEXT NOT NULL)');
$insert = $db->prepare('INSERT INTO tickets (status, created_at) VALUES (?, ?)');
$db->beginTransaction();
for ($i = 0; $i < 20000; $i++) {
    $insert->execute([['open', 'in_progress', 'resolved', 'closed'][$i % 4], gmdate('Y-m-d H:i:s', 1700000000 + $i)]);
}
$db->commit();
$sql = "SELECT id, status, created_at FROM tickets WHERE status = 'open' ORDER BY created_at DESC, id DESC LIMIT 20";
function measure(PDO $db, string $sql): array
{
    $plan = $db->query('EXPLAIN QUERY PLAN '.$sql)->fetchAll(PDO::FETCH_ASSOC);
    $db->query($sql)->fetchAll();
    $start = hrtime(true);
    for ($i = 0; $i < 50; $i++) {
        $db->query($sql)->fetchAll();
    }

    return ['plan' => array_column($plan, 'detail'), 'mean_ms' => round((hrtime(true) - $start) / 50 / 1e6, 3)];
}
$before = measure($db, $sql);
$db->exec('CREATE INDEX tickets_status_created_idx ON tickets (status, created_at, id)');
$after = measure($db, $sql);
echo json_encode(['rows' => 20000, 'iterations' => 50, 'before' => $before, 'after' => $after], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE).PHP_EOL;
