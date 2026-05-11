import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
import joblib

# 1. Load the synthetic dataset we just generated
print("Loading Inter-stock dataset...")
df = pd.read_csv('interstock_user_data.csv')

# 2. Define our Inputs (Features) and our Output (Target)
X = df[['quiz_score', 'assignment_score', 'profit_loss_percentage']]
y = df['target_category']

# 3. Split the data: 80% for the model to learn from, 20% to test it on
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 4. Initialize and Train the Random Forest Model
print("Training the AI model...")
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# 5. Test the model to see how smart it got
predictions = model.predict(X_test)
accuracy = accuracy_score(y_test, predictions)

print(f"\n--- Training Results ---")
print(f"Model Accuracy: {accuracy * 100:.2f}%")
print("\nDetailed Report:\n", classification_report(y_test, predictions))

# 6. Save the trained model to a file so your web app can use it
joblib.dump(model, 'interstock_model.pkl')
print("\nSuccess! Model saved as 'interstock_model.pkl'.")