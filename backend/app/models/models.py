from sqlalchemy import Column, Integer, Float, String, Date, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base

class Portfolio(Base):
    __tablename__ = "portfolio"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, default="现金流型投资组合")
    created_at = Column(DateTime, default=datetime.now)
    last_updated = Column(DateTime, default=datetime.now)
    
    holdings = relationship("Holding", back_populates="portfolio")
    transactions = relationship("Transaction", back_populates="portfolio")
    monthly_operations = relationship("MonthlyOperation", back_populates="portfolio")
    filter_triggers = relationship("FilterTrigger", back_populates="portfolio")

class Holding(Base):
    __tablename__ = "holding"
    
    id = Column(Integer, primary_key=True, index=True)
    portfolio_id = Column(Integer, ForeignKey("portfolio.id"))
    stock_code = Column(String, index=True)
    stock_name = Column(String)
    quantity = Column(Integer, default=0)
    avg_cost = Column(Float, default=0.0)
    target_weight = Column(Float)
    current_price = Column(Float, default=0.0)
    last_dividend = Column(Float, default=0.0)
    updated_at = Column(DateTime, default=datetime.now)
    
    portfolio = relationship("Portfolio", back_populates="holdings")
    transactions = relationship("Transaction", back_populates="holding")

class Transaction(Base):
    __tablename__ = "transaction"
    
    id = Column(Integer, primary_key=True, index=True)
    portfolio_id = Column(Integer, ForeignKey("portfolio.id"))
    holding_id = Column(Integer, ForeignKey("holding.id"))
    transaction_type = Column(String)
    quantity = Column(Integer)
    price = Column(Float)
    amount = Column(Float)
    transaction_date = Column(Date)
    description = Column(String)
    
    portfolio = relationship("Portfolio", back_populates="transactions")
    holding = relationship("Holding", back_populates="transactions")

class MonthlyOperation(Base):
    __tablename__ = "monthly_operation"
    
    id = Column(Integer, primary_key=True, index=True)
    portfolio_id = Column(Integer, ForeignKey("portfolio.id"))
    month = Column(Date)
    total_funds = Column(Float)
    operations = Column(String)
    executed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.now)
    
    portfolio = relationship("Portfolio", back_populates="monthly_operations")

class FilterTrigger(Base):
    __tablename__ = "filter_trigger"
    
    id = Column(Integer, primary_key=True, index=True)
    portfolio_id = Column(Integer, ForeignKey("portfolio.id"))
    stock_code = Column(String)
    stock_name = Column(String)
    filter_type = Column(String)
    trigger_condition = Column(String)
    trigger_value = Column(Float)
    threshold = Column(Float)
    triggered = Column(Boolean)
    trigger_date = Column(Date)
    
    portfolio = relationship("Portfolio", back_populates="filter_triggers")

class ValuationCache(Base):
    __tablename__ = "valuation_cache"
    
    id = Column(Integer, primary_key=True, index=True)
    stock_code = Column(String, index=True)
    pb = Column(Float)
    dividend_yield = Column(Float)
    roe = Column(Float)
    price = Column(Float)
    update_date = Column(Date)
    data_source = Column(String)
