"""
יצירת המנהל הראשון במערכת.
הרשמה דרך /register נותנת תמיד תפקיד 'user', ולכן את המנהל הראשון יוצרים מהטרמינל:

    python create_admin.py <userName> <password> <email> <name>
"""
import sys

from database import SessionLocal
import models
from security import hash_password

if len(sys.argv) != 5:
    print("שימוש: python create_admin.py <userName> <password> <email> <name>")
    sys.exit(1)

user_name, password, email, name = sys.argv[1:]

db = SessionLocal()
if db.query(models.User).filter(models.User.userName == user_name).first():
    print("שם המשתמש כבר קיים")
    sys.exit(1)

admin = models.User(name=name, email=email, userName=user_name,
                    password=hash_password(password), role="admin", is_active=True)
db.add(admin)
db.commit()
print(f"המנהל '{user_name}' נוצר בהצלחה (id={admin.id})")
db.close()
