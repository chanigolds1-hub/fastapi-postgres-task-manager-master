# מערכת ניהול משימות – Task Manager API

REST API לניהול משימות של צוות פיתוח, בנוי עם **FastAPI**, ‏**PostgreSQL**, ‏**SQLAlchemy** ו-**Alembic**.
כולל הרשמה וכניסה, הצפנת סיסמאות (bcrypt), אימות עם **JWT** והרשאות לפי תפקיד.

## הרצת הפרויקט

1. יצירת סביבה וירטואלית והתקנת התלויות:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate        # Windows  (ב-Mac/Linux: source .venv/bin/activate)
   pip install -r requirements.txt
   ```
2. יצירת מסד נתונים ריק ב-PostgreSQL (למשל `task_manager`).
3. העתקת `.env.example` לקובץ בשם `.env` ומילוי הערכים:
   ```
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/task_manager
   SECRET_KEY=a-long-random-secret-string
   ```
4. יצירת הטבלאות עם המיגרציות:
   ```bash
   alembic upgrade head
   ```
5. יצירת המנהל הראשון (הרשמה רגילה נותנת תמיד תפקיד `user`):
   ```bash
   python create_admin.py admin admin123 admin@example.com "Admin"
   ```
6. הרצת השרת:
   ```bash
   uvicorn main:app --reload
   ```
7. תיעוד ובדיקת הקריאות (Swagger): http://127.0.0.1:8000/docs

## איך ניגשים לקריאות

1. נרשמים ב-`POST /register` (או משתמשים במנהל שנוצר בשלב 5).
2. ב-Swagger לוחצים על **Authorize** 🔒 ומכניסים שם משתמש וסיסמה – Swagger מתחבר דרך `POST /login` ושולח את הטוקן בכל קריאה.
3. מחוץ ל-Swagger: שולחים `POST /login` (form-data: `username`, `password`), מקבלים `access_token` ו-`refresh_token`,
   ושולחים את ה-access token בכל קריאה ב-header:
   ```
   Authorization: Bearer <access_token>
   ```
   דוגמאות מוכנות נמצאות בקובץ `test_main.http`.
4. ה-access token תקף 15 דקות. כשהוא פג, שולחים `POST /refresh` עם גוף JSON
   `{"refresh_token": "<refresh_token>"}` ומקבלים זוג טוקנים חדש. ה-refresh token תקף 7 ימים.

בתוך ה-access token נשמרים `sub` (id המשתמש), `role` ו-`type`. הקליינט קורא מהם את התפקיד כדי להחליט מה להציג.
השרת מאפשר (CORS) בקשות מהקליינט בכתובת `http://localhost:5173`.

## תפקידים והרשאות

| תפקיד | הרשאות |
|-------|--------|
| `admin` – מנהל | גישה מלאה לכל הנתונים ולכל הפעולות |
| `secretary` – מזכיר | קריאה של כל הנתונים, ללא יצירה / עדכון / מחיקה |
| `user` – משתמש | גישה רק לנתונים שלו: המשימות שלו, ההערות שלו, והפרויקטים שיש בהם משימה שלו |

קודי תשובה:
- **401** – לא נשלח טוקן, או שהטוקן לא תקין / פג תוקף
- **403** – יש טוקן, אבל אין הרשאה לפעולה (למשל מזכיר שמנסה למחוק, או משתמש שניגש למשימה של מישהו אחר)

## Endpoints

| משאב | נתיב | מי מורשה |
|------|------|----------|
| Auth | `POST /register` | כולם (ללא טוקן) |
| Auth | `POST /login` | כולם (ללא טוקן) |
| Auth | `POST /refresh` | כולם (עם refresh token תקין) |
| Auth | `GET /me` | כל משתמש מחובר |
| Users | `POST /users` | admin |
| Users | `GET /users`, `GET /users/{id}` | admin, secretary; ‏user – רק את עצמו |
| Users | `DELETE /users/{id}` | admin |
| Projects | `POST /projects` | admin |
| Projects | `GET /projects`, `GET /projects/{id}` | admin, secretary; ‏user – פרויקטים שיש בהם משימה שלו |
| Tasks | `POST /tasks` | admin; ‏user – משימה לעצמו בלבד |
| Tasks | `GET /tasks`, `GET /tasks/{id}` | admin, secretary; ‏user – רק שלו |
| Tasks | `PUT /tasks/{id}`, `DELETE /tasks/{id}` | admin; ‏user – רק שלו |
| Comments | `POST /comments` | admin; ‏user – על משימה שלו (הכותב נלקח מהטוקן) |
| Comments | `GET /comments` | admin, secretary; ‏user – ההערות שכתב |
| Comments | `GET /tasks/{id}/comments` | admin, secretary; ‏user – משימה שלו |
| Comments | `DELETE /comments/{id}` | admin; ‏user – הערה שכתב |

## מבנה הנתונים

- **users**: id, name, email, userName, password (מוצפן), role, is_active, created_at
- **projects**: id, name, description, created_at
- **tasks**: id, title, description, status (todo / in_progress / done), priority (low / medium / high), user_id, project_id, due_date, estimated_hours, created_at
- **comments**: id, content, task_id, user_id, created_at

## מבנה הקבצים

| קובץ | תפקיד |
|------|-------|
| `main.py` | הנתיבים, האימות וההרשאות |
| `models.py` | הטבלאות (SQLAlchemy) |
| `schemas.py` | מבנה הנתונים שנכנסים ויוצאים (Pydantic) |
| `security.py` | הצפנת סיסמאות, יצירה וקריאה של access token ו-refresh token |
| `database.py` | חיבור למסד הנתונים |
| `alembic/` | מיגרציות |
| `create_admin.py` | יצירת המנהל הראשון |

## צילומי מסך

| קריאה | תוצאה |
|-------|-------|
| `GET /tasks` בלי טוקן | ![401](screenshots/01_no_token_401.png) |
| `POST /register` | ![register](screenshots/02_register_201.png) |
| `POST /projects` כמשתמש רגיל | ![403](screenshots/03_user_create_project_403.png) |
| `GET /me` | ![200](screenshots/04_me_200.png) |
| `POST /projects` כמנהל | ![201](screenshots/05_admin_create_project_201.png) |
| `GET /users` כמנהל | ![users](screenshots/06_admin_get_users_200.png) |