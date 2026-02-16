<?php
/**
 * Students API - CRUD & Search Operations
 * Version: 1.1 (Stable)
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Error reporting for development (consider disabling in production)
ini_set('display_errors', 1);
error_reporting(E_ALL);

// Handle CORS preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once '../config/database.php';

// Enable prepared statement emulation to support multiple named parameters
$pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, true);

$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;

/**
 * Standard API response wrapper
 */
function sendResponse($success, $message = '', $data = null, $code = 200) {
    http_response_code($code);
    echo json_encode([
        'success' => $success, 
        'message' => $message, 
        'data'    => $data
    ]);
    exit;
}

try {
    if ($method === 'GET') {
        
        // 1. Dashboard Statistics
        if (isset($_GET['stats'])) {
            $stats = [];
            $stats['total'] = (int)$pdo->query("SELECT COUNT(*) FROM students")->fetchColumn();
            $stats['by_status'] = $pdo->query("SELECT status, COUNT(*) as count FROM students GROUP BY status")->fetchAll(PDO::FETCH_ASSOC);
            $stats['avg_grade'] = round((float)$pdo->query("SELECT AVG(grade) FROM students WHERE grade IS NOT NULL")->fetchColumn(), 2);
            $stats['top_courses'] = $pdo->query("SELECT course, COUNT(*) as count FROM students GROUP BY course ORDER BY count DESC LIMIT 5")->fetchAll(PDO::FETCH_ASSOC);
            
            sendResponse(true, 'Statistics retrieved', $stats);
        }

        // 2. Fetch Single Student by ID
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM students WHERE id = :id");
            $stmt->execute([':id' => $id]);
            $student = $stmt->fetch(PDO::FETCH_ASSOC);
            sendResponse(!!$student, $student ? 'Student found' : 'Student not found', $student, $student ? 200 : 404);
        }

        // 3. Fetch Filtered & Paginated List
        $fields = "id, first_name, last_name, email, phone, course, grade, status, photo, created_at";
        $whereSql = " WHERE 1=1";
        $params = [];

        // Dynamic Search Filter
        if (!empty($_GET['search'])) {
            // Using unique parameter markers to avoid PDO conflicts
            $whereSql .= " AND (first_name LIKE :s1 OR last_name LIKE :s2 OR email LIKE :s3 OR course LIKE :s4)";
            $st = '%' . $_GET['search'] . '%';
            $params[':s1'] = $st;
            $params[':s2'] = $st;
            $params[':s3'] = $st;
            $params[':s4'] = $st;
        }

        // Status Filter
        if (!empty($_GET['status'])) {
            $whereSql .= " AND status = :status";
            $params[':status'] = $_GET['status'];
        }
        // COURSE FILTER 
        if (!empty($_GET['course'])) {
            $whereSql .= " AND course = :course_name"; 
            $params[':course_name'] = $_GET['course']; 
        }

        // Count total results for pagination headers
        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM students" . $whereSql);
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        // Sorting Logic
        $orderBy = $_GET['order_by'] ?? 'created_at';
        $orderDir = strtoupper($_GET['order_dir'] ?? 'DESC') === 'ASC' ? 'ASC' : 'DESC';
        $allowed = ['first_name', 'last_name', 'email', 'course', 'grade', 'created_at'];
        $orderSql = in_array($orderBy, $allowed) ? " ORDER BY $orderBy $orderDir" : " ORDER BY created_at DESC";

        // Pagination Calculations
        $page = (int)($_GET['page'] ?? 1);
        $limit = (int)($_GET['limit'] ?? 10);
        $offset = ($page - 1) * $limit;

        // Final Data Fetching
        $sql = "SELECT $fields FROM students" . $whereSql . $orderSql . " LIMIT :limit OFFSET :offset";
        $stmt = $pdo->prepare($sql);
        
        foreach ($params as $key => $val) {
            $stmt->bindValue($key, $val);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        sendResponse(true, 'Students list retrieved', [
            'students' => $stmt->fetchAll(PDO::FETCH_ASSOC),
            'total'    => $total,
            'page'     => $page,
            'limit'    => $limit,
            'pages'    => ceil($total / $limit)
        ]);

    } elseif ($method === 'POST') {
        // Create new record
        $input = json_decode(file_get_contents('php://input'), true);
        $sql = "INSERT INTO students (first_name, last_name, email, phone, course, grade, status, photo) 
                VALUES (:f, :l, :e, :p, :c, :g, :s, :ph)";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':f' => $input['first_name'],
            ':l' => $input['last_name'],
            ':e' => $input['email'],
            ':p' => $input['phone'] ?? null,
            ':c' => $input['course'],
            ':g' => $input['grade'] ?? null,
            ':s' => $input['status'] ?? 'active',
            ':ph' => $input['photo'] ?? null
        ]);
        sendResponse(true, 'Student created successfully', ['id' => $pdo->lastInsertId()], 201);

    } elseif ($method === 'PUT') {
        // Update existing record
        $input = json_decode(file_get_contents('php://input'), true);
        $updates = [];
        $params = [':id' => $id];
        $fieldsToUpdate = ['first_name', 'last_name', 'email', 'phone', 'course', 'grade', 'status', 'photo'];
        
        foreach ($fieldsToUpdate as $f) {
            if (isset($input[$f])) {
                $updates[] = "$f = :$f";
                $params[":$f"] = $input[$f];
            }
        }
        
        if (empty($updates)) {
            sendResponse(false, 'No fields provided for update', null, 400);
        }

        $stmt = $pdo->prepare("UPDATE students SET " . implode(', ', $updates) . " WHERE id = :id");
        $stmt->execute($params);
        sendResponse(true, 'Student updated successfully');

    } elseif ($method === 'DELETE') {
        // Delete record
        if (!$id) sendResponse(false, 'ID is required for deletion', null, 400);
        
        $stmt = $pdo->prepare("DELETE FROM students WHERE id = :id");
        $stmt->execute([':id' => $id]);
        sendResponse(true, 'Student deleted successfully');
    }

} catch (Exception $e) {
    // Return detailed error message (Useful for debugging)
    sendResponse(false, 'Server Error: ' . $e->getMessage(), null, 500);
}