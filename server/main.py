from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from database import SessionLocal
import models
import schemas
from security import (hash_password, verify_password, create_access_token,
                      create_refresh_token, decode_access_token, decode_refresh_token)

app = FastAPI(title="מערכת ניהול משימות")

# CORS: מאפשר לאתר הריאקט (שרץ על פורט 5173) לשלוח בקשות לשרת
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # הכתובת של הקליינט
    allow_credentials=True,
    allow_methods=["*"],   # כל סוגי הבקשות: GET, POST, PUT, DELETE
    allow_headers=["*"],   # כל ה-headers, כולל Authorization
)

# אומר ל-FastAPI שהטוקן מגיע ב-header:  Authorization: Bearer <token>
# tokenUrl הוא הנתיב שממנו מקבלים טוקן (בשביל כפתור Authorize ב-Swagger)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")


# תלות: פותחת סשן לכל בקשה וסוגרת בסיומה
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ========== אימות (JWT) והרשאות ==========

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> models.User:
    """קוראת את הטוקן ומחזירה את המשתמש המחובר. אין טוקן / טוקן לא תקין -> 401"""
    user_id = decode_access_token(token)
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="טוקן חסר או לא תקין",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="המשתמש לא קיים או מושבת")
    return user


def require_roles(*roles: str):
    """יוצרת תלות שמאשרת רק את התפקידים שהועברו. תפקיד אחר -> 403"""
    def checker(current_user: models.User = Depends(get_current_user)) -> models.User:
        if current_user.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="אין לך הרשאה לפעולה זו")
        return current_user
    return checker


# קיצורים נוחים:
can_read = require_roles("admin", "secretary", "user")   # כל משתמש מחובר
can_write = require_roles("admin", "user")                # מזכיר - קריאה בלבד
admin_only = require_roles("admin")


def check_owner(current_user: models.User, owner_id: int | None):
    """משתמש רגיל ניגש רק לנתונים שלו. מנהל ומזכיר - לכולם"""
    if current_user.role == "user" and owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="אין לך גישה לנתונים של משתמש אחר")


# ========== Auth ==========

@app.post("/register", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def register(user: schemas.UserRegister, db: Session = Depends(get_db)):
    """הרשמה פתוחה לכולם - תמיד מקבלים תפקיד 'user'"""
    if db.query(models.User).filter(models.User.email == user.email).first():
        raise HTTPException(status_code=400, detail="האימייל כבר קיים")
    if db.query(models.User).filter(models.User.userName == user.userName).first():
        raise HTTPException(status_code=400, detail="שם המשתמש כבר קיים")
    new_user = models.User(
        name=user.name,
        email=user.email,
        userName=user.userName,
        password=hash_password(user.password),
        role="user",
        is_active=True,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@app.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.userName == form_data.username).first()

    if not user or not user.password or not verify_password(form_data.password, user.password):
        raise HTTPException(status_code=401, detail="שם משתמש או סיסמה שגויים")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="המשתמש מושבת")

    return {
        "access_token": create_access_token(user.id, user.role),
        "refresh_token": create_refresh_token(user.id),
        "token_type": "bearer",
    }


@app.post("/refresh", response_model=schemas.Token)
def refresh(data: schemas.RefreshRequest, db: Session = Depends(get_db)):
    """מקבל refresh token ומחזיר זוג טוקנים חדש"""
    user_id = decode_refresh_token(data.refresh_token)
    if user_id is None:
        raise HTTPException(status_code=401, detail="refresh token לא תקין או שפג תוקפו")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="המשתמש לא קיים או מושבת")

    return {
        "access_token": create_access_token(user.id, user.role),
        "refresh_token": create_refresh_token(user.id),
        "token_type": "bearer",
    }


@app.get("/me", response_model=schemas.UserOut)
def get_me(current_user: models.User = Depends(get_current_user)):
    """מי אני? מחזיר את המשתמש שהטוקן שייך לו"""
    return current_user


# ========== Users ==========

@app.post("/users", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db),
                current_user: models.User = Depends(admin_only)):
    """רק מנהל יוצר משתמשים עם תפקיד לבחירה"""
    if db.query(models.User).filter(models.User.email == user.email).first():
        raise HTTPException(status_code=400, detail="האימייל כבר קיים")
    if db.query(models.User).filter(models.User.userName == user.userName).first():
        raise HTTPException(status_code=400, detail="שם המשתמש כבר קיים")
    new_user = models.User(
        name=user.name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        userName=user.userName,
        password=hash_password(user.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@app.get("/users", response_model=list[schemas.UserOut])
def get_users(db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    if current_user.role == "user":
        return [current_user]          # משתמש רגיל רואה רק את עצמו
    return db.query(models.User).all()


@app.get("/users/{user_id}", response_model=schemas.UserOut)
def get_user(user_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    check_owner(current_user, user_id)
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="המשתמש לא נמצא")
    return user


@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(admin_only)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="המשתמש לא נמצא")
    if user.tasks or user.comments:
        raise HTTPException(status_code=400, detail="לא ניתן למחוק משתמש שיש לו משימות או הערות")
    db.delete(user)
    db.commit()
    return {"message": "המשתמש נמחק"}


# ========== Projects ==========
# לפרויקט אין "בעלים", לכן: רק מנהל יוצר פרויקט,
# ומשתמש רגיל רואה רק פרויקטים שיש בהם משימה שלו.

@app.post("/projects", response_model=schemas.ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(project: schemas.ProjectCreate, db: Session = Depends(get_db),
                   current_user: models.User = Depends(admin_only)):
    new_project = models.Project(name=project.name, description=project.description)
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project


@app.get("/projects", response_model=list[schemas.ProjectOut])
def get_projects(db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    query = db.query(models.Project)
    if current_user.role == "user":
        query = query.join(models.Task).filter(models.Task.user_id == current_user.id).distinct()
    return query.all()


@app.get("/projects/{project_id}", response_model=schemas.ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="הפרויקט לא נמצא")
    if current_user.role == "user" and not any(t.user_id == current_user.id for t in project.tasks):
        raise HTTPException(status_code=403, detail="אין לך גישה לפרויקט הזה")
    return project


# ========== Tasks ==========

def get_task_or_404(task_id: int, db: Session) -> models.Task:
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="המשימה לא נמצאה")
    return task


def check_task_refs(db: Session, user_id: int | None, project_id: int | None):
    """בודקת שהמשתמש והפרויקט קיימים - כדי להחזיר 404 ברור במקום 500"""
    if user_id is not None and not db.query(models.User).filter(models.User.id == user_id).first():
        raise HTTPException(status_code=404, detail="המשתמש לא נמצא")
    if project_id is not None and not db.query(models.Project).filter(models.Project.id == project_id).first():
        raise HTTPException(status_code=404, detail="הפרויקט לא נמצא")


@app.post("/tasks", response_model=schemas.TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(task: schemas.TaskCreate, db: Session = Depends(get_db),
                current_user: models.User = Depends(can_write)):
    data = task.model_dump()
    if current_user.role == "user":
        data["user_id"] = current_user.id      # משתמש רגיל יוצר משימות רק לעצמו
    check_task_refs(db, data["user_id"], data["project_id"])
    new_task = models.Task(**data)
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return new_task


@app.get("/tasks", response_model=list[schemas.TaskOut])
def get_tasks(db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    query = db.query(models.Task)
    if current_user.role == "user":
        query = query.filter(models.Task.user_id == current_user.id)
    return query.all()


@app.get("/tasks/{task_id}", response_model=schemas.TaskOut)
def get_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    task = get_task_or_404(task_id, db)
    check_owner(current_user, task.user_id)
    return task


@app.put("/tasks/{task_id}", response_model=schemas.TaskOut)
def update_task(task_id: int, task_update: schemas.TaskUpdate, db: Session = Depends(get_db),
                current_user: models.User = Depends(can_write)):
    task = get_task_or_404(task_id, db)
    check_owner(current_user, task.user_id)
    data = task_update.model_dump(exclude_unset=True)   # רק השדות שנשלחו
    if current_user.role == "user":
        data.pop("user_id", None)                       # משתמש רגיל לא מעביר משימה למישהו אחר
    check_task_refs(db, data.get("user_id"), data.get("project_id"))
    for key, value in data.items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return task


@app.delete("/tasks/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(can_write)):
    task = get_task_or_404(task_id, db)
    check_owner(current_user, task.user_id)
    db.query(models.Comment).filter(models.Comment.task_id == task_id).delete()
    db.delete(task)
    db.commit()
    return {"message": "המשימה נמחקה"}


# ========== Comments ==========

@app.post("/comments", response_model=schemas.CommentOut, status_code=status.HTTP_201_CREATED)
def create_comment(comment: schemas.CommentCreate, db: Session = Depends(get_db),
                   current_user: models.User = Depends(can_write)):
    task = get_task_or_404(comment.task_id, db)
    check_owner(current_user, task.user_id)             # משתמש מגיב רק על משימות שלו
    new_comment = models.Comment(content=comment.content, task_id=comment.task_id,
                                 user_id=current_user.id)   # הכותב נלקח מהטוקן!
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    return new_comment


@app.get("/comments", response_model=list[schemas.CommentOut])
def get_comments(db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    query = db.query(models.Comment)
    if current_user.role == "user":
        query = query.filter(models.Comment.user_id == current_user.id)
    return query.all()


@app.get("/tasks/{task_id}/comments", response_model=list[schemas.CommentOut])
def get_task_comments(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(can_read)):
    task = get_task_or_404(task_id, db)
    check_owner(current_user, task.user_id)
    return task.comments


@app.delete("/comments/{comment_id}")
def delete_comment(comment_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(can_write)):
    comment = db.query(models.Comment).filter(models.Comment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="ההערה לא נמצאה")
    check_owner(current_user, comment.user_id)
    db.delete(comment)
    db.commit()
    return {"message": "ההערה נמחקה"}
