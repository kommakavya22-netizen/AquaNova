
import { useState } from "react";
import "./App.css";

function App() {
  const [role, setRole] = useState("CITIZEN");

  return (
    <div className="app">
      <header className="navbar">
        <h2>💧 AquaNova</h2>
        <span>Water Management System</span>
      </header>

      <main className="container">
        <h1>Welcome to AquaNova</h1>
        <p>Smart Water Complaint Management Portal</p>

        <div className="role-cards">
          {["CITIZEN", "TECHNICIAN", "COORDINATOR"].map((item) => (
            <button
              key={item}
              className={role === item ? "active" : ""}
              onClick={() => setRole(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="login-card">
          <h2>{role} Login</h2>
          <input type="email" placeholder="Enter email" />
          <input type="password" placeholder="Enter password" />
          <button className="login-btn">Login</button>
        </div>
      </main>
    </div>
  );
}

export default App;
