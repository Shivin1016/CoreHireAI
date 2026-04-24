import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Users, FilePlus, Code, LogOut, LayoutDashboard, Brain } from 'lucide-react';

const AdminLayout = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const navItems = [
    { name: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Evaluations', path: '/admin/applications', icon: Users },
    { name: 'ATS Model', path: '/admin/ats', icon: Brain },
    { name: 'Create OIR', path: '/admin/oir/create', icon: FilePlus },
    { name: 'Create Coding', path: '/admin/coding/create', icon: Code },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 w-full">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white border-r border-slate-800 hidden md:flex flex-col shrink-0 shadow-2xl">
        <div className="p-6 border-b border-slate-800 bg-slate-950">
          <h2 className="text-xl font-black text-blue-400 tracking-tight">HireStop</h2>
          <p className="text-[10px] font-black text-slate-500 tracking-widest uppercase mt-1">Admin Panel</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto mt-4">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <item.icon size={20} />
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl font-bold text-red-400 hover:bg-red-950/30 transition-all"
          >
            <LogOut size={20} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-slate-50">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
