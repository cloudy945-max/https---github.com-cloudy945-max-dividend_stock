from sqlalchemy.orm import Session
from ..models.models import Portfolio, Holding, Transaction, MonthlyOperation, FilterTrigger
from ..schemas.schemas import HoldingCreate, TransactionCreate
from datetime import datetime

def get_portfolio(db: Session, portfolio_id: int = 1):
    return db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()

def create_portfolio(db: Session):
    portfolio = Portfolio(name="现金流型投资组合")
    db.add(portfolio)
    db.commit()
    db.refresh(portfolio)
    return portfolio

def get_or_create_portfolio(db: Session) -> Portfolio:
    portfolio = get_portfolio(db)
    if not portfolio:
        portfolio = create_portfolio(db)
    return portfolio

def create_holding(db: Session, portfolio_id: int, holding_create: HoldingCreate):
    holding = Holding(
        portfolio_id=portfolio_id,
        stock_code=holding_create.stock_code,
        stock_name=holding_create.stock_name,
        quantity=holding_create.quantity,
        avg_cost=holding_create.avg_cost,
        target_weight=holding_create.target_weight
    )
    db.add(holding)
    db.commit()
    db.refresh(holding)
    return holding

def update_holding(db: Session, holding_id: int, holding_update: dict):
    holding = db.query(Holding).filter(Holding.id == holding_id).first()
    if holding:
        for key, value in holding_update.items():
            if value is not None:
                setattr(holding, key, value)
        holding.updated_at = datetime.now()
        db.commit()
        db.refresh(holding)
    return holding

def get_holdings(db: Session, portfolio_id: int = 1):
    return db.query(Holding).filter(Holding.portfolio_id == portfolio_id).all()

def get_holding_by_code(db: Session, portfolio_id: int, stock_code: str):
    return db.query(Holding).filter(
        Holding.portfolio_id == portfolio_id,
        Holding.stock_code == stock_code
    ).first()

def create_transaction(db: Session, portfolio_id: int, transaction_create: TransactionCreate):
    holding = db.query(Holding).filter(
        Holding.portfolio_id == portfolio_id,
        Holding.stock_code == transaction_create.stock_code
    ).first()
    
    transaction = Transaction(
        portfolio_id=portfolio_id,
        holding_id=holding.id if holding else None,
        transaction_type=transaction_create.transaction_type,
        quantity=transaction_create.quantity,
        price=transaction_create.price,
        amount=transaction_create.amount,
        transaction_date=transaction_create.transaction_date,
        description=transaction_create.description
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction

def get_transactions(db: Session, portfolio_id: int = 1):
    return db.query(Transaction).filter(Transaction.portfolio_id == portfolio_id).order_by(
        Transaction.transaction_date.desc()
    ).all()

def get_monthly_operations(db: Session, portfolio_id: int = 1):
    return db.query(MonthlyOperation).filter(MonthlyOperation.portfolio_id == portfolio_id).order_by(
        MonthlyOperation.month.desc()
    ).all()

def get_filter_triggers(db: Session, portfolio_id: int = 1):
    return db.query(FilterTrigger).filter(FilterTrigger.portfolio_id == portfolio_id).order_by(
        FilterTrigger.trigger_date.desc()
    ).all()

def create_filter_trigger(db: Session, portfolio_id: int, trigger_data: dict):
    trigger = FilterTrigger(
        portfolio_id=portfolio_id,
        stock_code=trigger_data['stock_code'],
        stock_name=trigger_data['stock_name'],
        filter_type=trigger_data['filter_type'],
        trigger_condition=trigger_data['trigger_condition'],
        trigger_value=trigger_data['trigger_value'],
        threshold=trigger_data['threshold'],
        triggered=trigger_data['triggered'],
        trigger_date=datetime.now().date()
    )
    db.add(trigger)
    db.commit()
    db.refresh(trigger)
    return trigger
