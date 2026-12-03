
import { useEffect, useState } from "react";
import "./App.css";

type HealthResponse = {
  success: boolean;
  message: string;
  timestamp: string;
};

function App() {
  const [status, setStatus] = useState("Checking backend...");
  const [error, setError] = useState("");

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/health");

        if (!response.ok) {
          throw new Error("Backend request failed");
        }

        const data: HealthResponse = await response.json();
        setStatus(data.message);
      } catch {
        setError("Backend connection failed");
      }
    };

    checkBackend();
  }, []);

  return (
    <main>
      <h1>Money Runs</h1>
      <p>AI-Powered Business Financial Management</p>

      <h2>Backend Status</h2>

      {error ? (
        <p>{error}</p>
      ) : (
        <p>{status}</p>
      )}
    </main>
  );
}

export default App;
