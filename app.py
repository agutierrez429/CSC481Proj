from flask import Flask

app = Flask(__name__)

@app.route("/")
def home():
    ##return "Backend is running!"
    return render_template("index.html")

if __name__ == "__main__":
    ##print("Starting Flask Server...")
    app.run(debug=True)
