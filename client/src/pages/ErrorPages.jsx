import { Link } from "react-router-dom";

// קומפוננטה כללית לדף שגיאה. מקבלת props - כמו @Input() באנגולר
function ErrorPage({ code, title, message, linkTo, linkText }) {
  return (
    <div className="error-page">
      <h1>{code}</h1>
      <h2>{title}</h2>
      <p>{message}</p>
      <Link to={linkTo}>{linkText}</Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <ErrorPage
      code={404}
      title="הדף לא נמצא"
      message="הכתובת שחיפשת לא קיימת במערכת."
      linkTo="/"
      linkText="חזרה לדף הבית"
    />
  );
}

export function UnauthorizedPage() {
  return (
    <ErrorPage
      code={401}
      title="נדרשת התחברות"
      message="לא התחברת, או שזמן החיבור הסתיים."
      linkTo="/login"
      linkText="מעבר לדף הכניסה"
    />
  );
}

export function ForbiddenPage() {
  return (
    <ErrorPage
      code={403}
      title="אין הרשאה"
      message="אין לך הרשאה לצפות בדף הזה."
      linkTo="/"
      linkText="חזרה לדף הבית"
    />
  );
}