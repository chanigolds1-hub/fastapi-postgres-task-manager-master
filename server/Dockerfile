# 1. מתחילים מ"קופסה" שכבר יש בה פייתון
FROM python:3.13-slim

# 2. התיקייה שבה נעבוד בתוך הקופסה
WORKDIR /app

# 3. מעתיקים קודם רק את רשימת הספריות ומתקינים
#    (ככה בבנייה הבאה Docker לא יתקין שוב אם הרשימה לא השתנתה - יותר מהר)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 4. מעתיקים את כל שאר הקוד
COPY . .

# 5. 🔒 אבטחה: לא להריץ את השרת כמנהל-על (root)
RUN useradd --create-home appuser
USER appuser

# 6. השרת מאזין בפורט 8000
EXPOSE 8000

# 7. מה קורה כשמפעילים: מעדכנים טבלאות (alembic) ומריצים את השרת
#    0.0.0.0 = לקבל בקשות גם מחוץ לקופסה
CMD ["sh", "-c", "alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port 8000"]