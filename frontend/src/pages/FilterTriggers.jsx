import { useState, useEffect } from 'react';
import { getFilterStatus, getFilterTriggers } from '../services/api';
import { AlertTriangle, Shield, TrendingUp, CheckCircle, XCircle } from 'lucide-react';

function FilterTriggers() {
  const [filterStatus, setFilterStatus] = useState([]);
  const [triggers, setTriggers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [status, triggerData] = await Promise.all([
          getFilterStatus(),
          getFilterTriggers(),
        ]);
        setFilterStatus(status);
        setTriggers(triggerData);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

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

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <Shield size={20} className="text-primary-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">实时过滤状态</h2>
              <p className="text-sm text-gray-500">当前各标的的过滤触发情况</p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">标的</th>
                <th className="text-center py-3 px-4 font-medium text-gray-600">风控过滤</th>
                <th className="text-center py-3 px-4 font-medium text-gray-600">估值状态</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">详细原因</th>
                <th className="text-center py-3 px-4 font-medium text-gray-600">可买入</th>
              </tr>
            </thead>
            <tbody>
              {filterStatus.map((status) => (
                <tr key={status.stock_code} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <span className="font-medium text-gray-900">{status.stock_name}</span>
                    <span className="text-gray-500 text-sm ml-2">{status.stock_code}</span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {status.first_filter_triggered ? (
                      <div className="flex items-center justify-center space-x-1">
                        <XCircle size={18} className="text-danger" />
                        <span className="text-danger text-sm">触发</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center space-x-1">
                        <CheckCircle size={18} className="text-success" />
                        <span className="text-success text-sm">通过</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`badge ${getZoneColor(status.zone)}`}>{status.zone}</span>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-sm">
                      {status.first_filter_triggered ? (
                        <span className="text-red-600">{status.first_filter_reason}</span>
                      ) : (
                        <span className="text-gray-600">{status.second_filter_reason}</span>
                      )}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {status.buy_allowed ? (
                      <span className="badge badge-success">是</span>
                    ) : (
                      <span className="badge badge-danger">否</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle size={20} className="text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">过滤触发历史</h2>
              <p className="text-sm text-gray-500">记录所有触发过滤条件的历史</p>
            </div>
          </div>
        </div>

        {triggers.length === 0 ? (
          <div className="text-center py-12">
            <TrendingUp size={48} className="text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">暂无过滤触发记录</p>
            <p className="text-sm text-gray-400 mt-2">所有标的当前均通过过滤检查</p>
          </div>
        ) : (
          <div className="space-y-3">
            {triggers.map((trigger) => (
              <div
                key={trigger.id}
                className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <AlertTriangle size={20} className="text-red-600" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900">{trigger.stock_name}</span>
                      <span className="text-gray-500 text-sm">{trigger.stock_code}</span>
                    </div>
                    <p className="text-sm text-red-600 mt-1">
                      {trigger.filter_type}: {trigger.trigger_condition}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">{formatDate(trigger.trigger_date)}</p>
                  <p className="text-sm">
                    <span className="text-gray-500">触发值: </span>
                    <span className="font-medium text-red-600">{trigger.trigger_value}</span>
                    <span className="text-gray-500 ml-2">阈值: {trigger.threshold}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card bg-gray-50">
        <h3 className="font-medium text-gray-900 mb-4">过滤规则说明</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">第一层过滤（风控）</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• 近1个月涨幅 > 15%</li>
              <li>• 近10个交易日上涨天数 ≥ 7 且涨幅 > 5%</li>
              <li className="text-red-600 mt-2">触发则本月停止买入该标的</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">第二层过滤（估值墙）</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• 招商银行: PB ≤0.80加仓 / 0.80-1.05正常 / >1.05停止</li>
              <li>• 兴业/工商银行: PB ≤0.55加仓 / 0.55-0.75正常 / >0.75停止</li>
              <li>• 双汇发展: 股息率 ≥4.0%正常，否则停止</li>
              <li>• 长江电力: 股息率 ≥3.5%正常 / &lt;3.2%停止</li>
              <li>• 红利ETF: 永远可买</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FilterTriggers;
