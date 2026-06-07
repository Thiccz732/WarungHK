<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$file = __DIR__ . '/antrian.json';

$data = json_decode(file_get_contents('php://input'), true);
if (!$data || !isset($data['action'])) {
    echo json_encode(['ok' => false, 'msg' => 'Invalid payload']);
    exit;
}

// Baca data existing
$antrian = file_exists($file) ? json_decode(file_get_contents($file), true) : ['antrian' => [], 'riwayat' => [], 'counter' => 0, 'last_date' => ''];
if (!$antrian) {
    $antrian = ['antrian' => [], 'riwayat' => [], 'counter' => 0, 'last_date' => ''];
}

// ── Logika Cek Ganti Hari (Reset Counter Otomatis) ──
$today_date = date('Y-m-d', time() + 7 * 3600);
if (!isset($antrian['last_date']) || $antrian['last_date'] !== $today_date) {
    $antrian['counter'] = 0;
    $antrian['last_date'] = $today_date;
    file_put_contents($file, json_encode($antrian), LOCK_EX);
}

switch ($data['action']) {

    case 'add_order':
        $antrian['counter']++;
        $no = $antrian['counter'];
        $antrian['antrian'][] = [
            'no' => $no,
            'nama' => htmlspecialchars($data['nama'] ?? 'Anonim', ENT_QUOTES),
            'sambal' => htmlspecialchars($data['sambal'] ?? 'Sambal Bawang', ENT_QUOTES),
            'bungkus' => htmlspecialchars($data['bungkus'] ?? 'Makan di sini', ENT_QUOTES),
            'items' => $data['items'] ?? [],
            'total' => intval($data['total'] ?? 0),
            'status' => 'dimasak',
            'waktu' => date('H:i', time() + 7 * 3600),
        ];
        file_put_contents($file, json_encode($antrian), LOCK_EX);
        echo json_encode(['ok' => true, 'no' => $no]);
        break;

    case 'toggle_status':
        $no = intval($data['no'] ?? 0);
        foreach ($antrian['antrian'] as &$o) {
            if ($o['no'] === $no) {
                $o['status'] = $o['status'] === 'dimasak' ? 'siap' : 'dimasak';
                break;
            }
        }
        file_put_contents($file, json_encode($antrian), LOCK_EX);
        echo json_encode(['ok' => true]);
        break;

    case 'selesai':
        $no = intval($data['no'] ?? 0);
        $idx = -1;
        foreach ($antrian['antrian'] as $i => $o) {
            if ($o['no'] === $no) {
                $idx = $i;
                break;
            }
        }
        if ($idx >= 0) {
            $pesanan = $antrian['antrian'][$idx];
            $pesanan['selesai_at'] = date('d/m/Y H:i', time() + 7 * 3600) . ' WIB';
            $antrian['riwayat'][] = $pesanan;
            array_splice($antrian['antrian'], $idx, 1);
        }
        file_put_contents($file, json_encode($antrian), LOCK_EX);
        echo json_encode(['ok' => true]);
        break;

    case 'reset':
        $antrian['antrian'] = [];
        $antrian['counter'] = 0;
        $antrian['last_date'] = date('Y-m-d', time() + 7 * 3600);
        file_put_contents($file, json_encode($antrian), LOCK_EX);
        echo json_encode(['ok' => true]);
        break;

    // ── FITUR BARU: TAMBAH MENU KE MENU.JSON ──
    case 'add_menu':
        $menuFile = __DIR__ . '/menu.json';
        $currentMenu = file_exists($menuFile) ? json_decode(file_get_contents($menuFile), true) : [];
        if (!is_array($currentMenu))
            $currentMenu = [];

        $newMenu = [
            'nama' => htmlspecialchars($data['nama'] ?? 'Menu Baru', ENT_QUOTES),
            'harga' => intval($data['harga'] ?? 0),
            'deskripsi' => htmlspecialchars($data['deskripsi'] ?? '', ENT_QUOTES),
            'emoji' => htmlspecialchars($data['emoji'] ?? '🍔', ENT_QUOTES),
            'foto' => htmlspecialchars($data['foto'] ?? '', ENT_QUOTES)
        ];

        $currentMenu[] = $newMenu;
        file_put_contents($menuFile, json_encode($currentMenu, JSON_PRETTY_PRINT), LOCK_EX);
        echo json_encode(['ok' => true]);
        break;

    // ── FITUR BARU: HAPUS MENU DARI MENU.JSON ──
    case 'delete_menu':
        $menuFile = __DIR__ . '/menu.json';
        $currentMenu = file_exists($menuFile) ? json_decode(file_get_contents($menuFile), true) : [];
        if (!is_array($currentMenu))
            $currentMenu = [];

        $namaTarget = $data['nama'] ?? '';
        $filteredMenu = [];

        foreach ($currentMenu as $m) {
            if ($m['nama'] !== $namaTarget) {
                $filteredMenu[] = $m;
            }
        }

        file_put_contents($menuFile, json_encode($filteredMenu, JSON_PRETTY_PRINT), LOCK_EX);
        echo json_encode(['ok' => true]);
        break;

    default:
        echo json_encode(['ok' => false, 'msg' => 'Unknown action']);
}