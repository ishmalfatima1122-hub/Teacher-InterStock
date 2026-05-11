import pandas as pd
import numpy as np

# Set the number of students to simulate
NUM_STUDENTS = 5000
np.random.seed(42)

# 1. Generate Academic Scores (Quizzes and Assignments out of 100)
# Most students score between 40 and 95
quiz_scores = np.random.normal(loc=70, scale=15, size=NUM_STUDENTS)
assignment_scores = quiz_scores + np.random.normal(loc=0, scale=10, size=NUM_STUDENTS)

# Clip scores to ensure they stay between 0 and 100
quiz_scores = np.clip(quiz_scores, 0, 100)
assignment_scores = np.clip(assignment_scores, 0, 100)

# 2. Generate Profit/Loss Percentages (-100% to +200%)
# We introduce "noise" here. Good grades give a slight edge, but the market is volatile!
base_profit = (quiz_scores - 50) * 0.5  # Smart students get a slight positive bump
market_volatility = np.random.normal(loc=0, scale=30, size=NUM_STUDENTS) # Random human error/luck
profit_loss = base_profit + market_volatility

# 3. Define the Target Category (What your ML model will predict)
# 0 = Beginner (Low grades, losing money)
# 1 = Intermediate (Okay grades, breaking even)
# 2 = Ready for Real Trading (Good grades, making profit)
categories = []
for i in range(NUM_STUDENTS):
    if quiz_scores[i] > 75 and assignment_scores[i] > 75 and profit_loss[i] > 5:
        categories.append(2) # Advanced
    elif quiz_scores[i] < 50 or profit_loss[i] < -10:
        categories.append(0) # Beginner
    else:
        categories.append(1) # Intermediate

# 4. Create the DataFrame and save to CSV
df = pd.DataFrame({
    'student_id': range(1, NUM_STUDENTS + 1),
    'quiz_score': np.round(quiz_scores, 1),
    'assignment_score': np.round(assignment_scores, 1),
    'profit_loss_percentage': np.round(profit_loss, 2),
    'target_category': categories
})

# Save to your computer
df.to_csv('interstock_user_data.csv', index=False)
print("Successfully generated 'interstock_user_data.csv' with 5,000 realistic student records!")