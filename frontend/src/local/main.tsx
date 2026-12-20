import React from "react";
import ReactDOM from "react-dom/client";
import { LocalApp } from "./LocalApp";
import "../design-system/tokens.css";
import "../design-system/components.css";
import "../styles.css";
import "../finance/financeViews.css";
import "./local.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><LocalApp /></React.StrictMode>,
);
