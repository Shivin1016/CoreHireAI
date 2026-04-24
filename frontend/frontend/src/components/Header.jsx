import React, { useState, useEffect } from 'react';
import { UserCircle, LogOut, Plus } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import LoginModal from './LoginModal';
import CreateJobModal from './CreateJobModal';

const Header = () => {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isCreateJobOpen, setIsCreateJobOpen] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (data) => {
    // data is what comes from LoginModal onLogin(data)
    // Actually LoginModal sets localStorage, we just need to refresh our state
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) => 
    `${isActive ? 'text-blue-600 font-bold' : 'text-gray-500 hover:text-gray-900'} font-medium transition-colors`;

  const isAdmin = user?.role === 'admin';
  const isCandidate = user?.role === 'candidate';

  return (
    <>
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Logo area */}
            <NavLink to="/" className="flex-shrink-0 flex items-center cursor-pointer">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-2">
                <span className="text-white font-bold text-xl">U</span>
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-lg text-gray-900 tracking-tight leading-none">CoreHire AI</span>
                {isAdmin && <span className="text-[10px] font-black text-blue-600 tracking-widest uppercase">Admin</span>}
              </div>
            </NavLink>

            {/* Navigation links */}
            <nav className="hidden lg:flex space-x-6">
              <NavLink to="/" className={navLinkClass}>
                Jobs
              </NavLink>
              
              {isCandidate && (
                <>
                  <NavLink to="/user/dashboard" className={navLinkClass}>
                    My Dashboard
                  </NavLink>
                  <NavLink to="/user/applications" className={navLinkClass}>
                    My Applications
                  </NavLink>
                </>
              )}

              {isAdmin && (
                <>
                  <NavLink to="/admin/applications" className={navLinkClass}>
                    Evaluations
                  </NavLink>
                  <NavLink to="/admin/oir/create" className={navLinkClass}>
                    + OIR
                  </NavLink>
                  <NavLink to="/admin/coding/create" className={navLinkClass}>
                    + Coding
                  </NavLink>
                </>
              )}
            </nav>

            {/* Auth section */}
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  {isAdmin && (
                    <button 
                      onClick={() => setIsCreateJobOpen(true)}
                      className="hidden sm:flex items-center space-x-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 px-4 py-2 rounded-full font-medium transition-colors"
                    >
                      <Plus size={18} />
                      <span>Post a Job</span>
                    </button>
                  )}
                  
                  <div className="flex items-center space-x-4 ml-2 border-l border-gray-200 pl-4">
                    <div className="hidden sm:flex items-center text-sm font-medium text-gray-700">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mr-2">
                        {user.email?.[0].toUpperCase() || 'U'}
                      </div>
                      <div className="flex flex-col">
                         <span className="leading-none">{user.email?.split('@')[0]}</span>
                         <span className="text-[10px] text-gray-400 capitalize">{user.role}</span>
                      </div>
                    </div>
                    <button 
                      onClick={handleLogout}
                      className="p-2 text-gray-500 hover:text-red-600 transition-colors bg-gray-50 hover:bg-red-50 rounded-full"
                      title="Logout"
                    >
                      <LogOut size={20} />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="flex items-center space-x-2 bg-blue-50 text-blue-700 hover:bg-blue-100 px-4 py-2 rounded-full font-medium transition-colors"
                >
                  <UserCircle size={20} />
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <LoginModal 
        isOpen={isLoginModalOpen} 
        onClose={() => setIsLoginModalOpen(false)} 
        onLogin={handleLogin}
      />
      
      <CreateJobModal
        isOpen={isCreateJobOpen}
        onClose={() => setIsCreateJobOpen(false)}
      />
    </>
  );
};

export default Header;
