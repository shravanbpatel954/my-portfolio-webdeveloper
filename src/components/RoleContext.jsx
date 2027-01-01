import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { roles } from '../data/content';

const RoleContext = createContext(null);

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};

// Holds the active role lens. `locked` = the visitor picked one; `settled` = they started
// using the page. Either one stops the auto-rotation for good.
export const RoleProvider = ({ children }) => {
  const [roleId, setRoleId] = useState(roles[0].id);
  const [locked, setLocked] = useState(false);
  const [settled, setSettled] = useState(false);

  const role = roles.find((r) => r.id === roleId) || roles[0];

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', role.accent);
    root.style.setProperty('--accent-rgb', hexToRgb(role.accent));
    root.dataset.role = role.id;
  }, [role]);

  const value = useMemo(
    () => ({
      role,
      roleId,
      locked,
      rotating: !locked && !settled,
      settle: () => setSettled(true),
      // user choice
      pickRole: (id) => {
        setLocked(true);
        setRoleId(id);
      },
      // automatic rotation
      rotateRole: (id) => setRoleId(id),
    }),
    [role, roleId, locked, settled]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
};

export const useRole = () => useContext(RoleContext);
