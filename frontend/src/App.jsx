import { useState, useEffect } from 'react';
import InitPortfolio from './pages/InitPortfolio';
import Dashboard from './pages/Dashboard';
import MonthlyOperation from './pages/MonthlyOperation';
import TransactionLog from './pages/TransactionLog';
import FilterTriggers from './pages/FilterTriggers';
import { getHoldings, healthCheck } from './services/api';
import { LayoutDashboard, Repeat, FileText, AlertTriangle, LogOut } from 'lucide-react';

function App() {
  const [showInit, setShowInit] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const checkPortfolio = async () => {
      try {
        await healthCheck();
        const holdings = await getHoldings();
        setShowInit(holdings.length === 0);
      } catch {
        setShowInit(true);
      }
      setIsLoaded(true);
    };
    checkPortfolio();
  }, []);

  const handleInitComplete = () => {
    setShowInit(false);
  };

  const handleLogout = () => {
    setShowInit(true);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (showInit) {
    return <InitPortfolio onComplete={handleInitComplete} />;
  }

  const tabs = [
    { id: 'dashboard', label: '仪表盘', icon: LayoutDashboard },
    { id: 'operation', label: '月度操作', icon: Repeat },
    { id: 'transactions', label: '交易日志', icon: FileText },
    { id: 'filters', label: '过滤记录', icon: AlertTriangle },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'operation':
        return <MonthlyOperation />;
      case 'transactions':
        return <TransactionLog />;
      case 'filters':
        return <FilterTriggers />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">投</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900">现金流型投资组合</h1>
            </div>
            <nav className="flex items-center space-x-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors duration-200 ${
                      activeTab === tab.id
                        ? 'bg-primary-50 text-primary-600'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon size={20} />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors duration-200 ml-2"
              >
                <LogOut size={20} />
                <span className="hidden sm:inline">重置</span>
              </button>
            </nav>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
