from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from .database import get_db, engine
from .models.models import Base, Holding
from .crud.portfolio_crud import (
    get_or_create_portfolio, create_holding, get_holdings, update_holding,
    create_transaction, get_transactions, get_monthly_operations, get_filter_triggers,
    create_filter_trigger, get_holding_by_code
)
from .services.strategy_service import (
    calculate_monthly_operation, execute_monthly_operation,
    calculate_portfolio_stats, get_all_filter_status, get_filter_status
)
from .services.data_service import TARGET_WEIGHTS, get_last_dividend, get_valuation_data
from .schemas.schemas import (
    HoldingCreate, HoldingResponse, TransactionCreate, TransactionResponse,
    MonthlyOperationResponse, FilterTriggerResponse, PortfolioStats,
    MonthlyOperationResult, FilterStatus
)
from datetime import datetime

Base.metadata.create_all(bind=engine)

app = FastAPI(title="现金流型投资组合执行系统")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/portfolio/init", response_model=dict)
def init_portfolio(holdings: list[HoldingCreate], db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    
    existing_holdings = get_holdings(db, portfolio.id)
    for h in existing_holdings:
        db.delete(h)
    db.commit()
    
    for holding_data in holdings:
        print(f"Received holding: {holding_data.stock_name}, quantity={holding_data.quantity}, avg_cost={holding_data.avg_cost}")
        create_holding(db, portfolio.id, holding_data)
        
        holding = get_holding_by_code(db, portfolio.id, holding_data.stock_code)
        if holding:
            holding.current_price = holding_data.avg_cost if holding_data.avg_cost > 0 else 1.0
            holding.last_dividend = 0.0
            db.commit()
            print(f"Updated holding: {holding.stock_name}, current_price={holding.current_price}")
    
    return {"message": "Portfolio initialized successfully", "portfolio_id": portfolio.id}

@app.get("/api/portfolio/stats", response_model=PortfolioStats)
def get_portfolio_stats(db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return calculate_portfolio_stats(db, portfolio.id)

@app.get("/api/holdings", response_model=list[HoldingResponse])
def list_holdings(db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return get_holdings(db, portfolio.id)

@app.get("/api/holdings/{stock_code}", response_model=HoldingResponse)
def get_holding(stock_code: str, db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    holding = get_holding_by_code(db, portfolio.id, stock_code)
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")
    return holding

@app.put("/api/holdings/{stock_code}", response_model=HoldingResponse)
def update_holding_endpoint(stock_code: str, data: dict, db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    holding = get_holding_by_code(db, portfolio.id, stock_code)
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")
    return update_holding(db, holding.id, data)

@app.post("/api/transactions", response_model=TransactionResponse)
def add_transaction(transaction: TransactionCreate, db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return create_transaction(db, portfolio.id, transaction)

@app.get("/api/transactions", response_model=list[TransactionResponse])
def list_transactions(db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    transactions = get_transactions(db, portfolio.id)
    
    results = []
    for t in transactions:
        holding = db.query(Holding).filter(Holding.id == t.holding_id).first() if t.holding_id else None
        results.append({
            'id': t.id,
            'stock_code': holding.stock_code if holding else '',
            'stock_name': holding.stock_name if holding else '',
            'transaction_type': t.transaction_type,
            'quantity': t.quantity,
            'price': t.price,
            'amount': t.amount,
            'transaction_date': t.transaction_date,
            'description': t.description
        })
    return results

@app.get("/api/monthly-operation/calculate", response_model=MonthlyOperationResult)
def calculate_operation(db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return calculate_monthly_operation(db, portfolio.id)

@app.post("/api/monthly-operation/execute", response_model=MonthlyOperationResult)
def execute_operation(db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return execute_monthly_operation(db, portfolio.id)

@app.get("/api/monthly-operations", response_model=list[MonthlyOperationResponse])
def list_monthly_operations(db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return get_monthly_operations(db, portfolio.id)

@app.get("/api/filter-status", response_model=list[FilterStatus])
def get_filter_status_endpoint(db: Session = Depends(get_db)):
    return get_all_filter_status(db)

@app.get("/api/filter-status/{stock_code}", response_model=FilterStatus)
def get_single_filter_status(stock_code: str, db: Session = Depends(get_db)):
    return get_filter_status(db, stock_code)

@app.get("/api/filter-triggers", response_model=list[FilterTriggerResponse])
def list_filter_triggers(db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return get_filter_triggers(db, portfolio.id)

@app.post("/api/filter-triggers", response_model=FilterTriggerResponse)
def add_filter_trigger(trigger_data: dict, db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(db)
    return create_filter_trigger(db, portfolio.id, trigger_data)

@app.get("/api/target-weights")
def get_target_weights():
    return TARGET_WEIGHTS

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
