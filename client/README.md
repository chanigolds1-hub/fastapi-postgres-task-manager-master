# Task Manager – Client (React)

הקליינט של מערכת ניהול המשימות, בנוי עם **React** ו-**Vite**.
עובד מול השרת שבתיקייה [`../server`](../server).

## הרצה

השרת צריך לרוץ קודם בכתובת `http://127.0.0.1:8000`.

```bash
npm install
npm run dev
```

האתר נפתח בכתובת http://localhost:5173

## ספריות

| ספרייה | שימוש |
|--------|-------|
| `react-router-dom` | ניתוב בין דפים והגנה על דפים |
| `axios` | בקשות לשרת, עם interceptors לטוקן |
| `jwt-decode` | קריאת ה-id וה-role מתוך הטוקן |

## איך עובד האימות

1. **כניסה**: `POST /login` מחזיר `access_token` (15 דקות) ו-`refresh_token` (7 ימים). שניהם נשמרים ב-localStorage.
2. **שליחת JWT**: interceptor של axios מוסיף לכל בקשה `Authorization: Bearer <access_token>`.
3. **הרשאות בקליינט**: התפקיד (`role`) נקרא מתוך הטוקן. לפיו מוסתרים כפתורים וקישורים, ודפים חסומים.
4. **Refresh token**: כשהשרת מחזיר 401, ה-interceptor שולח `POST /refresh`, שומר את הטוקנים החדשים ושולח שוב את הבקשה המקורית. אם גם החידוש נכשל, המשתמש מנותק ומועבר לדף 401.
5. **יציאה אוטומטית**: אחרי 15 דקות בלי תנועת עכבר, הקלדה, לחיצה או גלילה, המשתמש מנותק ורואה הודעה בדף הכניסה.

## דפים

| נתיב | דף | מי רשאי |
|------|----|---------|
| `/login` | כניסה | כולם |
| `/tasks` | משימות | כל משתמש מחובר (כפתורי עריכה ומחיקה רק ל-admin ול-user) |
| `/projects` | פרויקטים | כל משתמש מחובר (הוספה רק ל-admin) |
| `/users` | משתמשים | admin בלבד |
| `/401` | נדרשת התחברות | כולם |
| `/403` | אין הרשאה | כולם |
| כל כתובת אחרת | 404 – לא נמצא | כולם |

## מבנה הקבצים

```
src/
├── main.jsx               נקודת הכניסה: Router + AuthProvider
├── App.jsx                הגדרת כל הנתיבים
├── api.js                 axios: כתובת השרת, הוספת טוקן, חידוש טוקן ב-401
├── constants.js           תוויות בעברית לסטטוס ולעדיפות
├── index.css              עיצוב
├── auth/
│   ├── authContext.js     ה-Context ו-useAuth()
│   ├── AuthProvider.jsx   מצב המשתמש, login, logout, יציאה אוטומטית
│   └── ProtectedRoute.jsx הגנה על דפים לפי התחברות ותפקיד
├── components/
│   ├── Layout.jsx         סרגל ניווט עם כפתור יציאה
│   └── TaskForm.jsx       טופס הוספה / עריכה של משימה
└── pages/
    ├── LoginPage.jsx
    ├── TasksPage.jsx
    ├── ProjectsPage.jsx
    ├── UsersPage.jsx
    └── ErrorPages.jsx     404, 401, 403
```
