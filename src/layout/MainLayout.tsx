
import { useState, type ReactNode } from "react";

import Sidebar from "./Sidebar";
import Header from "./Header";

interface MainLayoutProps {
  children: ReactNode;
  activePage: string;
  onNavigate: (page: string) => void;
}

export default function MainLayout({
  children,
  activePage,
  onNavigate,
}: MainLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Navegação e fechamento do menu mobile
  function handleNavigate(page: string) {
    onNavigate(page);
    setMenuOpen(false);
  }

  return (
    <div className="min-h-dvh w-full bg-slate-50 lg:flex">

      {/* Menu lateral */}
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      {/* Área principal */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">

        {/* Cabeçalho */}
        <div className="sticky top-0 z-30">
          <Header
            title={activePage}
            onMenuClick={() => setMenuOpen(true)}
          />
        </div>

        {/* Conteúdo da página */}
        <main
          id="main-content"
          className="
            mx-auto
            w-full
            min-w-0
            max-w-[1920px]
            flex-1
            px-4
            py-5
            sm:px-6
            lg:px-8
            lg:py-6
            2xl:px-10
          "
        >
          {children}
        </main>

      </div>
    </div>
  );
}
