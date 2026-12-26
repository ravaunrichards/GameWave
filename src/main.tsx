import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { getStandaloneTikoraSupabase } from "./lib/supabase";
import "./styles.css";

const embedded = new URLSearchParams(window.location.search).get("embedded") === "1";
if (!embedded) getStandaloneTikoraSupabase();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App embedded={embedded} /></React.StrictMode>
);