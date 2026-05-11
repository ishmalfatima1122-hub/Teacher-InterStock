from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import numpy as np

# Load your newly trained model
model = joblib.load('interstock_model.pkl')

app = FastAPI(title="Inter-stock ML API")

# This allows your web frontend to communicate with this backend securely
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Define the exact format we expect the frontend to send
class UserStats(BaseModel):
    quiz_score: float
    assignment_score: float
    profit_loss_percentage: float

@app.post("/predict-level")
def predict_level(stats: UserStats):
    # 1. Format the incoming data into a readable array for the model
    input_data = np.array([[
        stats.quiz_score, 
        stats.assignment_score, 
        stats.profit_loss_percentage
    ]])
    
    # 2. Ask the model for a prediction
    prediction = model.predict(input_data)[0]
    
    # 3. Translate the mathematical output back into a human-readable level
    level_map = {
        0: "Beginner", 
        1: "Intermediate", 
        2: "Ready for Real Trading"
    }
    
    # 4. Send the result back to the frontend
    return {
        "prediction_code": int(prediction),
        "level_name": level_map.get(int(prediction), "Unknown")
    }