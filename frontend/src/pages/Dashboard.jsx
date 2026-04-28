import { useState, useEffect } from 'react';
import { getPortfolioStats, getFilterStatus } from '../services/api';
import { TrendingUp, DollarSign, PieChart, AlertCircle } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [filterStatus, setFilterStatus] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [statsData, filterData] = await Promise.all([
          getPortfolioStats(),
          getFilterStatus(),
        ]);
        setStats(statsData);
        setFilterStatus(filterData);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const chartData = {
    labels: stats.holdings.map((h) => h.stock_name),
    datasets: [
      {
        data: stats.holdings.map((h) => h.current_weight),
        backgroundColor: [
          '#3b82f6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#8b5cf6',
          '#06b6d4',
        ],
        borderWidth: 0,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true,
        },
      },
    },
  };

  const getReturnColor = (returnValue) => {
    if (returnValue >= 0) return 'text-success';
    return 'text-danger';
  };

  const getZoneColor = (zone) => {
    switch (zone) {
      case '加仓':
        return 'bg-green-100 text-green-800';
      case '正常':
        return 'bg-blue-100 text-blue-800';
      case '停止':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">总资产</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                ¥{stats.total_assets.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
              <DollarSign size={24} className="text-primary-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">总成本</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                ¥{stats.total_cost.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
              <PieChart size={24} className="text-gray-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">总收益率</p>
              <p className={`text-2xl font-bold mt-1 ${getReturnColor(stats.total_return)}`}>
                {stats.total_return >= 0 ? '+' : ''}
                {stats.total_return.toFixed(2)}%
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp size={24} className="text-green-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">预计年分红</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                ¥{stats.annual_dividend.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <DollarSign size={24} className="text-yellow-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">资产配置</h2>
          <div className="flex justify-center">
            <div style={{ width: '280px', height: '280px' }}>
              <Doughnut data={chartData} options={chartOptions} />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">持仓明细</h2>
          <div className="space-y-3">
            {stats.holdings.map((holding) => (
              <div key={holding.stock_code} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center text-sm font-medium text-primary-600">
                    {holding.stock_name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{holding.stock_name}</p>
                    <p className="text-sm text-gray-500">{holding.quantity}股 × ¥{holding.current_price?.toFixed(3) || '0.000'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">¥{(holding.market_value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</p>
                  <p className="text-sm text-gray-500">
                    {(holding.current_weight || 0).toFixed(1)}% / 目标{holding.target_weight?.toFixed(0) || '0'}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">标的状态</h2>
          <div className="flex items-center space-x-4 text-sm">
            <span className="flex items-center space-x-1">
              <span className="w-3 h-3 bg-green-500 rounded-full"></span>
              <span className="text-gray-600">加仓</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
              <span className="text-gray-600">正常</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-3 h-3 bg-red-500 rounded-full"></span>
              <span className="text-gray-600">停止</span>
            </span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">标的</th>
                <th className="text-center py-3 px-4 font-medium text-gray-600">状态</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">过滤原因</th>
                <th className="text-center py-3 px-4 font-medium text-gray-600">可买入</th>
              </tr>
            </thead>
            <tbody>
              {filterStatus.map((status) => (
                <tr key={status.stock_code} className="border-b border-gray-100">
                  <td className="py-3 px-4">
                    <span className="font-medium text-gray-900">{status.stock_name}</span>
                    <span className="text-gray-500 text-sm ml-2">{status.stock_code}</span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`badge ${getZoneColor(status.zone)}`}>{status.zone}</span>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-sm text-gray-600">
                      {status.first_filter_triggered ? (
                        <span className="text-red-600">{status.first_filter_reason}</span>
                      ) : (
                        <span>{status.second_filter_reason}</span>
                      )}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {status.buy_allowed ? (
                      <span className="text-success font-medium">是</span>
                    ) : (
                      <span className="text-danger font-medium">否</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {stats.annual_dividend < 10000 && (
        <div className="card bg-yellow-50 border-yellow-200">
          <div className="flex items-start space-x-3">
            <AlertCircle size={24} className="text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-yellow-800">目标提醒</h3>
              <p className="text-sm text-yellow-700 mt-1">
                当前预计年分红 ¥{stats.annual_dividend.toLocaleString()}，距离目标 ¥10,000 还差 ¥{(10000 - stats.annual_dividend).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
