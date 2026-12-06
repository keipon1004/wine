import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./dads/global.css";
import "./dads/button.css";
import "./dads/form-control-label.css";
import "./dads/input-text.css";
import "./dads/textarea.css";
import "./dads/select.css";
import "./dads/heading.css";
import "./dads/chip-label.css";
import "./dads/notice-block.css";
import "./dads/divider.css";
import "./dads/list.css";
import "./dads/link.css";
import "./dads/table.css";
import "./dads/modal-dialog.css";
import "./dads/horizontal-menu.css";
import "./dads/disclosure.css";
import "./dads/radio.css";
import "./dads/progress-indicator.css";
import "./dads/notification-banner.css";
import "./wine-colors.css";
import "./layout.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
