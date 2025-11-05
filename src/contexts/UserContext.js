import React, { createContext, useState, useContext } from 'react';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const setUserWithAdminCheck = (userData) => {
    // ตรวจสอบว่าเป็น admin@gmail.com หรือไม่และกำหนด role อัตโนมัติ
    if (userData && userData.email === 'admin@gmail.com') {
      userData.role = 'admin';
    }
    setUser(userData);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <UserContext.Provider value={{ user, setUser: setUserWithAdminCheck, logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
