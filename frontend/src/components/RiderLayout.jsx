import { useState } from 'react';
import ConfirmModal from './ConfirmModal';

const RiderLayout = ({ name, onLogout, children }) => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <header className="topbar">
        <div className="brand"><span className="logo">3A</span>3A&apos;s Kitchen</div>
        <nav className="topnav">
          <span className="muted">Rider: <b>{name}</b></span>
          <button className="button secondary small" onClick={() => setConfirmOpen(true)}>Log out</button>
        </nav>
      </header>

      <main className="page">{children}</main>

      {confirmOpen && (
        <ConfirmModal
          title="Log out?"
          message="Are you sure you want to log out?"
          confirmLabel="Log out"
          cancelLabel="Cancel"
          onClose={() => setConfirmOpen(false)}
          onConfirm={onLogout}
        />
      )}
    </>
  );
};

export default RiderLayout;
