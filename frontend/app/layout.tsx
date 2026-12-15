import "./globals.css";
import { Store } from "lucide-react";

export const metadata = { title: "Simulador de Negocios | CEDEMI" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-background text-foreground">
        <header className="border-b-4 border-secondary bg-primary text-white">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-5">
            <Store className="text-accent" aria-hidden />
            <strong className="tracking-widest">CEDEMI</strong>
            <span className="ml-auto text-sm">ESPOCH · MIES</span>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-14">{children}</main>
      </body>
    </html>
  );
}
