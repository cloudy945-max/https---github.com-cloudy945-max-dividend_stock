# 现金流型投资组合执行系统

基于 React + FastAPI + SQLite 的A股高股息投资组合自动化执行系统。

## 功能特性

- **初始持仓导入**: 支持导入现有持仓，输入股数和成本
- **两层过滤机制**: 风控过滤 + 估值墙过滤
- **零钱桶机制**: 智能处理定投剩余资金
- **特权提取**: 加仓区标的可卖出ETF凑股
- **轮动策略**: 按优先级自动选择买入标的
- **实时仪表盘**: 总资产、收益率、年分红、资产配置
- **交易日志**: 完整记录所有交易操作

## 投资标的与目标权重

| 标的 | 代码 | 目标权重 |
|------|------|----------|
| 招商银行 | 600036 | 20% |
| 兴业银行 | 601166 | 20% |
| 工商银行 | 601398 | 15% |
| 双汇发展 | 000895 | 15% |
| 长江电力 | 600900 | 15% |
| 红利ETF | 510880 | 15% |

## 技术栈

### 后端
- Python 3.10+
- FastAPI
- SQLAlchemy + SQLite
- akshare (A股数据接口)

### 前端
- React 18
- Tailwind CSS 3
- Chart.js + react-chartjs-2
- Lucide React Icons

## 快速开始

### 环境要求

- Python 3.10+
- Node.js 16+
- npm 或 yarn

### 安装依赖

```bash
# 后端依赖
cd backend
pip install -r requirements.txt

# 前端依赖
cd frontend
npm install
```

### 启动服务

#### 开发模式

```bash
# 启动后端 (终端1)
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# 启动前端 (终端2)
cd frontend
npm start
```

#### 生产构建

```bash
# 构建前端
cd frontend
npm run build

# 启动后端
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 访问应用

打开浏览器访问 http://localhost:3000

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/portfolio/init` | POST | 初始化持仓 |
| `/api/portfolio/stats` | GET | 获取组合统计 |
| `/api/holdings` | GET | 获取持仓列表 |
| `/api/filter-status` | GET | 获取过滤状态 |
| `/api/monthly-operation/calculate` | GET | 计算月度操作 |
| `/api/monthly-operation/execute` | POST | 执行月度操作 |
| `/api/transactions` | GET | 获取交易日志 |

## 过滤规则

### 第一层过滤（风控）
- 近1个月涨幅 > 15% → 停止买入
- 近10个交易日上涨天数 ≥ 7 且涨幅 > 5% → 停止买入

### 第二层过滤（估值墙）
- 招商银行: PB ≤0.80加仓 / 0.80-1.05正常 / >1.05停止
- 兴业/工商银行: PB ≤0.55加仓 / 0.55-0.75正常 / >0.75停止
- 双汇发展: 股息率 ≥4.0%正常，否则停止
- 长江电力: 股息率 ≥3.5%正常 / <3.2%停止；PB低位加仓
- 红利ETF: 永远可买

## 执行优先级

1. 加仓区个股（招商 > 兴业 > 工商 > 长江电力 > 双汇）
2. 正常区且3000元够买100股的个股
3. 红利ETF（兜底）

## 项目结构

```
dividend_stock/
├── backend/                 # 后端代码
│   ├── app/
│   │   ├── crud/           # CRUD操作
│   │   ├── models/         # 数据库模型
│   │   ├── schemas/        # Pydantic Schema
│   │   ├── services/       # 业务服务
│   │   ├── config.py       # 配置
│   │   ├── database.py     # 数据库连接
│   │   └── main.py         # FastAPI入口
│   ├── .env                # 环境变量
│   ├── requirements.txt    # Python依赖
│   └── run.py              # 启动脚本
├── frontend/               # 前端代码
│   ├── public/             # 静态资源
│   ├── src/
│   │   ├── components/     # 组件
│   │   ├── pages/          # 页面
│   │   ├── services/       # API服务
│   │   ├── App.jsx         # 主应用
│   │   ├── main.jsx        # 入口
│   │   └── index.css       # 样式
│   ├── package.json        # Node依赖
│   ├── tailwind.config.js  # Tailwind配置
│   └── postcss.config.js   # PostCSS配置
└── README.md               # 项目说明
```

## 部署

### PythonAnywhere
1. 创建 Python 虚拟环境
2. 上传代码
3. 配置 WSGI 入口

### Railway / Vercel
- 后端：使用 Python 构建，配置环境变量
- 前端：使用 Node.js 构建

## 许可证

MIT License
