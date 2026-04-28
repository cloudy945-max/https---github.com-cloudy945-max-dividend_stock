import { useState, useEffect } from 'react';
import { calculateMonthlyOperation, executeMonthlyOperation } from '../services/api';
import { Calculator, Play, CheckCircle, AlertTriangle, Info } from 'lucide-react';

function MonthlyOperation() {
  const [operation, setOperation] = useState(null);
  const [executed, setExecuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [executeLoading, setExecuteLoading] = useState(false);

  useEffect(() => {
    fetchOperation();
  }, []);

  const fetchOperation = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/monthly-operation/calculate');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      console.log('Monthly operation data:', data);
      setOperation(data);
      setExecuted(false);
    } catch (error) {
      console.error('Failed to calculate operation:', error);
      alert(`获取月度操作建议失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleExecute = async () => {
    setExecuteLoading(true);
    try {
      const data = await executeMonthlyOperation();
      setOperation(data);
      setExecuted(true);
    } catch (error) {
      console.error('Failed to execute operation:', error);
    } finally {
      setExecuteLoading(false);
    }
  };

  const getOperationTypeColor = (type) => {
    return type === 'buy' ? 'text-success' : 'text-danger';
  };

  const getOperationTypeText = (type) => {
    return type === 'buy' ? '买入' : '卖出';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!operation) {
    return (
      <div className="card text-center py-12">
        <AlertTriangle size={48} className="text-yellow-500 mx-auto mb-4" />
        <p className="text-gray-600">无法获取月度操作建议</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <Calculator size={20} className="text-primary-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">本月操作建议</h2>
              <p className="text-sm text-gray-500">
                {operation.month?.toLocaleDateString('zh-CN') || '当前月份'}
              </p>
            </div>
          </div>
          {executed ? (
            <div className="flex items-center space-x-2 text-success">
              <CheckCircle size={20} />
              <span className="font-medium">已执行</span>
            </div>
          ) : (
            <button
              onClick={handleExecute}
              disabled={executeLoading}
              className="btn-success flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play size={18} />
              <span>执行操作</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">本月定投金额</p>
            <p className="text-xl font-bold text-gray-900 mt-1">¥{operation.total_funds.toLocaleString()}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">计划投入金额</p>
            <p className="text-xl font-bold text-success mt-1">¥{operation.total_spent?.toLocaleString() || '0'}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">剩余资金</p>
            <p className="text-xl font-bold text-gray-900 mt-1">¥{operation.remaining_funds?.toLocaleString() || '0'}</p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <Info size={20} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-700">
              <p className="font-medium mb-1">执行优先级说明</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>优先买入加仓区标的（招商 > 兴业 > 工商 > 长江电力 > 双汇）</li>
                <li>其次买入正常区且3000元够买100股的标的</li>
                <li>剩余资金全部买入红利ETF作为兜底</li>
              </ol>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-medium text-gray-900 mb-4">操作明细</h3>
          {operation.operations?.length > 0 ? (
            <div className="space-y-3">
              {operation.operations.map((op, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      op.type === 'buy' ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                      <span className={`font-bold ${getOperationTypeColor(op.type)}`}>
                        {op.type === 'buy' ? '买' : '卖'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {getOperationTypeText(op.type)} {op.stock_name}
                      </p>
                      <p className="text-sm text-gray-500">{op.reason}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${getOperationTypeColor(op.type)}`}>
                      {op.type === 'buy' ? '-' : '+'}¥{op.amount.toFixed(3)}
                    </p>
                    <p className="text-sm text-gray-500">{op.quantity}股 × ¥{op.price.toFixed(3)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <p className="text-gray-500">本月无操作建议</p>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="font-medium text-gray-900 mb-4">标的过滤状态</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {operation.filter_status?.map((status) => (
            <div
              key={status.stock_code}
              className={`p-4 rounded-lg border ${
                status.buy_allowed
                  ? status.zone === '加仓'
                    ? 'bg-green-50 border-green-200'
                    : 'bg-blue-50 border-blue-200'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-900">{status.stock_name}</span>
                <span className={`badge ${
                  status.zone === '加仓'
                    ? 'bg-green-200 text-green-800'
                    : status.zone === '正常'
                    ? 'bg-blue-200 text-blue-800'
                    : 'bg-red-200 text-red-800'
                }`}>
                  {status.zone}
                </span>
              </div>
              {status.first_filter_triggered && (
                <p className="text-sm text-red-600">
                  风控触发: {status.first_filter_reason}
                </p>
              )}
              {!status.first_filter_triggered && (
                <p className="text-sm text-gray-600">
                  {status.second_filter_reason}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MonthlyOperation;
