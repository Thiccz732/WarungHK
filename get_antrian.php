<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Cache-Control: no-cache, no-store, must-revalidate');

$file = __DIR__ . '/antrian.json';
if (!file_exists($file)) {
    echo json_encode(['antrian' => [], 'riwayat' => [], 'counter' => 0]);
    exit;
}
echo file_get_contents($file);
