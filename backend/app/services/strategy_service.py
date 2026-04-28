from datetime import datetime, date
from sqlalchemy.orm import Session
from ..models.models import Holding, Transaction, MonthlyOperation, FilterTrigger
from .data_service import (
    get_valuation_data, get_recent_price_change, get_price_change_10days,
    get_last_dividend, TARGET_WEIGHTS
)
from typing import List, Dict, Optional, Tuple

FIRST_FILTER_MONTHLY_CHANGE = 15.0
FIRST_FILTER_DAYS = 10
FIRST_FILTER_UP_DAYS = 7
FIRST_FILTER_CHANGE = 5.0

def check_first_filter(db: Session, stock_code: str) -> Tuple[bool, str]:
    monthly_change = get_recent_price_change(stock_code, days=30)
    up_days, ten_day_change = get_price_change_10days(stock_code)
    
    if monthly_change > FIRST_FILTER_MONTHLY_CHANGE:
        return True, f"月涨幅 {monthly_change:.2f}% > {FIRST_FILTER_MONTHLY_CHANGE}%"
    if up_days >= FIRST_FILTER_UP_DAYS and ten_day_change > FIRST_FILTER_CHANGE:
        return True, f"10天{up_days}涨，涨幅{ten_day_change:.2f}% > {FIRST_FILTER_CHANGE}%"
    return False, ""

def check_second_filter(db: Session, stock_code: str) -> Tuple[str, str]:
    val_data = get_valuation_data(db, stock_code)
    pb = val_data['pb']
    dividend_yield = val_data['dividend_yield']
    roe = val_data['roe']
    
    if stock_code == '600036':
        if pb <= 0.80:
            return '加仓', f"PB {pb:.2f} <= 0.80"
        elif pb <= 1.05:
            return '正常', f"PB {pb:.2f} 在 0.80-1.05 区间"
        else:
            return '停止', f"PB {pb:.2f} > 1.05"
    
    elif stock_code in ['601166', '601398']:
        if pb <= 0.55:
            return '加仓', f"PB {pb:.2f} <= 0.55"
        elif pb <= 0.75:
            return '正常', f"PB {pb:.2f} 在 0.55-0.75 区间"
        else:
            return '停止', f"PB {pb:.2f} > 0.75"
    
    elif stock_code == '000895':
        if dividend_yield >= 4.0:
            return '正常', f"股息率 {dividend_yield:.2f}% >= 4.0%"
        else:
            return '停止', f"股息率 {dividend_yield:.2f}% < 4.0%"
    
    elif stock_code == '600900':
        if pb < 1.0:
            return '加仓', f"PB {pb:.2f} 处于低位"
        elif dividend_yield >= 3.5:
            return '正常', f"股息率 {dividend_yield:.2f}% >= 3.5%"
        elif dividend_yield >= 3.2:
            return '正常', f"股息率 {dividend_yield:.2f}% >= 3.2%"
        else:
            return '停止', f"股息率 {dividend_yield:.2f}% < 3.2%"
    
    elif stock_code == '510880':
        return '正常', "红利ETF永远可买"
    
    return '停止', "未知标的"

def get_filter_status(db: Session, stock_code: str) -> Dict:
    first_triggered, first_reason = check_first_filter(db, stock_code)
    second_status, second_reason = check_second_filter(db, stock_code)
    
    buy_allowed = not first_triggered and second_status != '停止'
    zone = second_status if not first_triggered else '停止'
    
    return {
        'stock_code': stock_code,
        'stock_name': TARGET_WEIGHTS.get(stock_code, {}).get('name', stock_code),
        'first_filter_triggered': first_triggered,
        'first_filter_reason': first_reason,
        'second_filter_status': second_status,
        'second_filter_reason': second_reason,
        'buy_allowed': buy_allowed,
        'zone': zone
    }

def get_all_filter_status(db: Session) -> List[Dict]:
    status_list = []
    for code in TARGET_WEIGHTS.keys():
        status = get_filter_status(db, code)
        status_list.append(status)
    return status_list

def calculate_monthly_operation(db: Session, portfolio_id: int = 1) -> Dict:
    holdings = db.query(Holding).filter(Holding.portfolio_id == portfolio_id).all()
    holdings_dict = {h.stock_code: h for h in holdings}
    
    filter_status = get_all_filter_status(db)
    
    current_prices = {}
    for code in TARGET_WEIGHTS.keys():
        val_data = get_valuation_data(db, code)
        price = val_data['price']
        if price <= 0 and code in holdings_dict:
            price = holdings_dict[code].avg_cost if holdings_dict[code].avg_cost > 0 else 1.0
        current_prices[code] = price
    
    monthly_funds = 3000.0
    operations = []
    remaining_funds = monthly_funds
    etf_shares_to_sell = 0
    
    buy_order = ['600036', '601166', '601398', '600900', '000895']
    
    for code in buy_order:
        if remaining_funds <= 0:
            break
        
        status = next((s for s in filter_status if s['stock_code'] == code), None)
        if not status or not status['buy_allowed']:
            continue
        
        zone = status['zone']
        price = current_prices.get(code, 0)
        
        if price <= 0:
            continue
        
        shares_needed = 100
        cost = price * shares_needed
        
        if zone == '加仓' and remaining_funds < cost:
            if '510880' in holdings_dict:
                etf_holding = holdings_dict['510880']
                etf_price = current_prices.get('510880', 0)
                if etf_price > 0:
                    etf_shares_needed = int(cost / etf_price) + 1
                    if etf_holding.quantity >= etf_shares_needed:
                        etf_shares_to_sell = etf_shares_needed
                        remaining_funds += etf_shares_needed * etf_price
                        operations.append({
                            'type': 'sell',
                            'stock_code': '510880',
                            'stock_name': '红利ETF',
                            'quantity': etf_shares_needed,
                            'price': etf_price,
                            'amount': etf_shares_needed * etf_price,
                            'reason': '特权提取：为加仓区标的凑股'
                        })
        
        if remaining_funds >= cost:
            operations.append({
                'type': 'buy',
                'stock_code': code,
                'stock_name': TARGET_WEIGHTS[code]['name'],
                'quantity': shares_needed,
                'price': price,
                'amount': cost,
                'reason': f"{zone}区买入"
            })
            remaining_funds -= cost
            
            change = remaining_funds - (remaining_funds % 100)
            if change >= 300:
                etf_price = current_prices.get('510880', 0)
                if etf_price > 0:
                    etf_shares = int(change / etf_price)
                    if etf_shares > 0:
                        etf_amount = etf_shares * etf_price
                        operations.append({
                            'type': 'buy',
                            'stock_code': '510880',
                            'stock_name': '红利ETF',
                            'quantity': etf_shares,
                            'price': etf_price,
                            'amount': etf_amount,
                            'reason': '零钱桶：剩余资金买入ETF'
                        })
                        remaining_funds -= etf_amount
    
    if remaining_funds > 0:
        etf_price = current_prices.get('510880', 0)
        if etf_price > 0:
            etf_shares = int(remaining_funds / etf_price)
            if etf_shares > 0:
                etf_amount = etf_shares * etf_price
                operations.append({
                    'type': 'buy',
                    'stock_code': '510880',
                    'stock_name': '红利ETF',
                    'quantity': etf_shares,
                    'price': etf_price,
                    'amount': etf_amount,
                    'reason': '兜底：剩余资金买入ETF'
                })
                remaining_funds -= etf_amount
    
    total_spent = monthly_funds - remaining_funds
    
    return {
        'month': datetime.now().date(),
        'total_funds': monthly_funds,
        'operations': operations,
        'remaining_funds': remaining_funds,
        'total_spent': total_spent,
        'filter_status': filter_status
    }

def execute_monthly_operation(db: Session, portfolio_id: int = 1):
    result = calculate_monthly_operation(db, portfolio_id)
    
    holding_map = {h.stock_code: h for h in db.query(Holding).filter(Holding.portfolio_id == portfolio_id).all()}
    
    for op in result['operations']:
        code = op['stock_code']
        quantity = op['quantity']
        price = op['price']
        amount = op['amount']
        
        if code not in holding_map:
            holding = Holding(
                portfolio_id=portfolio_id,
                stock_code=code,
                stock_name=op['stock_name'],
                quantity=0,
                avg_cost=0.0,
                target_weight=TARGET_WEIGHTS.get(code, {}).get('weight', 0.15)
            )
            db.add(holding)
            db.flush()
            holding_map[code] = holding
        
        holding = holding_map[code]
        
        if op['type'] == 'buy':
            total_cost = holding.quantity * holding.avg_cost + amount
            holding.quantity += quantity
            holding.avg_cost = total_cost / holding.quantity
        elif op['type'] == 'sell':
            holding.quantity -= quantity
        
        holding.current_price = price
        holding.last_dividend = get_last_dividend(code)
    
    for holding in holding_map.values():
        holding.last_dividend = get_last_dividend(holding.stock_code)
        val_data = get_valuation_data(db, holding.stock_code)
        holding.current_price = val_data['price']
    
    transaction = Transaction(
        portfolio_id=portfolio_id,
        holding_id=1,
        transaction_type='monthly_invest',
        quantity=0,
        price=0.0,
        amount=result['total_spent'],
        transaction_date=datetime.now().date(),
        description=f"月度定投操作，共投入{result['total_spent']:.2f}元"
    )
    db.add(transaction)
    
    monthly_op = MonthlyOperation(
        portfolio_id=portfolio_id,
        month=datetime.now().date(),
        total_funds=result['total_funds'],
        operations=str(result['operations']),
        executed=True
    )
    db.add(monthly_op)
    
    db.commit()
    
    return result

def calculate_portfolio_stats(db: Session, portfolio_id: int = 1) -> Dict:
    holdings = db.query(Holding).filter(Holding.portfolio_id == portfolio_id).all()
    
    total_cost = sum(h.quantity * h.avg_cost for h in holdings)
    total_market_value = sum(h.quantity * h.current_price for h in holdings)
    total_assets = total_market_value
    
    total_return = ((total_assets - total_cost) / total_cost * 100) if total_cost > 0 else 0.0
    
    annual_dividend = sum(h.quantity * h.last_dividend for h in holdings)
    
    holdings_detail = []
    for h in holdings:
        market_value = h.quantity * h.current_price
        weight = (market_value / total_assets * 100) if total_assets > 0 else 0.0
        holdings_detail.append({
            'stock_code': h.stock_code,
            'stock_name': h.stock_name,
            'quantity': h.quantity,
            'avg_cost': h.avg_cost,
            'current_price': h.current_price,
            'market_value': market_value,
            'target_weight': h.target_weight * 100,
            'current_weight': weight,
            'last_dividend': h.last_dividend,
            'annual_dividend': h.quantity * h.last_dividend
        })
    
    return {
        'total_assets': total_assets,
        'total_cost': total_cost,
        'total_return': total_return,
        'annual_dividend': annual_dividend,
        'holdings': holdings_detail
    }
