import type {Metadata} from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: "Alva · Administración",
  robots: {index: false, follow: false}
};

export default function AdminLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="es">
      <body className="admin">{children}</body>
    </html>
  );
}
