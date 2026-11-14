import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import { TransactionsProvider } from "./contexts/TransactionsProvider";
import { BudgetsProvider } from "./contexts/BudgetsProvider";

import "./index.css";

ReactDOM.createRoot(
  document.getElementById("root")!
  ).render(
    <React.StrictMode>
      <TransactionsProvider>
        <BudgetsProvider>
          <App />
        </BudgetsProvider>
      </TransactionsProvider>
    </React.StrictMode>
);