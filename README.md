# Student Management System

Complete student management system with REST API backend and modern SPA frontend.

## Features

- Manage student records (CRUD operations)
- Photo upload with preview
- Grade tracking (GPA 0-4 scale)
- Course enrollment
- Student status (active, inactive, graduated)
- Statistics dashboard
- Advanced search & filters
- Responsive design with dark/light mode

## Installation

1. **Database Setup**
```sql
CREATE DATABASE student_management;
USE student_management;
SOURCE database/schema.sql;
```

2. **Configure Database**
Edit `config/database.php` and set your MySQL credentials.

3. **Access Application**
```
http://localhost/student-management-system/public/
```

## Tech Stack

- **Backend:** PHP 7.4+, MySQL, PDO
- **Frontend:** HTML5, CSS3 (Grid/Flexbox), Vanilla JavaScript ES6+
- **API:** RESTful JSON API with pagination

## API Endpoints

```
GET    /api/students.php              - List students (with pagination)
GET    /api/students.php?stats=1      - Get statistics
GET    /api/students.php?id=1         - Get single student
POST   /api/students.php              - Create student
PUT    /api/students.php?id=1         - Update student
DELETE /api/students.php?id=1         - Delete student
```

## Features

- Photo upload (base64)
- Real-time search
- Filter by status, course, grade
- Sort by multiple fields
- GPA color-coded progress bars
- Statistics dashboard

## Project Preview
![Student Management System](./assets/image.png)

## License

MIT
