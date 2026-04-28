import { useState } from 'react';
import { initPortfolio, getTargetWeights } from '../services/api';
import { ArrowRight, Info } from 'lucide-react';

const DEFAULT_STOCKS = [
  { code: '600036', name: '招商银行' },
  { code: '601166', name: '兴业银行' },
  { code: '601398', name: '工商银行' },
  { code: '000895', name: '双汇发展' },
  { code: '600900', name: '长江电力' },
  { code: '510880', name: '红利ETF' },
];

function InitPortfolio({ onComplete }) {
  const [holdings, setHoldings] = useState(
    DEFAULT_STOCKS.map((stock) => ({
      stock_code: stock.code,
      stock_name: stock.name,
      quantity: 0,
      avg_cost: 0,
      target_weight: 0,
    }))
  );
  const [targetWeights, setTargetWeights] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useState(() => {
    const fetchWeights = async () => {
      const weights = await getTargetWeights();
      setTargetWeights(weights);
      setHoldings((prev) =>
        prev.map((h) => ({
          ...h,
          target_weight: weights[h.stock_code]?.weight || 0.15,
        }))
      );
    };
    fetchWeights();
  }, []);

  const handleInputChange = (index, field, value) => {
    const newHoldings = [...holdings];
    newHoldings[index][field] = field === 'quantity' ? parseInt(value) || 0 : parseFloat(value) || 0;
    setHoldings(newHoldings);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await initPortfolio(holdings);
      onComplete();
    } catch (err) {
      setError('初始化失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const hasHoldings = holdings.some((h) => h.quantity > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="card">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">投</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">初始持仓导入</h1>
            <p className="text-gray-500">请输入您现有的持仓信息，系统将自动计算资产情况</p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <Info size={20} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">首次使用说明</p>
                <p>请输入每只标的的持仓股数和历史买入成本。如果从零开始，可直接点击"开始投资"，系统将从红利ETF开始建仓。</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">标的名称</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">股票代码</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">持仓股数</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">持仓成本(元)</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">目标权重</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding, index) => (
                    <tr key={holding.stock_code} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <span className="font-medium text-gray-900">{holding.stock_name}</span>
                      </td>
                      <td className="py-3 px-4 text-center text-gray-500">{holding.stock_code}</td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="0"
                          value={holding.quantity}
                          onChange={(e) => handleInputChange(index, 'quantity', e.target.value)}
                          className="input-field text-center"
                          placeholder="0"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="0"
                          step="0.001"
                          value={holding.avg_cost}
                          onChange={(e) => handleInputChange(index, 'avg_cost', e.target.value)}
                          className="input-field text-center"
                          placeholder="0.000"
                        />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-gray-600">{(holding.target_weight * 100).toFixed(0)}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
              <div className="text-sm text-gray-500">
                {hasHoldings ? (
                  <span>已输入持仓，确认后将计算资产情况</span>
                ) : (
                  <span>未输入任何持仓，将从红利ETF开始建仓</span>
                )}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>开始投资</span>
                <ArrowRight size={18} />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-center">
                {error}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export default InitPortfolio;
