import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const Layout = () => {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-black">
      <Sidebar />
      <div className="flex-1 flex flex-col bg-dark-100 rounded-lg my-2 mr-2 overflow-hidden relative">
        <Navbar />
        <main className="flex-1 overflow-y-auto pb-24">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
