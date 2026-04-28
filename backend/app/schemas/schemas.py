from pydantic import BaseModel
from datetime import date, datetime
from typing import List, Optional

class HoldingCreate(BaseModel):
    stock_code: str
    stock_name: str
    quantity: int
    avg_cost: float
    target_weight: float

class HoldingUpdate(BaseModel):
    quantity: Optional[int] = None
    avg_cost: Optional[float] = None
    target_weight: Optional[float] = None
    current_price: Optional[float] = None
    last_dividend: Optional[float] = None

class HoldingResponse(BaseModel):
    id: int
    stock_code: str
    stock_name: str
    quantity: int
    avg_cost: float
    target_weight: float
    current_price: float
    last_dividend: float
    updated_at: datetime

class TransactionCreate(BaseModel):
    stock_code: str
    transaction_type: str
    quantity: int
    price: float
    amount: float
    transaction_date: date
    description: Optional[str] = None

class TransactionResponse(BaseModel):
    id: int
    stock_code: str
    stock_name: str
    transaction_type: str
    quantity: int
    price: float
    amount: float
    transaction_date: date
    description: Optional[str] = None

class MonthlyOperationResponse(BaseModel):
    id: int
    month: date
    total_funds: float
    operations: str
    executed: bool
    created_at: datetime

class FilterTriggerResponse(BaseModel):
    id: int
    stock_code: str
    stock_name: str
    filter_type: str
    trigger_condition: str
    trigger_value: float
    threshold: float
    triggered: bool
    trigger_date: date

class PortfolioStats(BaseModel):
    total_assets: float
    total_cost: float
    total_return: float
    annual_dividend: float
    holdings: List[dict]

class MonthlyOperationResult(BaseModel):
    month: date
    operations: List[dict]
    summary: dict

class ValuationData(BaseModel):
    stock_code: str
    pb: float
    dividend_yield: float
    roe: float
    price: float
    update_date: date

class FilterStatus(BaseModel):
    stock_code: str
    stock_name: str
    first_filter_triggered: bool
    first_filter_reason: str
    second_filter_status: str
    second_filter_reason: str
    buy_allowed: bool
    zone: str
