import { useState, useEffect } from 'react';
import { getTransactions } from '../services/api';
import { FileText, ArrowUpRight, ArrowDownRight, Calendar } from 'lucide-react';

function TransactionLog() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      setLoading(true);
      try {
        const data = await getTransactions();
        setTransactions(data);
      } catch (error) {
        console.error('Failed to fetch transactions:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  const getTransactionTypeColor = (type) => {
    switch (type) {
      case 'buy':
      case 'monthly_invest':
        return 'text-success';
      case 'sell':
        return 'text-danger';
      default:
        return 'text-gray-600';
    }
  };

  const getTransactionTypeText = (type) => {
    switch (type) {
      case 'buy':
        return '买入';
      case 'sell':
        return '卖出';
      case 'monthly_invest':
        return '月度定投';
      default:
        return type;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const groupTransactionsByDate = () => {
    const groups = {};
    transactions.forEach((t) => {
      const date = t.transaction_date?.substring(0, 10) || '未知日期';
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(t);
    });
    return groups;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const groupedTransactions = groupTransactionsByDate();

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
            <FileText size={20} className="text-primary-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">交易日志</h2>
            <p className="text-sm text-gray-500">共 {transactions.length} 条记录</p>
          </div>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-12">
          <FileText size={48} className="text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无交易记录</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedTransactions).map(([date, items]) => (
            <div key={date}>
              <div className="flex items-center space-x-2 mb-3">
                <Calendar size={16} className="text-gray-400" />
                <span className="text-sm font-medium text-gray-500">{formatDate(date)}</span>
              </div>
              <div className="space-y-2">
                {items.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        transaction.transaction_type === 'buy' || transaction.transaction_type === 'monthly_invest'
                          ? 'bg-green-100'
                          : 'bg-red-100'
                      }`}>
                        {transaction.transaction_type === 'buy' ? (
                          <ArrowDownRight size={20} className="text-success" />
                        ) : transaction.transaction_type === 'sell' ? (
                          <ArrowUpRight size={20} className="text-danger" />
                        ) : (
                          <FileText size={20} className="text-primary-600" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-gray-900">
                            {getTransactionTypeText(transaction.transaction_type)}
                          </span>
                          {transaction.stock_name && (
                            <span className="text-gray-500">{transaction.stock_name}</span>
                          )}
                        </div>
                        {transaction.description && (
                          <p className="text-sm text-gray-500 mt-1">{transaction.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${getTransactionTypeColor(transaction.transaction_type)}`}>
                        {transaction.transaction_type === 'sell' ? '+' : '-'}
                        ¥{transaction.amount?.toFixed(2) || '0.00'}
                      </p>
                      {transaction.quantity > 0 && (
                        <p className="text-sm text-gray-500">
                          {transaction.quantity}股 × ¥{transaction.price?.toFixed(2) || '0.00'}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TransactionLog;
