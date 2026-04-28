import akshare as ak
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from ..models.models import ValuationCache
from typing import Optional, Dict

def get_stock_price(stock_code: str) -> float:
    try:
        if stock_code.startswith('6'):
            code = f"{stock_code}.SH"
        else:
            code = f"{stock_code}.SZ"
        data = ak.stock_zh_a_spot()
        df = data[data['代码'] == stock_code]
        if not df.empty:
            return float(df['最新价'].values[0])
        return 0.0
    except Exception as e:
        return 0.0

def get_stock_pb(stock_code: str) -> float:
    try:
        if stock_code.startswith('6'):
            code = f"{stock_code}.SH"
        else:
            code = f"{stock_code}.SZ"
        data = ak.stock_financial_report_sina(symbol=code)
        if not data.empty:
            pb = data['市净率'].iloc[0]
            if isinstance(pb, (float, int)):
                return float(pb)
        return 0.0
    except Exception as e:
        return 0.0

def get_dividend_yield(stock_code: str) -> float:
    try:
        if stock_code.startswith('6'):
            code = f"{stock_code}.SH"
        else:
            code = f"{stock_code}.SZ"
        data = ak.stock_dividend_detail(symbol=code)
        if not data.empty:
            recent_dividend = data.iloc[0]
            if '每股股利' in recent_dividend:
                dividend_per_share = float(recent_dividend['每股股利'])
                price = get_stock_price(stock_code)
                if price > 0:
                    return (dividend_per_share / price) * 100
        return 0.0
    except Exception as e:
        return 0.0

def get_roe(stock_code: str) -> float:
    try:
        if stock_code.startswith('6'):
            code = f"{stock_code}.SH"
        else:
            code = f"{stock_code}.SZ"
        data = ak.stock_financial_report_sina(symbol=code)
        if not data.empty:
            roe = data['净资产收益率'].iloc[0]
            if isinstance(roe, (float, int)):
                return float(roe)
        return 0.0
    except Exception as e:
        return 0.0

def get_recent_price_change(stock_code: str, days: int = 30) -> float:
    try:
        if stock_code.startswith('6'):
            code = f"{stock_code}.SH"
        else:
            code = f"{stock_code}.SZ"
        end_date = datetime.now().strftime('%Y%m%d')
        start_date = (datetime.now() - timedelta(days=days)).strftime('%Y%m%d')
        data = ak.stock_zh_a_hist(symbol=code, start_date=start_date, end_date=end_date)
        if not data.empty and len(data) >= 2:
            first_price = float(data['收盘'].iloc[-1])
            last_price = float(data['收盘'].iloc[0])
            if first_price > 0:
                return ((last_price - first_price) / first_price) * 100
        return 0.0
    except Exception as e:
        return 0.0

def get_price_change_10days(stock_code: str) -> tuple:
    try:
        if stock_code.startswith('6'):
            code = f"{stock_code}.SH"
        else:
            code = f"{stock_code}.SZ"
        end_date = datetime.now().strftime('%Y%m%d')
        start_date = (datetime.now() - timedelta(days=15)).strftime('%Y%m%d')
        data = ak.stock_zh_a_hist(symbol=code, start_date=start_date, end_date=end_date)
        if not data.empty:
            data = data.head(10)
            up_days = len(data[data['涨跌幅'] > 0])
            if len(data) >= 2:
                first_price = float(data['收盘'].iloc[-1])
                last_price = float(data['收盘'].iloc[0])
                change = ((last_price - first_price) / first_price) * 100 if first_price > 0 else 0
                return up_days, change
        return 0, 0.0
    except Exception as e:
        return 0, 0.0

def get_last_dividend(stock_code: str) -> float:
    try:
        if stock_code.startswith('6'):
            code = f"{stock_code}.SH"
        else:
            code = f"{stock_code}.SZ"
        data = ak.stock_dividend_detail(symbol=code)
        if not data.empty:
            recent_dividend = data.iloc[0]
            if '每股股利' in recent_dividend:
                return float(recent_dividend['每股股利'])
        return 0.0
    except Exception as e:
        return 0.0

def get_valuation_cache(db: Session, stock_code: str) -> Optional[ValuationCache]:
    return db.query(ValuationCache).filter(ValuationCache.stock_code == stock_code).first()

def update_valuation_cache(db: Session, stock_code: str, pb: float, dividend_yield: float, roe: float, price: float):
    cache = get_valuation_cache(db, stock_code)
    today = datetime.now().date()
    if cache:
        cache.pb = pb
        cache.dividend_yield = dividend_yield
        cache.roe = roe
        cache.price = price
        cache.update_date = today
    else:
        cache = ValuationCache(
            stock_code=stock_code,
            pb=pb,
            dividend_yield=dividend_yield,
            roe=roe,
            price=price,
            update_date=today,
            data_source="akshare"
        )
        db.add(cache)
    db.commit()
    return cache

def get_valuation_data(db: Session, stock_code: str) -> Dict:
    today = datetime.now().date()
    cache = get_valuation_cache(db, stock_code)
    
    if cache and cache.update_date == today:
        return {
            'pb': cache.pb,
            'dividend_yield': cache.dividend_yield,
            'roe': cache.roe,
            'price': cache.price
        }
    
    pb = get_stock_pb(stock_code)
    dividend_yield = get_dividend_yield(stock_code)
    roe = get_roe(stock_code)
    price = get_stock_price(stock_code)
    
    update_valuation_cache(db, stock_code, pb, dividend_yield, roe, price)
    
    return {
        'pb': pb,
        'dividend_yield': dividend_yield,
        'roe': roe,
        'price': price
    }

TARGET_WEIGHTS = {
    '600036': {'name': '招商银行', 'weight': 0.20},
    '601166': {'name': '兴业银行', 'weight': 0.20},
    '601398': {'name': '工商银行', 'weight': 0.15},
    '000895': {'name': '双汇发展', 'weight': 0.15},
    '600900': {'name': '长江电力', 'weight': 0.15},
    '510880': {'name': '红利ETF', 'weight': 0.15}
}
