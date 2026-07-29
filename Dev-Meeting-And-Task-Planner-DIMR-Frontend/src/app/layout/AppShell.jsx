import React, { useState } from 'react';

import Footer from '../../components/common/Footer';
import Header from '../../components/common/Header';
import NotificationPanel from '../../components/common/NotificationPanel';
import Sidebar from '../../components/common/Sidebar';
import LayoutContext from './LayoutContext';

const AppShell = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <LayoutContext.Provider value={{ collapsed, setCollapsed }}>
      <div className="app-shell d-flex">
        <Sidebar
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        <div className={`app-shell__content d-flex flex-column position-relative flex-grow-1 ${collapsed ? 'app-shell__content--collapsed' : 'app-shell__content--expanded'}`}>
          <Header
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />

          <NotificationPanel />

          <main className="app-shell__main scroll-smooth">
            <div className="app-shell__inner">{children}</div>
          </main>
          <Footer />
        </div>
      </div>
    </LayoutContext.Provider>
  );
};

export default AppShell;
