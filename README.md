# מערכת ניהול משימות – Task Manager

מערכת לניהול משימות של צוות פיתוח, בנויה משני חלקים:

| תיקייה | מה יש בה | טכנולוגיות |
|--------|----------|------------|
| [`server/`](server/) | REST API | Python, FastAPI, PostgreSQL, SQLAlchemy, Alembic, JWT |
| [`client/`](client/) | אתר | React, Vite, React Router, axios |

## הרצה מהירה

צריך שני טרמינלים: אחד לשרת ואחד לקליינט.

**טרמינל 1 – השרת** (פירוט מלא ב-[server/README.md](server/README.md)):
```bash
cd server
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
# ליצור קובץ .env לפי .env.example
alembic upgrade head
python create_admin.py admin admin123 admin@example.com "Admin"
uvicorn main:app --reload
```
השרת רץ בכתובת http://127.0.0.1:8000 (תיעוד Swagger: http://127.0.0.1:8000/docs).

**טרמינל 2 – הקליינט** (פירוט מלא ב-[client/README.md](client/README.md)):
```bash
cd client
npm install
npm run dev
```
האתר רץ בכתובת http://localhost:5173

## מה המערכת עושה

- **כניסה ויציאה** עם JWT: access token קצר (15 דקות) ו-refresh token ארוך (7 ימים)
- **חידוש טוקן אוטומטי**: כשה-access token פג, הקליינט מחדש אותו בלי שהמשתמש מרגיש
- **יציאה אוטומטית** אחרי 15 דקות ללא פעילות
- **הרשאות לפי תפקיד**, גם בשרת וגם בקליינט:

| תפקיד | מה רואה ועושה |
|-------|----------------|
| מנהל (`admin`) | הכול: משימות, פרויקטים, ניהול משתמשים |
| מזכיר (`secretary`) | צופה בכל הנתונים, **בלי** כפתורי הוספה / עריכה / מחיקה |
| משתמש (`user`) | רק המשימות שלו, ויכול לערוך ולמחוק אותן |

- **דפי שגיאה**: 404 (דף לא קיים), 401 (צריך להתחבר מחדש), 403 (אין הרשאה)
